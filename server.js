﻿const express = require('express');
const { Pool } = require('pg');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

dotenv.config();

// ─── Env helpers ──────────────────────────────────────────────────────────────

/**
 * Récupère une variable d'environnement obligatoire.
 * Arrête le processus si la variable est manquante.
 * @param {string} name - Nom de la variable
 */
function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

// ─── DB pool ──────────────────────────────────────────────────────────────────

// Configuration de la connexion à la base de données PostgreSQL
const pool = new Pool({
  host:     getRequiredEnv('DB_HOST'),
  port:     Number(getRequiredEnv('DB_PORT')),
  database: getRequiredEnv('DB_NAME'),
  user:     getRequiredEnv('DB_USER'),
  password: getRequiredEnv('DB_PASSWORD'),
});

// ─── Express ──────────────────────────────────────────────────────────────────

const app  = express();
const port = Number(process.env.PORT || 3001);

const JWT_SECRET  = getRequiredEnv('JWT_SECRET');
const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';
// Listes des valeurs autorisées pour les rôles et les plans
const VALID_ROLES = ['admin', 'manager', 'user'];
const VALID_PLANS = ['starter', 'pro', 'enterprise'];

// Définition des quotas et fonctionnalités par niveau d'abonnement
const PLAN_LIMITS = {
  none:       { capteurs: 0,  sites: 0,  historyDays: 0,  ai: false, sms: false },
  starter:    { capteurs: 5,  sites: 1,  historyDays: 7,  ai: false, sms: false },
  pro:        { capteurs: 50, sites: 10, historyDays: 90, ai: true,  sms: true  },
  enterprise: { capteurs: Infinity, sites: Infinity, historyDays: Infinity, ai: true, sms: true },
};

app.use(cors());
app.use(express.json());

// Middleware de logging simple pour le débogage des routes
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// ─── JWT helpers ──────────────────────────────────────────────────────────────

// Génère un jeton d'accès pour l'utilisateur
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

// Vérifie la validité d'un jeton JWT
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// ─── DB helpers ───────────────────────────────────────────────────────────────

