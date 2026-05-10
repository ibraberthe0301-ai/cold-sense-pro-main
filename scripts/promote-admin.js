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

async function promoteToAdmin() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Promote first two users to admin
    const result = await client.query(
      'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, role) DO NOTHING',
      [1, 'admin']
    );
    
    await client.query(
      'INSERT INTO user_roles (user_id, role, created_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id, role) DO NOTHING',
      [2, 'admin']
    );

    await client.query('COMMIT');
    console.log('✅ Users promoted to admin role');
    
    // Verify
    const roles = await client.query('SELECT user_id, role FROM user_roles ORDER BY user_id, role');
    console.log('\nUser roles:');
    roles.rows.forEach(row => {
      console.log(`  User ${row.user_id}: ${row.role}`);
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

promoteToAdmin();
