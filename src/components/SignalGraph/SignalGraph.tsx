import React, { useMemo } from 'react';
import './SignalGraph.css';

interface SignalGraphProps {
  history: { time: number; voice: number; snr: number }[];
}

export const SignalGraph: React.FC<SignalGraphProps> = ({ history }) => {
  const width = 320;
  const height = 75;
  const timeWindow = 60000; // 60 seconds

  const { pathData, areaData } = useMemo(() => {
    const now = Date.now();
    const minTime = now - timeWindow;

    // Use history or create stable sample points if starting
    const validHistory = (history || []).filter(h => h.time >= minTime);

    if (validHistory.length < 2) {
      // Placeholder realistic rescue signal line
      const baselinePoints = [
        { x: 0, y: 35 },
        { x: 40, y: 45 },
        { x: 80, y: 40 },
        { x: 120, y: 48 },
        { x: 160, y: 42 },
        { x: 200, y: 44 },
        { x: 240, y: 32 },
        { x: 280, y: 45 },
        { x: 320, y: 36 }
      ];
      let d = `M ${baselinePoints[0].x} ${baselinePoints[0].y}`;
      for (let i = 1; i < baselinePoints.length; i++) {
        d += ` L ${baselinePoints[i].x} ${baselinePoints[i].y}`;
      }
      const area = `${d} L ${width} ${height} L 0 ${height} Z`;
      return { pathData: d, areaData: area };
    }

    const points = validHistory.map(h => {
      const x = Math.max(0, Math.min(width, ((h.time - minTime) / timeWindow) * width));
      const y = Math.max(5, Math.min(height - 5, height - h.voice * (height - 10) - 5));
      return { x, y };
    });

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }
    const areaD = `${d} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

    return { pathData: d, areaData: areaD };
  }, [history, width, height]);

  return (
    <div className="signal-graph-wrap">
      <div className="sg-chart-area">
        <svg className="sg-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="redAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} className="sg-grid" />
          <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} className="sg-grid" />
          <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} className="sg-grid" />

          {/* Fill & Line */}
          <path d={areaData} fill="url(#redAreaGrad)" />
          <path d={pathData} fill="none" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
        </svg>

        <div className="sg-y-labels mono">
          <span>1.0</span>
          <span>0.5</span>
          <span>0</span>
        </div>
      </div>

      <div className="sg-x-labels mono">
        <span>60s</span>
        <span>45s</span>
        <span>30s</span>
        <span>15s</span>
        <span>Now</span>
      </div>
    </div>
  );
};
