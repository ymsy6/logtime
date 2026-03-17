import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../data/database.sqlite');
const dataDir = join(__dirname, '../data');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir);
}

console.log(`Current database path: ${dbPath}`);

let db;
try {
  db = new Database(dbPath);
  console.log('Connected correctly. Re-initializing for StudyRecord...');
  
  db.exec(`
    DROP TABLE IF EXISTS study_records;
    CREATE TABLE study_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at DATETIME NOT NULL,
      ended_at DATETIME
    );
  `);

  console.log('Adding sample study data...');
  const stmt = db.prepare('INSERT INTO study_records (started_at, ended_at) VALUES (?, ?)');
  
  // A finished session from 1 hour ago
  const oneHourAgo = new Date(Date.now() - 3600000);
  const fortyMinAgo = new Date(Date.now() - 2400000);
  stmt.run(oneHourAgo.toISOString(), fortyMinAgo.toISOString());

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
