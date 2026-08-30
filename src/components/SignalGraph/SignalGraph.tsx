import React, { useMemo } from 'react';
import './SignalGraph.css';

interface SignalGraphProps {
  history: { time: number; voice: number; snr: number }[];
}

export const SignalGraph: React.FC<SignalGraphProps> = ({ history }) => {
  const width = 300;
  const height = 80;
  const timeWindow = 60000; // 60 seconds

  const { pathData, areaData } = useMemo(() => {
    if (!history || history.length === 0) {
      const flatY = height;
      return {
        pathData: `M 0 ${flatY} L ${width} ${flatY}`,
        areaData: `M 0 ${flatY} L ${width} ${flatY} L ${width} ${height} L 0 ${height} Z`
      };
    }

    const now = Date.now();
    const minTime = now - timeWindow;

    // Filter history to last 60 seconds
    const validHistory = history.filter(h => h.time >= minTime);

    if (validHistory.length === 0) {
      const flatY = height;
      return {
        pathData: `M 0 ${flatY} L ${width} ${flatY}`,
        areaData: `M 0 ${flatY} L ${width} ${flatY} L ${width} ${height} L 0 ${height} Z`
      };
    }

    const points = validHistory.map(h => {
      // Map time to X (0 to width)
      const x = Math.max(0, Math.min(width, ((h.time - minTime) / timeWindow) * width));
      // Map voice (0-1) to Y (height to 0)
      const y = Math.max(0, Math.min(height, height - h.voice * height));
      return { x, y };
    });

    // Ensure we start at the edge if we have data
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x} ${points[i].y}`;
    }

    const areaD = `${d} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

    return { pathData: d, areaData: areaD };
  }, [history, width, height, timeWindow]);

  return (
    <div className="signal-graph-container">
      <svg className="signal-graph-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {/* Horizontal grid lines */}
        <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} className="sg-grid-line" />
        <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} className="sg-grid-line" />
        <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} className="sg-grid-line" />

        {/* Fill area */}
        <path d={areaData} className="sg-area-fill" />
        
        {/* Line */}
        <path d={pathData} className="sg-line" />
      </svg>
      <div className="sg-y-axis">
        <span>1.0</span>
        <span>0.5</span>
        <span>0</span>
      </div>
    </div>
  );
};
