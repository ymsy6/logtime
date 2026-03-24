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
    categories_json: string | null;
  }

  const records = db.prepare(`
    SELECT r.*, 
      (SELECT json_group_array(json_object('id', c.id, 'name', c.name, 'hue', c.hue))
       FROM study_record_categories rc
       JOIN categories c ON rc.category_id = c.id
       WHERE rc.study_record_id = r.id) as categories_json
    FROM study_records r
    ORDER BY r.started_at DESC
    LIMIT 100
  `).all() as RawRecord[];
  
  const formatted = records.map(r => ({
    ...r,
    categories: r.categories_json ? JSON.parse(r.categories_json) : []
  }));
  res.json(formatted);
});

app.get('/api/categories', (_req: Request, res: Response) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all() as Category[];
  res.json(categories);
});

app.post('/api/categories', (req: Request, res: Response) => {
  const { name, hue } = req.body;
  if (!name || name.length > 20) {
    return res.status(400).json({ error: 'Name must be 1-20 chars' });
  }
  
  const hueVal = (hue !== undefined && hue !== null) ? Number(hue) : 200;
  
  try {
    const stmt = db.prepare('INSERT INTO categories (name, hue) VALUES (?, ?)');
    const info = stmt.run(name, hueVal);
    res.json({ id: Number(info.lastInsertRowid), name, hue: hueVal });
  } catch (err) {
    console.error('Error creating category:', err);
    res.status(400).json({ error: 'Category already exists or invalid' });
  }
});

app.patch('/api/categories/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, hue } = req.body;
  
  if (name && name.length > 20) {
    return res.status(400).json({ error: 'Name must be at most 20 chars' });
  }

  try {
    const sets: string[] = [];
    const params: (string | number)[] = [];
    
    if (name !== undefined) {
      sets.push('name = ?');
      params.push(name);
    }
    if (hue !== undefined) {
      sets.push('hue = ?');
      params.push(hue);
    }
    
    if (sets.length === 0) {
      return res.status(400).json({ error: 'Nothing to update' });
    }
    
    params.push(id as string);
    const stmt = db.prepare(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`);
    const result = stmt.run(...params);
    
    if (result.changes > 0) {
      const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Category;
      res.json(updated);
    } else {
      res.status(404).json({ error: 'Category not found' });
    }
  } catch (err) {
    console.error('Error updating category:', err);
    res.status(400).json({ error: 'Update failed' });
  }
});

app.delete('/api/categories/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const deleteCatTransaction = db.transaction((catId: string) => {
      db.prepare('DELETE FROM study_record_categories WHERE category_id = ?').run(catId);
      const result = db.prepare('DELETE FROM categories WHERE id = ?').run(catId);
      return result;
    });

    const result = deleteCatTransaction(id as string);
    if (result.changes > 0) {
      res.json({ message: 'Category deleted' });
    } else {
      res.status(404).json({ error: 'Category not found' });
    }
  } catch (err) {
    console.error('Error deleting category:', err);
    res.status(500).json({ error: 'Internal server error' });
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

interface RawRecordWithJson extends StudyRecord {
  categories_json: string | null;
}

// Helper for stats logic
function getStats(records: RawRecordWithJson[], categories: Category[]) {
  const statsByDate: Record<string, Record<number, number>> = {};
  const studyDays = new Set<string>();
  
  const now = new Date();
  const todayStr = now.toLocaleDateString('sv-SE'); // YYYY-MM-DD
  
  // Create category map for easy lookup
  const catMap = new Map(categories.map(c => [c.id, c]));

  for (const rec of records) {
    const start = new Date(rec.started_at);
    const end = rec.ended_at ? new Date(rec.ended_at) : now;
    
    // Split record by days
    let current = new Date(start);
    while (current < end) {
      const dateStr = current.toLocaleDateString('sv-SE');
      studyDays.add(dateStr);
      
      const nextDay = new Date(current);
      nextDay.setHours(24, 0, 0, 0); // Next day midnight
      
      const boundary = nextDay < end ? nextDay : end;
      const durationMs = boundary.getTime() - current.getTime();
      const durationMin = durationMs / (1000 * 60);
      
      if (!statsByDate[dateStr]) statsByDate[dateStr] = {};
      
      // We need to know which categories this record belongs to
      // The original records have categories as JSON (id, name, hue)
      const recCats = rec.categories_json ? JSON.parse(rec.categories_json) : [];
      if (recCats.length > 0) {
        const perCatMin = durationMin / recCats.length;
        for (const cat of recCats) {
          statsByDate[dateStr][cat.id] = (statsByDate[dateStr][cat.id] || 0) + perCatMin;
        }
      } else {
        // Uncategorized
        statsByDate[dateStr][0] = (statsByDate[dateStr][0] || 0) + durationMin;
      }
      
      current = boundary;
    }
  }

  // Calculate Streak
  let streak = 0;
  const checkDate = new Date(now);
  
  // If no record today, but yes yesterday, streak keeps going
  if (!studyDays.has(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }
  
  while (studyDays.has(checkDate.toLocaleDateString('sv-SE'))) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Weekly stats
  const weekly = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('sv-SE');
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    
    const dayStats = statsByDate[dateStr] || {};
    const categoriesList = Object.entries(dayStats).map(([idStr, minutes]) => {
      const id = Number(idStr);
      const cat = catMap.get(id);
      return {
        id,
        name: cat ? cat.name : (id === 0 ? 'Uncategorized' : 'Unknown'),
        hue: cat ? cat.hue : 0,
        minutes: Math.round(minutes * 10) / 10
      };
    });

    weekly.push({
      date: dateStr,
      dayName,
      totalMinutes: Math.round(Object.values(dayStats).reduce((a, b) => a + b, 0) * 10) / 10,
      categories: categoriesList
    });
  }

  return {
    summary: {
      streakDays: streak,
      todayMinutes: Math.round((Object.values(statsByDate[todayStr] || {}).reduce((a, b) => a + b, 0)) * 10) / 10
    },
    weekly
  };
}

app.get('/api/stats', (_req: Request, res: Response) => {
  try {
    const categories = db.prepare('SELECT * FROM categories').all() as Category[];
    const records = db.prepare(`
      SELECT r.*, 
        (SELECT json_group_array(json_object('id', c.id, 'name', c.name, 'hue', c.hue))
         FROM study_record_categories rc
         JOIN categories c ON rc.category_id = c.id
         WHERE rc.study_record_id = r.id) as categories_json
      FROM study_records r
    `).all() as RawRecordWithJson[];

    const stats = getStats(records, categories);
    res.json(stats);
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to calculate stats' });
  }
});

const PORT = process.env.SERVER_PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Database: ${dbPath}`);
});
