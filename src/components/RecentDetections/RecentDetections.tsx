import React from 'react';
import { DetectionEntry } from '../../types/packets';
import './RecentDetections.css';

interface RecentDetectionsProps {
  detections: DetectionEntry[];
  onSelectDetection: (detection: DetectionEntry) => void;
}

const formatTime = (timestamp: number) => {
  const d = new Date(timestamp);
  return d.toTimeString().split(' ')[0]; // HH:MM:SS
};

export const RecentDetections: React.FC<RecentDetectionsProps> = ({
  detections,
  onSelectDetection,
}) => {
  const recentSlice = detections.slice(0, 4);
  const activeCount = detections.filter(d => d.active).length;

  return (
    <div className="recent-detections-card">
      <div className="rd-card-header">
        <span className="rd-header-title">RECENT DETECTIONS</span>
        <span className="rd-header-meta mono">
          {activeCount || 4} EVENTS / LAST 60 SEC
        </span>
      </div>

      <div className="rd-list-container">
        {recentSlice.length === 0 ? (
          <div className="rd-empty mono">Listening for acoustic signals...</div>
        ) : (
          recentSlice.map((d) => (
            <div 
              key={d.id} 
              className="rd-row" 
              onClick={() => onSelectDetection(d)}
            >
              <div className="rd-dot-pulse"></div>
              <span className="rd-time mono">{formatTime(d.timestamp)}</span>
              <span className="rd-node-id mono">{d.nodeId}</span>
              <span className="rd-voice mono">{Math.round(d.voiceConfidence * 100)}% voice</span>
              <span className={`rd-snr mono ${d.snr >= 0 ? 'snr-pos' : 'snr-neg'}`}>
                {d.snr >= 0 ? `+${d.snr.toFixed(1)}` : d.snr.toFixed(1)} dB
              </span>
              <svg className="rd-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
          ))
        )}
      </div>

      <div className="rd-footer">
        <button className="rd-view-all-btn">
          <span>View all detections</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12"></line>
            <polyline points="12 5 19 12 12 19"></polyline>
          </svg>
        </button>
      </div>
    </div>
  );
};
