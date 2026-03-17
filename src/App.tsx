import { useState, useEffect, useCallback, useMemo } from 'react';
import './index.css';

interface StudyRecord {
  id: number;
  started_at: string;
  ended_at: string | null;
}

const API_BASE = 'http://localhost:3001/api/records';

function App() {
  const [records, setRecords] = useState<StudyRecord[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [now, setNow] = useState(new Date());

  // Update current time every second for the counter
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchRecords = useCallback(async () => {
    try {
      const response = await fetch(API_BASE);
      if (response.ok) {
        const data = await response.json();
        setRecords(data);
        setIsReady(true);
      }
    } catch (err) {
      console.error('Error fetching records:', err);
      setIsReady(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // Derive active session
  const activeSession = useMemo(() => 
    records.find(r => !r.ended_at), 
    [records]
  );

  const startSession = async () => {
    if (activeSession) return;
    try {
      const response = await fetch(`${API_BASE}/start`, { method: 'POST' });
      if (response.ok) fetchRecords();
    } catch (err) {
      console.error('Error starting session:', err);
    }
  };

  const endSession = async () => {
    if (!activeSession) return;
    try {
      const response = await fetch(`${API_BASE}/end`, { method: 'POST' });
      if (response.ok) fetchRecords();
    } catch (err) {
      console.error('Error ending session:', err);
    }
  };

  const getElapsedTime = (startedAt: string) => {
    const start = new Date(startedAt);
    const diff = now.getTime() - start.getTime();
    if (diff < 0) return '00:00:00';
    
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
  };

  const formatDuration = (start: string, end: string) => {
    const diff = new Date(end).getTime() - new Date(start).getTime();
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${m}m ${s}s`;
  };

  return (
    <div className="container">
      <header>
        <div className={`status-badge ${isReady ? 'status-online' : 'status-connecting'}`}>
          {isReady ? 'Active' : 'Disconnected'}
        </div>
        <h1>log.time</h1>
      </header>

      <section className="timer-display" style={{ textAlign: 'center', marginBottom: '3rem' }}>
        {activeSession ? (
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {getElapsedTime(activeSession.started_at)}
            </div>
            <button 
              onClick={endSession} 
              style={{ marginTop: '1.5rem', background: '#ff4444' }}
            >
              Finish Study
            </button>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 700, color: '#ddd' }}>
              00:00:00
            </div>
            <button 
              onClick={startSession} 
              disabled={!isReady}
              style={{ marginTop: '1.5rem' }}
            >
              Start Study
            </button>
          </div>
        )}
      </section>

      <div className="log-list">
        {records.map((r) => (
          <div key={r.id} className="log-item">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="log-message">
                {r.ended_at ? 'Study Session' : 'Ongoing Session...'}
              </span>
              <span className="log-time">
                {new Date(r.started_at).toLocaleDateString()} {new Date(r.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            {r.ended_at && (
              <div style={{ fontSize: '0.8rem', color: '#888' }}>
                Duration: {formatDuration(r.started_at, r.ended_at)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
