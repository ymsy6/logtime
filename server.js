import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

import dotenv from 'dotenv';
dotenv.config();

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
  const records = db.prepare(`
    SELECT r.*, GROUP_CONCAT(c.name) as category_names
    FROM study_records r
    LEFT JOIN study_record_categories rc ON r.id = rc.study_record_id
    LEFT JOIN categories c ON rc.category_id = c.id
    GROUP BY r.id
    ORDER BY r.started_at DESC
    LIMIT 100
  `).all();
  
  // Convert comma string back to array
  const formatted = records.map(r => ({
    ...r,
    categories: r.category_names ? r.category_names.split(',') : []
  }));
  res.json(formatted);
});

app.get('/api/categories', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();
  res.json(categories);
});

app.post('/api/categories', (req, res) => {
  const { name } = req.body;
  if (!name || name.length > 20) return res.status(400).json({ error: 'Name must be 1-20 chars' });
  
  try {
    const stmt = db.prepare('INSERT INTO categories (name) VALUES (?)');
    const info = stmt.run(name);
    res.json({ id: Number(info.lastInsertRowid), name });
  } catch (err) {
    res.status(400).json({ error: 'Category already exists or invalid' });
  }
});

// Start a new session
app.post('/api/records/start', (req, res) => {
  const { categoryIds } = req.body; // Expecting array of IDs
  const activeSession = db.prepare('SELECT id FROM study_records WHERE ended_at IS NULL').get();
  if (activeSession) {
    return res.status(400).json({ error: 'A session is already in progress' });
  }

  const startedAt = new Date().toISOString();
  
  // Transaction to ensure record and categories are linked atomically
  const runStart = db.transaction(() => {
    const stmt = db.prepare('INSERT INTO study_records (started_at) VALUES (?)');
    const info = stmt.run(startedAt);
    const recordId = info.lastInsertRowid;

    if (categoryIds && Array.isArray(categoryIds)) {
      const catStmt = db.prepare('INSERT INTO study_record_categories (study_record_id, category_id) VALUES (?, ?)');
      for (const catId of categoryIds) {
        catStmt.run(recordId, catId);
      }
    }
    return recordId;
  });

  const recordId = runStart();
  const newRecord = db.prepare('SELECT * FROM study_records WHERE id = ?').get(recordId);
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

const PORT = process.env.SERVER_PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Database: ${dbPath}`);
});