// Exécute une requête SQL générique et renvoie les lignes en JSON
async function queryTable(res, sql, params = []) {
  try {
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (error) {
    console.error('DB query failed:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
}

// Recherche un utilisateur par son email (insensible à la casse)
async function getUserByEmail(email) {
  const result = await pool.query(
    `SELECT id, nom, email, password_hash, plan, plan_status, email_verified 
     FROM utilisateurs WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

// Récupère les détails d'un utilisateur par son ID
async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, nom, email, plan, plan_status, email_verified,
            created_at, updated_at
     FROM utilisateurs WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

// Récupère la liste des rôles associés à un utilisateur
async function getUserRoles(userId) {
  const result = await pool.query(
    'SELECT role FROM user_roles WHERE user_id = $1',
    [userId]
  );
  return result.rows.length > 0 ? result.rows.map(r => r.role) : ['user'];
}

// ─── Auth middlewares ─────────────────────────────────────────────────────────

// Extrait le jeton Bearer du header Authorization
function parseBearerToken(req) {
  const authHeader = req.header('authorization');
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer') return null;
  return token;
}

// Middleware pour protéger les routes : vérifie le JWT et injecte les rôles dans req.user
async function authenticateJWT(req, res, next) {
  const token = parseBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authorization header missing or invalid' });
  }
  try {
    const payload = verifyToken(token);
    if (!payload?.id) return res.status(401).json({ error: 'Invalid token payload' });
    req.user = {
      id:    payload.id,
      email: payload.email,
      roles: await getUserRoles(payload.id),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Middleware pour restreindre l'accès aux administrateurs uniquement
async function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (!req.user.roles.includes('admin')) return res.status(403).json({ error: 'Admin access required' });
  next();
}

// Middleware pour autoriser soit l'utilisateur lui-même, soit un admin
function requireSelfOrAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Authentication required' });
  if (String(req.user.id) === String(req.params.id) || req.user.roles.includes('admin')) return next();
  return res.status(403).json({ error: 'Access denied' });
}

// Vérifie que l'utilisateur a un plan actif (admin est exempté)
// Injecte le type de plan dans req.userPlan
async function requireActivePlan(req, res, next) {
  if (req.user.roles.includes('admin')) return next();
  const user = await getUserById(req.user.id);
  if (!user || user.plan === 'none' || user.plan_status !== 'active') {
    return res.status(403).json({
      error: 'Plan requis',
      code:  'NO_ACTIVE_PLAN',
    });
  }
  req.userPlan = user.plan;
  next();
}

// ─── Health ───────────────────────────────────────────────────────────────────

// Point de vérification de l'état du serveur
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Point de vérification de l'état de la base de données
app.get('/db', async (_req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS now');
    res.json({ now: result.rows[0].now });
  } catch {
    res.status(500).json({ error: 'Database query failed' });
  }
});

// ─── AUTH : Register ──────────────────────────────────────────────────────────
// Crée le compte. Aucun plan assigné : l'utilisateur choisit ensuite depuis /pricing.

app.post('/auth/register', async (req, res) => {
  const { nom, email, password } = req.body;
  if (!nom || !email || !password) {
    return res.status(400).json({ error: 'Nom, email et mot de passe sont obligatoires' });
  }

  try {
    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Cet email est déjà utilisé' });

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const userResult = await client.query(
        `INSERT INTO utilisateurs (nom, email, password_hash, created_at, updated_at)
         VALUES ($1, $2, $3, NOW(), NOW())
         RETURNING id, nom, email, plan, plan_status, email_verified, created_at, updated_at`,
        [nom, email, passwordHash]
      );

      // Insertion automatique du rôle 'user' dans la table user_roles
      await client.query(
        'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW())',
        [userResult.rows[0].id, 'user']
      );
      await client.query('COMMIT');

      // Pas de JWT ici : l'utilisateur doit choisir un plan avant de se connecter.
      // On retourne juste les infos de base pour que le frontend redirige vers /pricing.
      res.status(201).json({
        user:  userResult.rows[0],
        roles: ['user'],
        requiresPlan: true,
      });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Register failed:', error);
    res.status(500).json({ error: "Impossible de créer l'utilisateur" });
  }
});

// ─── AUTH : Login ─────────────────────────────────────────────────────────────
// Vérifie les identifiants et renvoie directement le jeton d'accès (JWT).

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe sont obligatoires' });
  }

  try {
    const user = await getUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });

    const roles = await getUserRoles(user.id);
    const token = signToken({ id: user.id, email: user.email });

    res.json({
      token,
      user: {
        id:           user.id,
        nom:          user.nom,
        email:        user.email,
        plan:         user.plan,
        plan_status:  user.plan_status,
        email_verified: user.email_verified,
      },
      roles,
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Impossible de se connecter' });
  }
});

// ─── AUTH : Me ────────────────────────────────────────────────────────────────

app.get('/auth/me', authenticateJWT, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
    res.json({ user, roles: req.user.roles });
  } catch {
    res.status(500).json({ error: 'Impossible de récupérer le profil' });
  }
});

// ─── SUBSCRIPTION : Upgrade immédiat (Simulation Démo) ───────────────────────

// Route pour changer de plan d'abonnement (avec gestion de transaction)
app.post('/subscription/upgrade', authenticateJWT, async (req, res) => {
  const { plan } = req.body;
  
  try {
    // 1. Récupérer l'état actuel de l'utilisateur
    const currentUser = await getUserById(req.user.id);
    if (!currentUser) return res.status(404).json({ error: "Utilisateur non trouvé" });

    // 2. Sécurité : Les admins n'ont pas besoin d'abonnement
    if (req.user.roles.includes('admin')) {
      return res.status(403).json({ error: "Les administrateurs ont déjà un accès illimité" });
    }

    // 3. Validation du plan demandé
    if (!VALID_PLANS.includes(plan)) {
      return res.status(400).json({ 
        error: `Le plan '${plan}' est invalide.`,
        valid_options: VALID_PLANS 
      });
    }

    // 4. Vérifier si l'utilisateur possède déjà ce plan
    if (currentUser.plan === plan && currentUser.plan_status === 'active') {
      return res.status(400).json({ error: `Vous êtes déjà abonné au plan ${plan}` });
    }
    
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      // 1. Mettre à jour l'utilisateur et marquer l'email comme vérifié
      await client.query(
        `UPDATE utilisateurs SET plan = $1, plan_status = 'active', email_verified = TRUE, updated_at = NOW() WHERE id = $2`,
        [plan, req.user.id]
      );
    
      // 2. Créer une trace dans la table abonnements (simulation de prix)
      const montant = plan === 'pro' ? 99 : plan === 'enterprise' ? 299 : 29;
      await client.query(
        `INSERT INTO abonnements (utilisateur_id, plan, statut, montant_ht, debut_le, cree_le)
         VALUES ($1, $2, 'active', $3, NOW(), NOW())`,
        [req.user.id, plan, montant]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('❌ SQL Transaction Error:', err.message);
      return res.status(500).json({ 
        error: "Erreur SQL lors de l'upgrade", 
        details: "Vérifiez que les colonnes 'email_verified' et 'plan_status' existent dans la table 'utilisateurs'." 
      });
    } finally {
      client.release();
    }

    const updatedUser = await getUserById(req.user.id);
    res.json({ message: `Félicitations ! Votre abonnement au plan ${plan} est actif.`, user: updatedUser });
  } catch (error) {
    console.error('❌ Global Upgrade Error:', error);
    res.status(500).json({ error: "Une erreur inattendue est survenue lors de l'abonnement" });
  }
});

// ─── PLANS : Choisir un plan ──────────────────────────────────────────────────
// L'utilisateur choisit son plan et celui-ci est activé immédiatement.

// Route simplifiée pour le choix initial du plan après inscription
app.post('/auth/choose-plan', authenticateJWT, async (req, res) => {
  const { plan } = req.body;
  if (!VALID_PLANS.includes(plan)) {
    return res.status(400).json({ error: 'Plan invalide. Choisissez : starter, pro ou enterprise' });
  }
  if (req.user.roles.includes('admin')) {
    return res.status(403).json({ error: 'Les administrateurs n\'ont pas besoin de plan' });
  }

  try {
    await pool.query(
      `UPDATE utilisateurs 
       SET plan = $1, plan_status = 'active', email_verified = TRUE, updated_at = NOW() 
       WHERE id = $2`,
      [plan, req.user.id]
    );
    res.json({ message: `Plan ${plan} activé avec succès`, plan, plan_status: 'active' });
  } catch (error) {
    console.error('Choose plan failed:', error);
    res.status(500).json({ error: "Impossible de traiter le choix de plan" });
  }
});

// ─── PLANS : Info limites du plan courant ─────────────────────────────────────
// GET /auth/plan-info

// Renvoie les quotas et fonctionnalités disponibles pour l'utilisateur connecté
app.get('/auth/plan-info', authenticateJWT, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });

    const isAdmin = req.user.roles.includes('admin');
    const plan    = isAdmin ? 'enterprise' : user.plan;
    // Récupère les limites depuis l'objet de configuration PLAN_LIMITS
    const limits  = isAdmin
      ? { capteurs: Infinity, sites: Infinity, sms: true }
      : PLAN_LIMITS[plan] || PLAN_LIMITS.none;

    res.json({
      plan:        isAdmin ? 'admin' : plan,
      plan_status: isAdmin ? 'active' : user.plan_status,
      limits,
    });
  } catch {
    res.status(500).json({ error: 'Impossible de récupérer les infos du plan' });
  }
});

// ─── USER ROLES ───────────────────────────────────────────────────────────────

// Liste les rôles (admin voit tout, user voit les siens)
app.get('/user_roles', authenticateJWT, async (req, res) => {
  if (req.user.roles.includes('admin')) {
    return queryTable(res, 'SELECT * FROM user_roles ORDER BY created_at DESC');
  }
  return queryTable(res, 'SELECT * FROM user_roles WHERE user_id = $1 ORDER BY created_at DESC', [req.user.id]);
});

// Assigne un rôle à un utilisateur (admin only)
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
    if (error.code === '23505') return res.status(409).json({ error: 'Ce rôle existe déjà pour cet utilisateur' });
    res.status(500).json({ error: 'Impossible de créer le rôle utilisateur' });
  }
});

// Supprime un rôle (admin only)
app.delete('/user_roles', authenticateJWT, requireAdmin, async (req, res) => {
  const { user_id, role } = req.body;
  if (!user_id || !role) return res.status(400).json({ error: 'user_id et role sont requis' });
  try {
    await pool.query('DELETE FROM user_roles WHERE user_id = $1 AND role = $2', [user_id, role]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Impossible de supprimer le rôle utilisateur' });
  }
});

// ─── UTILISATEURS ─────────────────────────────────────────────────────────────

// Liste tous les utilisateurs (admin only)
app.get('/utilisateurs', authenticateJWT, requireAdmin, async (_req, res) => {
  queryTable(
    res,
    'SELECT id, nom, email, plan, plan_status, email_verified, created_at, updated_at FROM utilisateurs ORDER BY id'
  );
});

// Détails d'un utilisateur spécifique
app.get('/utilisateurs/:id', authenticateJWT, requireSelfOrAdmin, async (req, res) => {
  queryTable(
    res,
    'SELECT id, nom, email, plan, plan_status, email_verified, created_at, updated_at FROM utilisateurs WHERE id = $1',
    [req.params.id]
  );
});

// Création manuelle d'un utilisateur par un admin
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
      `INSERT INTO utilisateurs (nom, email, password_hash, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       RETURNING id, nom, email, plan, plan_status, created_at, updated_at`,
      [nom, email, passwordHash]
    );
    const userId      = userResult.rows[0].id;

    // Insertion du rôle spécifié ou 'user' par défaut
    const roleToInsert = VALID_ROLES.includes(role) ? role : 'user';
    await client.query(
      'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW())',
      [userId, roleToInsert]
    );

    await client.query('COMMIT');
    res.status(201).json({ ...userResult.rows[0], role: roleToInsert });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: "Impossible de créer l'utilisateur" });
  } finally {
    client.release();
  }
});

// Mise à jour partielle d'un utilisateur
app.put('/utilisateurs/:id', authenticateJWT, requireSelfOrAdmin, async (req, res) => {
  const { nom, email, password } = req.body;
  const updates = [];
  const values  = [];
  let index = 1;

  if (nom)      { updates.push(`nom = $${index++}`);           values.push(nom); }
  if (email)    { updates.push(`email = $${index++}`);         values.push(email); }
  if (password) {
    const hash = await bcrypt.hash(password, 10);
    updates.push(`password_hash = $${index++}`);
    values.push(hash);
  }

  if (updates.length === 0) return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });

  values.push(req.params.id);
  try {
    const result = await pool.query(
      `UPDATE utilisateurs SET ${updates.join(', ')}, updated_at = NOW() WHERE id = $${index}
       RETURNING id, nom, email, plan, plan_status, created_at, updated_at`,
      values
    );
    res.json(result.rows[0] || {});
  } catch {
    res.status(500).json({ error: "Impossible de mettre à jour l'utilisateur" });
  }
});

// Suppression d'un utilisateur
app.delete('/utilisateurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM utilisateurs WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Impossible de supprimer l'utilisateur" });
  }
});

// ─── SITES ────────────────────────────────────────────────────────────────────
// Filtrage selon le rôle :
//   admin   → tous les sites
//   manager → ses sites (manager_id = user.id)
//   user    → les sites où ses capteurs se trouvent

// Liste les sites (pour la démo, renvoie tout)
app.get('/sites', authenticateJWT, async (req, res) => {
  try {
    const isAdmin   = req.user.roles.includes('admin');
    // Avec la nouvelle structure, on retourne tout pour la démo, 
    // ou on filtre par utilisateur via une table de jointure si nécessaire.
    const result = await pool.query('SELECT * FROM sites ORDER BY id');
    res.json(result.rows);
  } catch (error) {
    console.error('Get sites failed:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Détails d'un site
app.get('/sites/:id', authenticateJWT, async (req, res) => {
  queryTable(res, 'SELECT * FROM sites WHERE id = $1', [req.params.id]);
});

// Création d'un site (avec vérification du quota de plan)
app.post('/sites', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, adresse } = req.body;
  try {
    // Vérification quota (pour les non-admins)
    if (!req.user.roles.includes('admin')) {
      const user = await getUserById(req.user.id);
      const limits = PLAN_LIMITS[user.plan] || PLAN_LIMITS.none;
      // On compte les sites gérés par cet utilisateur
      const currentCountRes = await pool.query('SELECT COUNT(*) FROM sites WHERE manager_id = $1', [req.user.id]);
      if (parseInt(currentCountRes.rows[0].count) >= limits.sites) {
        return res.status(403).json({ error: `Limite atteinte. Votre plan ${user.plan} ne permet que ${limits.sites} site(s).` });
      }
    }

    const result = await pool.query(
      'INSERT INTO sites (nom, adresse, manager_id) VALUES ($1, $2, $3) RETURNING *',
      [nom, adresse, req.user.id] // On assigne l'id du créateur comme manager
    );
    res.status(201).json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Create site failed' });
  }
});

// Mise à jour d'un site
app.put('/sites/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { nom, adresse } = req.body;
  try {
    const result = await pool.query(
      `UPDATE sites
       SET nom = COALESCE($1, nom), adresse = COALESCE($2, adresse),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [nom, adresse, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch {
    res.status(500).json({ error: 'Update site failed' });
  }
});

// Suppression d'un site
app.delete('/sites/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM sites WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Delete site failed' });
  }
});

// ─── CAPTEURS ─────────────────────────────────────────────────────────────────
// Filtrage selon le rôle :
//   admin   → tous les capteurs
//   manager → capteurs de ses sites
//   user    → ses propres capteurs (owner_id = user.id)

// Liste les capteurs, éventuellement filtrés par site
app.get('/capteurs', authenticateJWT, async (req, res) => {
  try {
    const { site_id } = req.query;
    
    let sql = 'SELECT * FROM capteurs';
    let params = [];
    if (site_id) {
      sql += ' WHERE site_id = $1';
      params.push(site_id);
    }
    sql += ' ORDER BY id';

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Get capteurs failed:', error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Détails d'un capteur avec contrôle d'accès selon le rôle
app.get('/capteurs/:id', authenticateJWT, async (req, res) => {
  const isAdmin   = req.user.roles.includes('admin');
  const isManager = req.user.roles.includes('manager');

  try {
    const result = await pool.query('SELECT * FROM capteurs WHERE id = $1', [req.params.id]);
    const capteur = result.rows[0];
    if (!capteur) return res.status(404).json({ error: 'Capteur introuvable' });

    // Contrôle d'accès
    if (!isAdmin) {
      if (isManager) {
        const siteResult = await pool.query('SELECT * FROM sites WHERE id = $1 AND manager_id = $2', [capteur.site_id, req.user.id]);
        if (!siteResult.rows[0]) return res.status(403).json({ error: 'Accès refusé' });
      } else {
        if (String(capteur.owner_id) !== String(req.user.id)) return res.status(403).json({ error: 'Accès refusé' });
      }
    }

    res.json(capteur);
  } catch {
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Ajout d'un capteur (avec vérification du quota)
app.post('/capteurs', authenticateJWT, requireAdmin, async (req, res) => {
  const { site_id, nom, type, temp_min, temp_max, actif } = req.body;
  try {
    // Vérification quota (pour les non-admins)
    if (!req.user.roles.includes('admin')) {
      const user = await getUserById(req.user.id);
      const limits = PLAN_LIMITS[user.plan] || PLAN_LIMITS.none;
      const currentCountRes = await pool.query('SELECT COUNT(*) FROM capteurs WHERE owner_id = $1', [req.user.id]);
      if (parseInt(currentCountRes.rows[0].count) >= limits.capteurs) {
        return res.status(403).json({ error: `Limite atteinte. Votre plan ${user.plan} ne permet que ${limits.capteurs} capteur(s).` });
      }
    }

    const result = await pool.query(
      `INSERT INTO capteurs (site_id, nom, type, temp_min, temp_max, actif)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, TRUE)) RETURNING *`,
      [site_id, nom, type, temp_min, temp_max, actif]
    );
    res.status(201).json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Create capteur failed' });
  }
});

// Modification d'un capteur
app.put('/capteurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { site_id, owner_id, nom, type, temp_min, temp_max, actif } = req.body;
  try {
    const result = await pool.query(
      `UPDATE capteurs
       SET site_id  = COALESCE($1, site_id),
           owner_id = COALESCE($2, owner_id),
           nom      = COALESCE($3, nom),
           type     = COALESCE($4, type),
           temp_min = COALESCE($5, temp_min),
           temp_max = COALESCE($6, temp_max),
           actif    = COALESCE($7, actif),
           updated_at = NOW()
       WHERE id = $8 RETURNING *`,
      [site_id, owner_id, nom, type, temp_min, temp_max, actif, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch {
    res.status(500).json({ error: 'Update capteur failed' });
  }
});

// Suppression d'un capteur
app.delete('/capteurs/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM capteurs WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Delete capteur failed' });
  }
});

// ─── MESURES ──────────────────────────────────────────────────────────────────
// Filtrage : l'utilisateur ne voit que les mesures des capteurs qu'il peut voir.

// Récupère l'historique des mesures avec filtrage de sécurité par rôle
app.get('/mesures', authenticateJWT, async (req, res) => {
  const { capteur_id } = req.query;
  const isAdmin   = req.user.roles.includes('admin');
  const isManager = req.user.roles.includes('manager');

  try {
    let sql;
    let params = [];

    if (isAdmin) {
      sql    = capteur_id
        ? 'SELECT * FROM mesures WHERE capteur_id = $1 ORDER BY timestamp DESC'
        : 'SELECT * FROM mesures ORDER BY timestamp DESC';
      params = capteur_id ? [capteur_id] : [];
    // Les managers voient les mesures de leurs sites
    } else if (isManager) {
      sql = `
        SELECT m.*
        FROM mesures m
        INNER JOIN capteurs c ON c.id = m.capteur_id
        INNER JOIN sites s    ON s.id = c.site_id
        WHERE s.manager_id = $1
        ${capteur_id ? 'AND m.capteur_id = $2' : ''}
        ORDER BY m.timestamp DESC
      `;
      params = capteur_id ? [req.user.id, capteur_id] : [req.user.id];
    // Les users voient uniquement leurs capteurs
    } else {
      sql = `
        SELECT m.*
        FROM mesures m
        INNER JOIN capteurs c ON c.id = m.capteur_id
        WHERE c.owner_id = $1
        ${capteur_id ? 'AND m.capteur_id = $2' : ''}
        ORDER BY m.timestamp DESC
      `;
      params = capteur_id ? [req.user.id, capteur_id] : [req.user.id];
    }

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Mesure spécifique
app.get('/mesures/:id', authenticateJWT, async (req, res) => {
  queryTable(res, 'SELECT * FROM mesures WHERE id = $1', [req.params.id]);
});

// Enregistrement d'une nouvelle mesure (souvent appelé par les capteurs via passerelle)
app.post('/mesures', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, temperature, humidite, timestamp } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO mesures (capteur_id, temperature, humidite, timestamp) VALUES ($1, $2, $3, COALESCE($4, NOW())) RETURNING *',
      [capteur_id, temperature, humidite, timestamp]
    );
    res.status(201).json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Create mesure failed' });
  }
});

// Mise à jour d'une mesure
app.put('/mesures/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, temperature, humidite, timestamp } = req.body;
  try {
    const result = await pool.query(
      `UPDATE mesures SET capteur_id = COALESCE($1, capteur_id),
       temperature = COALESCE($2, temperature), humidite = COALESCE($3, humidite),
       timestamp = COALESCE($4, timestamp) WHERE id = $5 RETURNING *`,
      [capteur_id, temperature, humidite, timestamp, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch {
    res.status(500).json({ error: 'Update mesure failed' });
  }
});

// Suppression d'une mesure
app.delete('/mesures/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM mesures WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Delete mesure failed' });
  }
});

// ─── ALERTES ──────────────────────────────────────────────────────────────────

// Liste les alertes avec les mêmes filtres de sécurité que pour les mesures
app.get('/alertes', authenticateJWT, async (req, res) => {
  const { capteur_id } = req.query;
  const isAdmin   = req.user.roles.includes('admin');
  const isManager = req.user.roles.includes('manager');

  try {
    let sql;
    let params = [];

    if (isAdmin) {
      sql    = capteur_id
        ? 'SELECT * FROM alertes WHERE capteur_id = $1 ORDER BY created_at DESC'
        : 'SELECT * FROM alertes ORDER BY created_at DESC';
      params = capteur_id ? [capteur_id] : [];
    } else if (isManager) {
      sql = `
        SELECT a.*
        FROM alertes a
        INNER JOIN capteurs c ON c.id = a.capteur_id
        INNER JOIN sites s    ON s.id = c.site_id
        WHERE s.manager_id = $1
        ${capteur_id ? 'AND a.capteur_id = $2' : ''}
        ORDER BY a.created_at DESC
      `;
      params = capteur_id ? [req.user.id, capteur_id] : [req.user.id];
    } else {
      sql = `
        SELECT a.*
        FROM alertes a
        INNER JOIN capteurs c ON c.id = a.capteur_id
        WHERE c.owner_id = $1
        ${capteur_id ? 'AND a.capteur_id = $2' : ''}
        ORDER BY a.created_at DESC
      `;
      params = capteur_id ? [req.user.id, capteur_id] : [req.user.id];
    }

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Alerte spécifique
app.get('/alertes/:id', authenticateJWT, async (req, res) => {
  queryTable(res, 'SELECT * FROM alertes WHERE id = $1', [req.params.id]);
});

// Création d'une alerte
app.post('/alertes', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, type, message, criticite, acquittee } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO alertes (capteur_id, type, message, criticite, acquittee) VALUES ($1, $2, $3, $4, COALESCE($5, FALSE)) RETURNING *',
      [capteur_id, type, message, criticite, acquittee]
    );
    res.status(201).json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Create alerte failed' });
  }
});

// Mise à jour (souvent pour l'acquittement)
app.put('/alertes/:id', authenticateJWT, requireAdmin, async (req, res) => {
  const { capteur_id, type, message, criticite, acquittee } = req.body;
  try {
    const result = await pool.query(
      `UPDATE alertes SET capteur_id = COALESCE($1, capteur_id), type = COALESCE($2, type),
       message = COALESCE($3, message), criticite = COALESCE($4, criticite),
       acquittee = COALESCE($5, acquittee), updated_at = NOW()
       WHERE id = $6 RETURNING *`,
      [capteur_id, type, message, criticite, acquittee, req.params.id]
    );
    res.json(result.rows[0] || {});
  } catch {
    res.status(500).json({ error: 'Update alerte failed' });
  }
});

// Suppression
app.delete('/alertes/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM alertes WHERE id = $1', [req.params.id]);
    res.status(204).send();
  } catch {
    res.status(500).json({ error: 'Delete alerte failed' });
  }
});

// ─── NOUVELLES ROUTES (IA, HACCP, ABONNEMENTS) ───────────────────────────────

// GET /historique-ia : Pour le graphique de risque
app.get('/historique-ia', authenticateJWT, requireActivePlan, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM historique_ia ORDER BY calcule_le DESC LIMIT 100'
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Erreur lors de la récupération des scores IA' });
  }
});

// GET /abonnements : Historique de facturation
app.get('/abonnements', authenticateJWT, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM abonnements WHERE utilisateur_id = $1 ORDER BY cree_le DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Erreur lors de la récupération des abonnements' });
  }
});

// GET /rapports-haccp : Liste des rapports générés
app.get('/rapports-haccp', authenticateJWT, requireActivePlan, async (req, res) => {
  if (req.userPlan === 'starter') return res.status(403).json({ error: 'Plan Pro requis' });
  
  try {
    const result = await pool.query(
      'SELECT * FROM rapports_haccp WHERE utilisateur_id = $1 ORDER BY genere_le DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Erreur lors de la récupération des rapports' });
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────

// Démarrage du serveur
app.listen(port, () => {
  console.log(`✅ ColdGuard backend listening on http://localhost:${port}`);
});