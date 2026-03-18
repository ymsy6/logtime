import { useState, useEffect, useCallback, useMemo } from 'react';
import { CategorySelector } from './components/CategorySelector';
import { Timer } from './components/Timer';
import { RecordList } from './components/RecordList';
import type { StudyRecordWithCategories, Category } from './schema';
import './index.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';

function App() {
  const [records, setRecords] = useState<StudyRecordWithCategories[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [isReady, setIsReady] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [recRes, catRes] = await Promise.all([
        fetch(`${API_BASE}/records`),
        fetch(`${API_BASE}/categories`)
      ]);
      if (recRes.ok && catRes.ok) {
        setRecords(await recRes.json());
        setCategories(await catRes.json());
        setIsReady(true);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setIsReady(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await fetchData();
    };
    init();
  }, [fetchData]);

  const activeSession = useMemo(() => 
    records.find(r => !r.ended_at), 
    [records]
  );

  const handleStart = async () => {
    if (activeSession) return;
    try {
      const response = await fetch(`${API_BASE}/records/start`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryIds: selectedCategoryIds })
      });
      if (response.ok) {
        setSelectedCategoryIds([]);
        fetchData();
      }
    } catch (err) {
      console.error('Error starting session:', err);
    }
  };

  const handleEnd = async () => {
    if (!activeSession) return;
    try {
      const response = await fetch(`${API_BASE}/records/end`, { method: 'POST' });
      if (response.ok) fetchData();
    } catch (err) {
      console.error('Error ending session:', err);
    }
  };

  const handleAddCategory = async (name: string) => {
    try {
      const response = await fetch(`${API_BASE}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (response.ok) fetchData();
    } catch (err) {
      console.error('Error adding category:', err);
    }
  };

  const toggleCategory = (id: number) => {
    if (!id) {
      setSelectedCategoryIds([]);
      return;
    }
    // Single selection for dropdown
    setSelectedCategoryIds([id]);
  };

  return (
    <div className="container">
      <header>
        <div className={`status-badge ${isReady ? 'status-online' : 'status-connecting'}`}>
          {isReady ? 'Active' : 'Disconnected'}
        </div>
        <h1>log.time</h1>
      </header>

      <section className="main-action">
        <div className="timer-display-wrapper">
          {activeSession ? (
            <Timer startedAt={activeSession.started_at} onEnd={handleEnd} />
          ) : (
            <div className="timer-container">
              <div className="timer-value" style={{ color: '#eee' }}>00:00:00</div>
              <div className="setup-container">
                <CategorySelector 
                  categories={categories}
                  selectedIds={selectedCategoryIds}
                  onToggle={toggleCategory}
                  onAdd={handleAddCategory}
                />
                <button 
                  className="btn-start"
                  onClick={handleStart} 
                  disabled={!isReady}
                >
                  Start Study
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <RecordList records={records} />
    </div>
  );
}

export default App;
