import { Flame, Clock } from 'lucide-react';

interface StatsSummaryProps {
  streak: number;
  todayMinutes: number;
}

export const StatsSummary = ({ streak, todayMinutes }: StatsSummaryProps) => {
  const formatTime = (mins: number) => {
    if (mins < 60) return `${Math.round(mins)}m`;
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    return `${h}h ${m}m`;
  };

  return (
    <div className="stats-header-container">
      <div className="stats-card stats-streak">
        <div className="stats-icon"><Flame size={20} color={streak > 0 ? "#ff8c00" : "#ddd"} fill={streak > 0 ? "#ff8c00" : "none"} /></div>
        <div className="stats-info">
          <span className="stats-label">Streak</span>
          <span className="stats-value">{streak} <span className="stats-unit">days</span></span>
        </div>
      </div>
      
      <div className="stats-card stats-today">
        <div className="stats-icon"><Clock size={20} color="#3b82f6" /></div>
        <div className="stats-info">
          <span className="stats-label">Today</span>
          <span className="stats-value">{formatTime(todayMinutes)}</span>
        </div>
      </div>
    </div>
  );
};
