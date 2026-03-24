import type { StatsRecord } from '../schema';

interface WeeklyChartProps {
  data: StatsRecord[];
}

export const WeeklyChart = ({ data }: WeeklyChartProps) => {
  const maxMins = Math.max(...data.map(d => d.totalMinutes), 60);
  
  // Calculate smart tick intervals
  let tickIntervalMins = 60; // 1h
  if (maxMins > 1440) tickIntervalMins = 600; // 10h if > 24h
  else if (maxMins > 600) tickIntervalMins = 300; // 5h if > 10h
  else if (maxMins > 300) tickIntervalMins = 120; // 2h if > 5h
  
  const tickCount = Math.ceil(maxMins / tickIntervalMins);
  const chartMaxMins = tickCount * tickIntervalMins;
  
  const yTicks = [];
  for (let i = 0; i <= tickCount; i++) {
    yTicks.push(i * tickIntervalMins);
  }
  yTicks.reverse();

  return (
    <div className="weekly-chart-wrapper">
      <div className="chart-y-axis">
        {yTicks.map(mins => (
          <div key={mins} className="y-tick">
            {mins === 0 ? '0' : (mins % 60 === 0 ? `${mins / 60}h` : `${(mins / 60).toFixed(1)}h`)}
          </div>
        ))}
      </div>
      
      <div className="chart-content">
        <div className="chart-grid">
          {yTicks.map(mins => (
            <div key={mins} className="grid-line" />
          ))}
        </div>
        
        <div className="chart-bars">
          {data.map((day) => {
            const heightPercent = (day.totalMinutes / chartMaxMins) * 100;
            
            return (
              <div key={day.date} className="chart-column">
                <div className="bar-wrapper">
                  <div 
                    className="bar-bg" 
                    style={{ height: `${heightPercent || 0}%` }}
                  >
                    {day.categories.map((cat, idx) => {
                      const catHeight = (cat.minutes / day.totalMinutes) * 100;
                      return (
                        <div 
                          key={cat.id || idx}
                          className="bar-segment"
                          style={{ 
                            height: `${catHeight}%`,
                            backgroundColor: `hsl(${cat.hue}, 70%, 55%)` 
                          }}
                          title={`${cat.name}: ${cat.minutes}m`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="bar-label">
                  <span className="day-name">{day.dayName}</span>
                  <span className="day-date">{day.date.split('-').slice(1).join('/')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
