import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, '../data/database.sqlite');
const toBeMigratedDir = join(__dirname, '../migration/to_be_migrated');
const migratedDir = join(__dirname, '../migration/migrated');

if (!fs.existsSync(migratedDir)) {
  fs.mkdirSync(migratedDir, { recursive: true });
}

const db = new Database(dbPath);

const files = fs.readdirSync(toBeMigratedDir)
  .filter(f => f.endsWith('.sql'))
  .sort();

if (files.length === 0) {
  console.log('No migrations to apply.');
  process.exit(0);
}

for (const file of files) {
  const filePath = join(toBeMigratedDir, file);
  const sql = fs.readFileSync(filePath, 'utf8');

  console.log(`Applying migration: ${file}...`);

  try {
    // Atomicity: Run everything in a transaction for this file
    const migration = db.transaction(() => {
      db.exec(sql);
    });
    
    migration();

    // On success, move to migrated folder
    fs.renameSync(filePath, join(migratedDir, file));
    console.log(`Successfully migrated and moved: ${file}`);
  } catch (err) {
    console.error(`Failed to apply migration ${file}.`);
    console.error('No changes from this file were applied.');
    console.error(err);
    // Stop the process on failure to prevent inconsistent state
    process.exit(1);
  }
}

db.close();
console.log('All migrations applied successfully.');
