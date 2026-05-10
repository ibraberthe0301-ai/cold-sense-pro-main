const express = require('express');
const { Pool } = require('pg');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

dotenv.config();

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

const pool = new Pool({
  host: getRequiredEnv('DB_HOST'),
  port: Number(getRequiredEnv('DB_PORT')),
  database: getRequiredEnv('DB_NAME'),
  user: getRequiredEnv('DB_USER'),
  password: getRequiredEnv('DB_PASSWORD'),
});

const app = express();
const port = Number(process.env.PORT || 3001);
const JWT_SECRET = getRequiredEnv('JWT_SECRET');
const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';
const VALID_ROLES = ['admin', 'manager', 'user'];

app.use(cors());
app.use(express.json());

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

async function queryTable(res, sql, params = []) {
  try {
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (error) {
    console.error('DB query failed:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
}

async function getUserByEmail(email) {
  const result = await pool.query(
    'SELECT * FROM utilisateurs WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  return result.rows[0] || null;
}

async function getUserById(id) {
  const result = await pool.query(
    'SELECT id, nom, email, created_at, updated_at FROM utilisateurs WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

async function getUserRoles(userId) {
  const result = await pool.query(
    'SELECT role FROM user_roles WHERE user_id = $1 ORDER BY role',
    [userId]
  );
  return result.rows.map((row) => row.role);
}

function parseBearerToken(req) {
  const authHeader = req.header('authorization');
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer') return null;
  return token;
}

async function authenticateJWT(req, res, next) {
  const token = parseBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authorization header missing or invalid' });
  }

  try {
    const payload = verifyToken(token);
    if (!payload || !payload.id) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }

    req.user = {
      id: payload.id,
      email: payload.email,
      roles: await getUserRoles(payload.id),
    };
    next();
  } catch (error) {
    console.error('JWT verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

async function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (!req.user.roles.includes('admin')) {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
}

function requireSelfOrAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (String(req.user.id) === String(req.params.id) || req.user.roles.includes('admin')) {
    return next();
  }

  return res.status(403).json({ error: 'Access denied' });
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/db', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS now');
    res.json({ now: result.rows[0].now });
  } catch (error) {
    console.error('DB query failed:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

app.post('/auth/register', async (req, res) => {
  const { nom, email, password } = req.body;
  if (!nom || !email || !password) {
    return res.status(400).json({ error: 'Nom, email et mot de passe sont obligatoires' });
  }

  try {
    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const userResult = await client.query(
        'INSERT INTO utilisateurs (nom, email, password_hash, created_at, updated_at) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, nom, email, created_at, updated_at',
        [nom, email, passwordHash]
      );

      await client.query(
        'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW())',
        [userResult.rows[0].id, 'user']
      );
      await client.query('COMMIT');

      const token = signToken({ id: userResult.rows[0].id, email });
      res.status(201).json({
        token,
        user: userResult.rows[0],
        roles: ['user'],
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Register failed:', error);
      res.status(500).json({ error: 'Impossible de créer l\'utilisateur' });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Register failed:', error);
    res.status(500).json({ error: 'Impossible de créer l\'utilisateur' });
  }
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe sont obligatoires' });
  }

  try {
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const roles = await getUserRoles(user.id);
    const token = signToken({ id: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        nom: user.nom,
        email: user.email,
      },
      roles,
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Impossible de se connecter' });
  }
});

app.get('/auth/me', authenticateJWT, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    res.json({
      user,
      roles: req.user.roles,
    });
  } catch (error) {
    console.error('Get profile failed:', error);
    res.status(500).json({ error: 'Impossible de récupérer le profil' });
  }
});

app.get('/user_roles', authenticateJWT, async (req, res) => {
  if (req.user.roles.includes('admin')) {
    return queryTable(res, 'SELECT * FROM user_roles ORDER BY created_at DESC');
  }
  return queryTable(res, 'SELECT * FROM user_roles WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
});

app.post('/user_roles', authenticateJWT, requireAdmin, async (req, res) => {
  const { user_id, role } = req.body;
  if (!user_id || !role || !VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: 'user_id et role valides sont requis' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW()) RETURNING *',
      [user_id, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create user role failed:', error);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ce rôle existe déjà pour cet utilisateur' });
    }
    res.status(500).json({ error: 'Impossible de créer le rôle utilisateur' });
  }
});

app.delete('/user_roles', authenticateJWT, requireAdmin, async (req, res) => {
  const { user_id, role } = req.body;
  if (!user_id || !role) {
    return res.status(400).json({ error: 'user_id et role sont requis' });
  }

  try {
    await pool.query('DELETE FROM user_roles WHERE user_id = $1 AND role = $2', [user_id, role]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete user role failed:', error);
    res.status(500).json({ error: 'Impossible de supprimer le rôle utilisateur' });
  }
});

app.get('/utilisateurs', authenticateJWT, requireAdmin, async (_req, res) => {
  queryTable(res, 'SELECT id, nom, email, created_at, updated_at FROM utilisateurs ORDER BY id');
});

app.get('/utilisateurs/:id', authenticateJWT, requireSelfOrAdmin, async (req, res) => {
  queryTable(res, 'SELECT id, nom, email, created_at, updated_at FROM utilisateurs WHERE id = $1', [req.params.id]);
});

app.post('/utilisateurs', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, email, password, role } = req.body;
  if (!nom || !email || !password) {
    return res.status(400).json({ error: 'Nom, email et mot de passe sont obligatoires' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const userResult = await client.query(
      'INSERT INTO utilisateurs (nom, email, password_hash, created_at, updated_at) VALUES ($1, $2, $3, NOW(), NOW()) RETURNING id, nom, email, created_at, updated_at',
      [nom, email, passwordHash]
    );

    const userId = userResult.rows[0].id;
    const roleToInsert = VALID_ROLES.includes(role) ? role : 'user';

    await client.query(
      'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW())',
      [userId, roleToInsert]
    );
    await client.query('COMMIT');

    res.status(201).json({ ...userResult.rows[0], role: roleToInsert });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create utilisateur failed:', error);
    res.status(500).json({ error: 'Impossible de créer l\'utilisateur' });
  } finally {
    client.release();
  }
});

app.put('/utilisateurs/:id', authenticateJWT, requireSelfOrAdmin, async (req, res) => {
  const { nom, email, password } = req.body;
  const updates = [];
  const values = [];
  let index = 1;

  if (nom) {
    updates.push(`nom = $${index++}`);
    values.push(nom);
  }
  if (email) {
    updates.push(`email = $${index++}`);
    values.push(email);
  }
  if (password) {
    const passwordHash = await bcrypt.hash(password, 10);
    updates.push(`password_hash = $${index++}`);
    values.push(passwordHash);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
  }

  values.push(req.params.id);

  try {
    const result = await pool.query(
      `UPDATE utilisateurs SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${index} RETURNING id, nom, email, created_at, updated_at`,
      values
    );
    res.json(result.rows[0] || {});
  } catch (error) {
    console.error('Update utilisateur failed:', error);
    res.status(500).json({ error: 'Impossible de mettre à jour l\'utilisateur' });
  }
});

app.delete('/utilisateurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM utilisateurs WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete utilisateur failed:', error);
    res.status(500).json({ error: 'Impossible de supprimer l\'utilisateur' });
  }
});

app.get('/sites', async (req, res) => {
  const { id } = req.query;
  if (id) {
    return queryTable(res, 'SELECT * FROM sites WHERE id = $1', [id]);
  }
  queryTable(res, 'SELECT * FROM sites ORDER BY id');
});

app.get('/sites/:id', async (req, res) => {
  queryTable(res, 'SELECT * FROM sites WHERE id = $1', [req.params.id]);
});

app.post('/sites', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, adresse } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO sites (nom, adresse) VALUES ($1, $2) RETURNING *',
      [nom, adresse]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create site failed:', error);
    res.status(500).json({ error: 'Create site failed' });
  }
});

