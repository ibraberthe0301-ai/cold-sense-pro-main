const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function initDB() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Drop existing tables in reverse dependency order
    await client.query('DROP TABLE IF EXISTS rapports_haccp CASCADE');
    await client.query('DROP TABLE IF EXISTS historique_ia CASCADE');
    await client.query('DROP TABLE IF EXISTS abonnements CASCADE');
    await client.query('DROP TABLE IF EXISTS alertes CASCADE');
    await client.query('DROP TABLE IF EXISTS mesures CASCADE');
    await client.query('DROP TABLE IF EXISTS capteurs CASCADE');
    await client.query('DROP TABLE IF EXISTS sites CASCADE');
    await client.query('DROP TABLE IF EXISTS user_roles CASCADE');
    await client.query('DROP TABLE IF EXISTS utilisateurs CASCADE');
    await client.query('DROP FUNCTION IF EXISTS assign_admin_to_first_user CASCADE');
    console.log('✓ Old tables dropped');

    // ── utilisateurs ──────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS utilisateurs (
        id               SERIAL PRIMARY KEY,
        nom              VARCHAR(255) NOT NULL,
        email            VARCHAR(255) UNIQUE NOT NULL,
        password_hash    VARCHAR(255) NOT NULL,
        plan             VARCHAR(50)  NOT NULL DEFAULT 'none'
                           CHECK (plan IN ('none','starter','pro','enterprise')),
        plan_status      VARCHAR(50)  NOT NULL DEFAULT 'none'
                           CHECK (plan_status IN ('none','pending','active')),
        plan_token       VARCHAR(255),
        plan_token_exp   TIMESTAMP,
        email_verified   BOOLEAN NOT NULL DEFAULT FALSE,
        created_at       TIMESTAMP DEFAULT NOW(),
        updated_at       TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ utilisateurs table created');

    // ── user_roles ────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id         SERIAL PRIMARY KEY,
        user_id    INT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        role       VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'manager', 'user')),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, role)
      )
    `);
    console.log('✓ user_roles table created');

    // ── trigger : premier utilisateur (id=1) → rôle admin automatique ────────
    await client.query(`
      CREATE OR REPLACE FUNCTION assign_admin_to_first_user()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.id = 1 THEN
          INSERT INTO user_roles (user_id, role)
          VALUES (NEW.id, 'admin')
          ON CONFLICT (user_id, role) DO NOTHING;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await client.query(`
      CREATE OR REPLACE TRIGGER trg_assign_admin_to_first_user
      AFTER INSERT ON utilisateurs
      FOR EACH ROW
      EXECUTE FUNCTION assign_admin_to_first_user();
    `);
    console.log('✓ trigger admin (id=1) created');

    // ── sites ─────────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS sites (
        id         SERIAL PRIMARY KEY,
        nom        VARCHAR(255) NOT NULL,
        adresse    VARCHAR(255),
        manager_id INT REFERENCES utilisateurs(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ sites table created');

    // ── capteurs ──────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS capteurs (
        id         SERIAL PRIMARY KEY,
        site_id    INT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        owner_id   INT REFERENCES utilisateurs(id) ON DELETE SET NULL,
        nom        VARCHAR(255) NOT NULL,
        type       VARCHAR(50),
        temp_min   DECIMAL(5,2),
        temp_max   DECIMAL(5,2),
        actif      BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ capteurs table created');

    // ── mesures ───────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS mesures (
        id          SERIAL PRIMARY KEY,
        capteur_id  INT NOT NULL REFERENCES capteurs(id) ON DELETE CASCADE,
        temperature DECIMAL(5,2),
        humidite    DECIMAL(5,2),
        timestamp   TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ mesures table created');

    // ── alertes ───────────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS alertes (
        id         SERIAL PRIMARY KEY,
        capteur_id INT NOT NULL REFERENCES capteurs(id) ON DELETE CASCADE,
        type       VARCHAR(50),
        message    TEXT,
        criticite  VARCHAR(50),
        acquittee  BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ alertes table created');

    // ── abonnements ───────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS abonnements (
        id             SERIAL PRIMARY KEY,
        utilisateur_id INT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        plan           VARCHAR(50) NOT NULL,
        statut         VARCHAR(50) NOT NULL,
        montant_ht     DECIMAL(10,2),
        debut_le       TIMESTAMP DEFAULT NOW(),
        cree_le        TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ abonnements table created');

    // ── historique_ia ─────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS historique_ia (
        id         SERIAL PRIMARY KEY,
        score      INT,
        risque     VARCHAR(50),
        calcule_le TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ historique_ia table created');

    // ── rapports_haccp ────────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS rapports_haccp (
        id             SERIAL PRIMARY KEY,
        utilisateur_id INT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        url_rapport    TEXT,
        genere_le      TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ rapports_haccp table created');

    await client.query('COMMIT');
    console.log('\n✅ Database schema initialized successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

initDB();