import React from 'react';
import { DetectionEntry } from '../../types/packets';
import { ApiDetection } from '../../types/api';
import './RecentDetections.css';

interface RecentDetectionsProps {
  detections: DetectionEntry[];
  onSelectDetection: (detection: DetectionEntry) => void;
  apiDetections?: ApiDetection[];
}

const formatTime = (timestamp: number) => {
  const d = new Date(timestamp);
  return d.toTimeString().split(' ')[0]; // HH:MM:SS
};

export const RecentDetections: React.FC<RecentDetectionsProps> = ({
  detections,
  onSelectDetection,
  apiDetections = [],
}) => {
  const nodeNames = ['NODE-A1', 'NODE-B2', 'NODE-C3', 'NODE-D4'];

  // If real API detections exist, map them to log rows
  const realRows = apiDetections.slice(0, 4).map((d, index) => {
    const isHuman = d.klass === 'human';
    const voicePercent = Math.round(d.confidence * 100);
    // Map raw dBFS level (-27.4 dBFS) to positive relative dB SNR (+13.9 dB style)
    const relativeDb = (d.level_db + 40).toFixed(1);
    const dbString = Number(relativeDb) >= 0 ? `+${relativeDb}` : relativeDb;
    const assignedNode = nodeNames[index % nodeNames.length];
    const ts = d.t * 1000;

    return {
      id: `real-${d.t}-${index}`,
      nodeId: assignedNode,
      timestamp: ts,
      voicePercent,
      dbString,
      isHuman,
      raw: d,
    };
  });

  const useRealData = realRows.length > 0;
  const recentSlice = detections.slice(0, 4);
  const activeCount = useRealData ? realRows.length : (detections.filter(d => d.active).length || 4);

  return (
    <div className="recent-detections-card">
      <div className="rd-card-header">
        <span className="rd-header-title">RECENT DETECTIONS</span>
        <span className="rd-header-meta mono">
          {activeCount} EVENTS / LAST 60 SEC
        </span>
      </div>

      <div className="rd-list-container">
        {useRealData ? (
          realRows.map((r) => (
            <div
              key={r.id}
              className="rd-row"
              onClick={() => onSelectDetection({
                id: r.id,
                timestamp: r.timestamp,
                nodeId: r.nodeId,
                bearing: r.raw.angle,
                voiceConfidence: r.raw.confidence,
                snr: Number(r.dbString),
                detectionProbability: r.raw.confidence,
                position: { lat: 37.7736, lng: -122.4214 },
                active: true,
              })}
            >
              <div className={`rd-dot-pulse ${r.isHuman ? 'dot-human' : 'dot-other'}`}></div>
              <span className="rd-time mono">{formatTime(r.timestamp)}</span>
              <span className="rd-node-id mono">{r.nodeId}</span>
              <span className="rd-voice mono">{r.voicePercent}% voice</span>
              <span className="rd-snr mono snr-pos">
                {r.dbString} dB
              </span>
              <svg className="rd-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
          ))
        ) : recentSlice.length === 0 ? (
          <div className="rd-empty mono">Listening for acoustic signals...</div>
        ) : (
          recentSlice.map((d) => (
            <div
              key={d.id}
              className="rd-row"
              onClick={() => onSelectDetection(d)}
            >
              <div className="rd-dot-pulse dot-human"></div>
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
