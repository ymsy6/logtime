import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, 'data/database.sqlite');
const db = new Database(dbPath);

// Ensure table exists with StudyRecord schema
db.exec(`
  CREATE TABLE IF NOT EXISTS study_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at DATETIME NOT NULL,
    ended_at DATETIME
  )
`);

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/records', (req, res) => {
  const records = db.prepare('SELECT * FROM study_records ORDER BY started_at DESC LIMIT 100').all();
  res.json(records);
});

// Start a new session
app.post('/api/records/start', (req, res) => {
  const activeSession = db.prepare('SELECT id FROM study_records WHERE ended_at IS NULL').get();
  if (activeSession) {
    return res.status(400).json({ error: 'A session is already in progress' });
  }

  const startedAt = new Date().toISOString();
  const stmt = db.prepare('INSERT INTO study_records (started_at) VALUES (?)');
  const info = stmt.run(startedAt);
  
  const newRecord = db.prepare('SELECT * FROM study_records WHERE id = ?').get(info.lastInsertRowid);
  res.json(newRecord);
});

// End current session
app.post('/api/records/end', (req, res) => {
  const activeSession = db.prepare('SELECT id FROM study_records WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1').get();
  if (!activeSession) {
    return res.status(400).json({ error: 'No active session to end' });
  }

  const endedAt = new Date().toISOString();
  db.prepare('UPDATE study_records SET ended_at = ? WHERE id = ?').run(endedAt, activeSession.id);
  
  const updatedRecord = db.prepare('SELECT * FROM study_records WHERE id = ?').get(activeSession.id);
  res.json(updatedRecord);
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Database: ${dbPath}`);
});
