import React from 'react';
import './ConfidenceBar.css';

interface ConfidenceBarProps {
  value: number;      // 0-1
  threshold: number;  // 0-1 (e.g. 0.65)
}

export const ConfidenceBar: React.FC<ConfidenceBarProps> = ({ value, threshold }) => {
  const percentage = Math.round(value * 100);
  const thresholdPercentage = Math.round(threshold * 100);

  return (
    <div className="confidence-block">
      <span className="confidence-title mono">VOICE DETECTION CONFIDENCE</span>
      <div className="confidence-main-val mono">{percentage}%</div>
      <div className="confidence-track-row">
        <div className="confidence-track-bar">
          <div 
            className="confidence-fill-bar" 
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }} 
          />
        </div>
        <span className="confidence-thresh-text mono">
          &gt; Threshold: {thresholdPercentage}%
        </span>
      </div>
    </div>
  );
};