app.put('/sites/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, adresse } = req.body;
  try {
    const result = await pool.query(
      'UPDATE sites SET nom = COALESCE($1, nom), adresse = COALESCE($2, adresse) WHERE id = $3 RETURNING *',
      [nom, adresse, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch (error) {
    console.error('Update site failed:', error);
    res.status(500).json({ error: 'Update site failed' });
  }
});

app.delete('/sites/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM sites WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete site failed:', error);
    res.status(500).json({ error: 'Delete site failed' });
  }
});

app.get('/capteurs', async (req, res) => {
  const { site_id } = req.query;
  if (site_id) {
    return queryTable(res, 'SELECT * FROM capteurs WHERE site_id = $1 ORDER BY id', [site_id]);
  }
  queryTable(res, 'SELECT * FROM capteurs ORDER BY id');
});

app.get('/capteurs/:id', async (req, res) => {
  queryTable(res, 'SELECT * FROM capteurs WHERE id = $1', [req.params.id]);
});

app.post('/capteurs', authenticateJWT, requireAdmin, async (req, res) => {
  const { site_id, nom, type, temp_min, temp_max, actif } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO capteurs (site_id, nom, type, temp_min, temp_max, actif) VALUES ($1, $2, $3, $4, $5, COALESCE($6, TRUE)) RETURNING *',
      [site_id, nom, type, temp_min, temp_max, actif]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create capteur failed:', error);
    res.status(500).json({ error: 'Create capteur failed' });
  }
});

