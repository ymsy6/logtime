import express, { Request, Response } from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Category, StudyRecord } from './src/schema';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, 'data/database.sqlite');
const db = new Database(dbPath);

// Ensure base table exists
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

// API Endpoints

app.get('/api/records', (_req: Request, res: Response) => {
  interface RawRecord extends StudyRecord {
    category_names: string | null;
  }

  const records = db.prepare(`
    SELECT r.*, GROUP_CONCAT(c.name) as category_names
    FROM study_records r
    LEFT JOIN study_record_categories rc ON r.id = rc.study_record_id
    LEFT JOIN categories c ON rc.category_id = c.id
    GROUP BY r.id
    ORDER BY r.started_at DESC
    LIMIT 100
  `).all() as RawRecord[];
  
  const formatted = records.map(r => ({
    ...r,
    categories: r.category_names ? r.category_names.split(',') : []
  }));
  res.json(formatted);
});

app.get('/api/categories', (_req: Request, res: Response) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all() as Category[];
  res.json(categories);
});

app.post('/api/categories', (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name || name.length > 20) {
    return res.status(400).json({ error: 'Name must be 1-20 chars' });
  }
  
  try {
    const stmt = db.prepare('INSERT INTO categories (name) VALUES (?)');
    const info = stmt.run(name);
    res.json({ id: Number(info.lastInsertRowid), name });
  } catch {
    res.status(400).json({ error: 'Category already exists or invalid' });
  }
});

app.post('/api/records/start', (req: Request, res: Response) => {
  const { categoryIds } = req.body;
  const activeSession = db.prepare('SELECT id FROM study_records WHERE ended_at IS NULL').get() as StudyRecord | undefined;
  
  if (activeSession) {
    return res.status(400).json({ error: 'A session is already in progress' });
  }

  const startedAt = new Date().toISOString();
  
  const runStart = db.transaction((ids: number[]) => {
    const stmt = db.prepare('INSERT INTO study_records (started_at) VALUES (?)');
    const info = stmt.run(startedAt);
    const recordId = info.lastInsertRowid;

    if (ids && Array.isArray(ids)) {
      const catStmt = db.prepare('INSERT INTO study_record_categories (study_record_id, category_id) VALUES (?, ?)');
      for (const catId of ids) {
        catStmt.run(recordId, catId);
      }
    }
    return recordId;
  });

  const recordId = runStart(categoryIds);
  const newRecord = db.prepare('SELECT * FROM study_records WHERE id = ?').get(recordId) as StudyRecord;
  res.json(newRecord);
});

app.post('/api/records/end', (_req: Request, res: Response) => {
  const activeSession = db.prepare('SELECT id FROM study_records WHERE ended_at IS NULL ORDER BY started_at DESC LIMIT 1').get() as StudyRecord | undefined;
  
  if (!activeSession) {
    return res.status(400).json({ error: 'No active session to end' });
  }

  const endedAt = new Date().toISOString();
  db.prepare('UPDATE study_records SET ended_at = ? WHERE id = ?').run(endedAt, activeSession.id);
  
  const updatedRecord = db.prepare('SELECT * FROM study_records WHERE id = ?').get(activeSession.id) as StudyRecord;
  res.json(updatedRecord);
});

app.delete('/api/records/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  try {
    const deleteTransaction = db.transaction((idToDelete: string) => {
      db.prepare('DELETE FROM study_record_categories WHERE study_record_id = ?').run(idToDelete);
      const result = db.prepare('DELETE FROM study_records WHERE id = ?').run(idToDelete);
      return result;
    });

    const result = deleteTransaction(id as string);
    
    if (result.changes > 0) {
      res.json({ message: 'Record deleted successfully' });
    } else {
      res.status(404).json({ error: 'Record not found' });
    }
  } catch (err) {
    console.error('Error deleting record:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.SERVER_PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Database: ${dbPath}`);
});
