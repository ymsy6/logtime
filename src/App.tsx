import { useState, useEffect, useCallback, useMemo } from 'react';
import { CategorySelector } from './components/CategorySelector';
import { Timer } from './components/Timer';
import { RecordList } from './components/RecordList';
import { StatsSummary } from './components/StatsSummary';
import { WeeklyChart } from './components/WeeklyChart';
import type { StudyRecordWithCategories, Category, StatsResponse } from './schema';
import './index.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001/api';

function App() {
  const [records, setRecords] = useState<StudyRecordWithCategories[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [notif, setNotif] = useState<{ type: 'success' | 'info' | 'error', text: string } | null>(null);

  const showNotif = (type: 'success' | 'info' | 'error', text: string) => {
    setNotif({ type, text });
  };

  useEffect(() => {
    if (notif) {
      const timer = setTimeout(() => setNotif(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notif]);

  const fetchData = useCallback(async () => {
    try {
      const [recRes, catRes, statRes] = await Promise.all([
        fetch(`${API_BASE}/records`),
        fetch(`${API_BASE}/categories`),
        fetch(`${API_BASE}/stats`)
      ]);
      if (recRes.ok && catRes.ok && statRes.ok) {
        setRecords(await recRes.json());
        setCategories(await catRes.json());
        setStats(await statRes.json());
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
        await fetchData();
        showNotif('success', 'Session started');
      } else if (response.status === 400) {
        await fetchData();
        showNotif('info', 'Synced: Session already exists');
      }
    } catch (err) {
      console.error('Error starting session:', err);
      showNotif('error', 'Connection failed');
    }
  };

  const handleEnd = async () => {
    if (!activeSession) return;
    try {
      const response = await fetch(`${API_BASE}/records/end`, { method: 'POST' });
      
      if (response.ok) {
        await fetchData();
        showNotif('success', 'Session ended');
      } else if (response.status === 400) {
        await fetchData();
        showNotif('info', 'Synced: Session already ended');
      }
    } catch (err) {
      console.error('Error ending session:', err);
      showNotif('error', 'Connection failed');
    }
  };

  const handleAddCategory = async (name: string, hue: number) => {
    try {
      const response = await fetch(`${API_BASE}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, hue })
      });
      if (response.ok) {
        await fetchData();
        showNotif('success', 'Category added');
      }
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

  const deleteRecord = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE}/records/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        setRecords(prev => prev.filter(r => r.id !== id));
        showNotif('success', 'Record deleted');
      }
    } catch (err) {
      console.error('Failed to delete record:', err);
      showNotif('error', 'Delete failed');
    }
  };

  return (
    <div className="container">
      <header>
        <div className="header-left">
          <div className={`status-badge ${isReady ? 'status-online' : 'status-connecting'}`}>
            {isReady ? 'Active' : 'Disconnected'}
          </div>
          <h1>log.time</h1>
        </div>
        
        {notif && (
          <div className={`notification notif-${notif.type}`}>
            {notif.text}
          </div>
        )}
      </header>

      <main className="main-action">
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
                  onUpdate={async (id, updates) => {
                    try {
                      const res = await fetch(`${API_BASE}/categories/${id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updates)
                      });
                      if (res.ok) {
                        await fetchData();
                        showNotif('success', 'Category updated');
                      }
                    } catch {
                      showNotif('error', 'Update failed');
                    }
                  }}
                  onDelete={async (id) => {
                    try {
                      const res = await fetch(`${API_BASE}/categories/${id}`, { method: 'DELETE' });
                      if (res.ok) {
                        await fetchData();
                        showNotif('success', 'Category deleted');
                      }
                    } catch {
                      showNotif('error', 'Delete failed');
                    }
                  }}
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

        {stats && (
          <section className="dashboard-section">
            <StatsSummary 
              streak={stats.summary.streakDays} 
              todayMinutes={stats.summary.todayMinutes} 
            />
            <WeeklyChart data={stats.weekly} />
          </section>
        )}

        <section className="history-section">
          <h2>History</h2>
          <RecordList records={records} onDelete={deleteRecord} />
        </section>
      </main>
    </div>
  );
}

export default App;
