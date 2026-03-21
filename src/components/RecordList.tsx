import type { StudyRecordWithCategories } from '../schema';

interface RecordListProps {
  records: StudyRecordWithCategories[];
  onDelete: (id: number) => void;
}

export const RecordList = ({ records, onDelete }: RecordListProps) => {
  const formatDuration = (start: string, end: string) => {
    const diff = new Date(end).getTime() - new Date(start).getTime();
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${m}m ${s}s`;
  };

  return (
    <div className="log-list">
      {records.length === 0 ? (
        <div className="empty-state">No logs yet.</div>
      ) : (
        records.map((r) => (
          <div key={r.id} className="log-item">
            <div className="log-header">
              <div className="log-info">
                <span className="log-label">
                  {r.ended_at ? 'Study Session' : 'Ongoing Session...'}
                </span>
                <span className="log-time">
                  {new Date(r.started_at).toLocaleDateString()} {new Date(r.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="log-actions">
                {r.categories.length > 0 && (
                  <div className="log-categories">
                    {r.categories.map(c => (
                      <span 
                        key={c.id} 
                        className="log-category-tag"
                        style={{ 
                          backgroundColor: `hsla(${c.hue}, 70%, 50%, 0.1)`,
                          color: `hsl(${c.hue}, 70%, 35%)`,
                          borderLeft: `3px solid hsl(${c.hue}, 70%, 50%)`
                        }}
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                )}
                {r.ended_at && (
                  <button 
                    className="btn-delete" 
                    title="Delete record"
                    onClick={() => {
                      if (confirm('Delete this record?')) onDelete(r.id);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
            {r.ended_at && (
              <div className="log-duration">
                Duration: {formatDuration(r.started_at, r.ended_at)}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
};
