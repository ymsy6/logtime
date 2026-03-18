import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import readline from 'readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const dbPath = join(rootDir, 'data/database.sqlite');
const dataDir = join(rootDir, 'data');
const migratedDir = join(rootDir, 'migration/migrated');
const envPath = join(rootDir, '.env');
const envExamplePath = join(rootDir, '.env.example');

const args = process.argv.slice(2);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (query) => new Promise((resolve) => rl.question(query, resolve));

async function initEnv() {
  if (fs.existsSync(envPath)) {
    const confirm = await ask('.env already exists. Overwrite with defaults? (y/n): ');
    if (confirm.toLowerCase() !== 'y') {
      console.log('Skipping .env initialization.');
      return;
    }
  }

  if (!fs.existsSync(envExamplePath)) {
    console.error('.env.example not found. Cannot initialize .env.');
    return;
  }

  fs.copyFileSync(envExamplePath, envPath);
  console.log('.env file created from .env.example.');
}

async function initDb() {
  const confirm = await ask('This will reset the database! Are you sure? (y/n): ');
  if (confirm.toLowerCase() !== 'y') {
    console.log('Aborted database initialization.');
    return;
  }

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
  }

  let db;
  try {
    db = new Database(dbPath);
    console.log('Re-initializing base schema...');
    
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
    console.log('Database initialization complete.');
  } catch (err) {
    console.error('Database initialization failed:', err);
  } finally {
    if (db) db.close();
  }
}

async function main() {
  const doEnv = args.includes('--env');
  const doDb = args.includes('--db');

  // If no flags, run both in a clear sequence
  if (!doEnv && !doDb) {
    console.log('[Init] Full initialization starting (Environment & Database)...');
    await initEnv();
    await initDb();
  } else {
    if (doEnv) {
      console.log('[Init] Initializing Environment (.env)...');
      await initEnv();
    }
    if (doDb) {
      console.log('[Init] Initializing Database (SQL)...');
      await initDb();
    }
  }

  rl.close();
}

main();