app.put('/capteurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { site_id, nom, type, temp_min, temp_max, actif } = req.body;
  try {
    const result = await pool.query(
      'UPDATE capteurs SET site_id = COALESCE($1, site_id), nom = COALESCE($2, nom), type = COALESCE($3, type), temp_min = COALESCE($4, temp_min), temp_max = COALESCE($5, temp_max), actif = COALESCE($6, actif) WHERE id = $7 RETURNING *',
      [site_id, nom, type, temp_min, temp_max, actif, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch (error) {
    console.error('Update capteur failed:', error);
    res.status(500).json({ error: 'Update capteur failed' });
  }
});

app.delete('/capteurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM capteurs WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete capteur failed:', error);
    res.status(500).json({ error: 'Delete capteur failed' });
  }
});

app.get('/mesures', async (req, res) => {
  const { capteur_id } = req.query;
  if (capteur_id) {
    return queryTable(res, 'SELECT * FROM mesures WHERE capteur_id = $1 ORDER BY timestamp DESC', [capteur_id]);
  }
  queryTable(res, 'SELECT * FROM mesures ORDER BY timestamp DESC');
});

app.get('/mesures/:id', async (req, res) => {
  queryTable(res, 'SELECT * FROM mesures WHERE id = $1', [req.params.id]);
});

app.post('/mesures', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, temperature, humidite, timestamp } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO mesures (capteur_id, temperature, humidite, timestamp) VALUES ($1, $2, $3, COALESCE($4, NOW())) RETURNING *',
      [capteur_id, temperature, humidite, timestamp]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create mesure failed:', error);
    res.status(500).json({ error: 'Create mesure failed' });
  }
});

app.put('/mesures/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, temperature, humidite, timestamp } = req.body;
  try {
    const result = await pool.query(
      'UPDATE mesures SET capteur_id = COALESCE($1, capteur_id), temperature = COALESCE($2, temperature), humidite = COALESCE($3, humidite), timestamp = COALESCE($4, timestamp) WHERE id = $5 RETURNING *',
      [capteur_id, temperature, humidite, timestamp, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch (error) {
    console.error('Update mesure failed:', error);
    res.status(500).json({ error: 'Update mesure failed' });
  }
});

app.delete('/mesures/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM mesures WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete mesure failed:', error);
    res.status(500).json({ error: 'Delete mesure failed' });
  }
});

app.get('/alertes', async (req, res) => {
  const { capteur_id } = req.query;
  if (capteur_id) {
    return queryTable(res, 'SELECT * FROM alertes WHERE capteur_id = $1 ORDER BY created_at DESC', [capteur_id]);
  }
  queryTable(res, 'SELECT * FROM alertes ORDER BY created_at DESC');
});

app.get('/alertes/:id', async (req, res) => {
  queryTable(res, 'SELECT * FROM alertes WHERE id = $1', [req.params.id]);
});

app.post('/alertes', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, type, message, criticite, acquittee } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO alertes (capteur_id, type, message, criticite, acquittee) VALUES ($1, $2, $3, $4, COALESCE($5, FALSE)) RETURNING *',
      [capteur_id, type, message, criticite, acquittee]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create alerte failed:', error);
    res.status(500).json({ error: 'Create alerte failed' });
  }
});

app.put('/alertes/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, type, message, criticite, acquittee } = req.body;
  try {
    const result = await pool.query(
      'UPDATE alertes SET capteur_id = COALESCE($1, capteur_id), type = COALESCE($2, type), message = COALESCE($3, message), criticite = COALESCE($4, criticite), acquittee = COALESCE($5, acquittee) WHERE id = $6 RETURNING *',
      [capteur_id, type, message, criticite, acquittee, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch (error) {
    console.error('Update alerte failed:', error);
    res.status(500).json({ error: 'Update alerte failed' });
  }
});

app.delete('/alertes/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM alertes WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete alerte failed:', error);
    res.status(500).json({ error: 'Delete alerte failed' });
  }
});

app.listen(port, () => {
  console.log(`Backend server listening on http://localhost:${port}`);
});
