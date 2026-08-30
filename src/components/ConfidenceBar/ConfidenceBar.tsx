import React from 'react';
import './ConfidenceBar.css';

interface ConfidenceBarProps {
  value: number;      // 0-1
  threshold: number;  // 0-1 (e.g. 0.65)
}

export const ConfidenceBar: React.FC<ConfidenceBarProps> = ({ value, threshold }) => {
  const percentage = Math.round(value * 100);
  const thresholdPercentage = Math.round(threshold * 100);
  
  let statusClass = 'low';
  if (value > threshold) {
    statusClass = 'high';
  } else if (threshold - value <= 0.1) {
    statusClass = 'medium';
  }

  return (
    <div className="confidence-container">
      <div className="confidence-header">
        <span className="confidence-label">Voice detection confidence</span>
        <span className="confidence-value">{percentage}%</span>
      </div>
      <div className="confidence-track">
        <div 
          className={`confidence-fill ${statusClass}`} 
          style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }} 
        />
        <div 
          className="confidence-threshold" 
          style={{ left: `${thresholdPercentage}%` }}
        >
          <div className="confidence-threshold-marker" />
          <span className="confidence-threshold-label">Threshold: {thresholdPercentage}%</span>
        </div>
      </div>
    </div>
  );
};
