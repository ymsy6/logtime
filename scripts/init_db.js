import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../data/database.sqlite');
const dataDir = join(__dirname, '../data');
const migratedDir = join(__dirname, '../migration/migrated');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

console.log(`Current database path: ${dbPath}`);

let db;
try {
  db = new Database(dbPath);
  console.log('Connected correctly. Re-initializing base schema...');
  
  // Base schema only
  db.exec(`
    DROP TABLE IF EXISTS study_record_categories;
    DROP TABLE IF EXISTS study_records;
    DROP TABLE IF EXISTS categories;
    
    CREATE TABLE study_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at DATETIME NOT NULL,
      ended_at DATETIME
    );
  `);

  // Run all migrated scripts in order
  if (fs.existsSync(migratedDir)) {
    const files = fs.readdirSync(migratedDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      console.log(`Re-applying migrated script: ${file}`);
      const sql = fs.readFileSync(join(migratedDir, file), 'utf8');
      db.exec(sql);
    }
  }

  console.log('Initialization complete.');
} catch (err) {
  if (err.code === 'EBUSY') {
    console.error('Error: The database file is locked. Please stop the server first.');
  } else {
    console.error('Unexpected error during initialization:', err);
  }
} finally {
  if (db) db.close();
}
