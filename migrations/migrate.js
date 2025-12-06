const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Read and execute schema migration
    const schemaSQL = fs.readFileSync(
      path.join(__dirname, '001_initial_schema.sql'),
      'utf8'
    );
    await client.query(schemaSQL);
    console.log('✅ Schema migration (001) completed');

    // Run migration 003 (add is_active column)
    try {
      const migration003SQL = fs.readFileSync(
        path.join(__dirname, '003_add_hostel_active_status.sql'),
        'utf8'
      );
      await client.query(migration003SQL);
      console.log('✅ Migration 003 (is_active column) completed');
    } catch (err) {
      // If migration already run, that's okay
      if (err.message.includes('already exists') || err.message.includes('duplicate')) {
        console.log('⚠️  Migration 003 already applied, skipping...');
      } else {
        throw err;
      }
    }

    // Run seed data migration (using JS file for proper bcrypt hashing)
    const seedScript = require('./002_seed_data_with_hash.js');
    // Note: The seed script handles its own connection, so we need to run it separately
    // For now, we'll use the SQL version, but users should run the JS version for proper hashing
    console.log('⚠️  Note: For proper password hashing, run: node migrations/002_seed_data_with_hash.js');
    console.log('✅ All migrations completed');

    await client.query('COMMIT');
    console.log('🎉 All migrations completed successfully!');
    console.log('📝 Next step: Run seed data script for proper password hashing:');
    console.log('   node migrations/002_seed_data_with_hash.js');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch(console.error);

