import { useState, useEffect } from 'react';

interface TimerProps {
  startedAt: string;
  onEnd: () => void;
}

export const Timer = ({ startedAt, onEnd }: TimerProps) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getElapsedTime = (startStr: string) => {
    const start = new Date(startStr);
    const diff = now.getTime() - start.getTime();
    if (diff < 0) return '00:00:00';
    
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
  };

  return (
    <div className="timer-container">
      <div className="timer-value">
        {getElapsedTime(startedAt)}
      </div>
      <button 
        onClick={onEnd} 
        className="btn-danger"
      >
        Finish Study
      </button>
    </div>
  );
};
