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
    await client.query('DROP TABLE IF EXISTS alertes CASCADE');
    await client.query('DROP TABLE IF EXISTS mesures CASCADE');
    await client.query('DROP TABLE IF EXISTS capteurs CASCADE');
    await client.query('DROP TABLE IF EXISTS sites CASCADE');
    await client.query('DROP TABLE IF EXISTS user_roles CASCADE');
    await client.query('DROP TABLE IF EXISTS utilisateurs CASCADE');
    console.log('✓ Old tables dropped');

    // Create utilisateurs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS utilisateurs (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ utilisateurs table created');

    // Create user_roles table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
        role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'manager', 'user')),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, role)
      )
    `);
    console.log('✓ user_roles table created');

    // Create sites table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sites (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(255) NOT NULL,
        adresse VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ sites table created');

    // Create capteurs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS capteurs (
        id SERIAL PRIMARY KEY,
        site_id INT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
        nom VARCHAR(255) NOT NULL,
        type VARCHAR(50),
        temp_min DECIMAL(5, 2),
        temp_max DECIMAL(5, 2),
        actif BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ capteurs table created');

    // Create mesures table
    await client.query(`
      CREATE TABLE IF NOT EXISTS mesures (
        id SERIAL PRIMARY KEY,
        capteur_id INT NOT NULL REFERENCES capteurs(id) ON DELETE CASCADE,
        temperature DECIMAL(5, 2),
        humidite DECIMAL(5, 2),
        timestamp TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ mesures table created');

    // Create alertes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS alertes (
        id SERIAL PRIMARY KEY,
        capteur_id INT NOT NULL REFERENCES capteurs(id) ON DELETE CASCADE,
        type VARCHAR(50),
        message TEXT,
        criticite VARCHAR(50),
        acquittee BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✓ alertes table created');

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
