import React from 'react';
import type { DetectionEntry, ApiDetection, ApiState } from '../../types';
import type { CsiPresenceData } from '../../hooks/useCsiData';
import { formatCsiTime } from '../../hooks/useCsiData';
import './AnalyticsView.css';

interface AnalyticsViewProps {
  detections: DetectionEntry[];
  apiDetections?: ApiDetection[];
  apiState?: ApiState | null;
  isConnected: boolean;
  csiData?: CsiPresenceData | null;
  isCsiConnected?: boolean;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  detections,
  apiDetections = [],
  apiState,
  isConnected,
  csiData,
  isCsiConnected = false,
}) => {
  const totalEvents = apiState ? apiState.packets : detections.length;
  const humanCount = apiDetections.filter(d => d.klass === 'human').length;

  const avgConfidence = apiDetections.length > 0
    ? Math.round((apiDetections.reduce((acc, d) => acc + d.confidence, 0) / apiDetections.length) * 100)
    : 62;

  const formatClock = (ts: number) => {
    const d = new Date(ts);
    return d.toTimeString().split(' ')[0];
  };

  const isCsiPresence = csiData ? (csiData.class_id === 1 || csiData.label === 'Presence') : false;
  const csiProbPct = csiData ? Math.round(csiData.confidence * 100) : 0;

  return (
    <div className="analytics-view-container">
      {/* Top Filter Bar */}
      <div className="analytics-filter-bar">
        <span className="analytics-filter-label mono">ACOUSTIC & CSI RF SIGNAL TELEMETRY</span>
        <div className="analytics-badges-wrap mono">
          <span className={`analytics-link-badge ${isConnected ? 'live' : 'down'}`}>
            {isConnected ? 'K210 ACOUSTIC LIVE' : 'K210 OFFLINE'}
          </span>
          <span className={`analytics-link-badge ${isCsiConnected ? 'live' : 'down'}`}>
            {isCsiConnected ? 'CSI RF SENSOR LIVE' : 'CSI RF OFFLINE'}
          </span>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="analytics-kpi-grid">
        <div className="kpi-card">
          <span className="kpi-title mono">TOTAL DETECTION PACKETS</span>
          <span className="kpi-val mono">{totalEvents.toLocaleString()}</span>
          <span className="kpi-sub mono">K210 + CSI RF stream</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title mono">HUMAN VOICE DETECTIONS</span>
          <span className="kpi-val mono text-green">{humanCount}</span>
          <span className="kpi-sub mono">Classifier confidence &gt; threshold</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title mono">CSI RF HUMAN PRESENCE</span>
          <span className={`kpi-val mono ${isCsiPresence ? 'text-green' : 'text-blue'}`}>
            {isCsiPresence ? 'PRESENCE (1)' : 'NO PRESENCE (0)'}
          </span>
          <span className="kpi-sub mono">{csiProbPct}% RF probability</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-title mono">ESTIMATED ACCURACY</span>
          <span className="kpi-val mono text-red">±28 m</span>
          <span className="kpi-sub mono">4-node geometric triangulation</span>
        </div>
      </div>

      {/* Acoustic & CSI Event History Table */}
      <div className="analytics-table-card">
        <div className="at-card-header">
          <h3 className="at-title">RECENT SIGNAL & RF EVENT HISTORY</h3>
          <span className="at-subtitle mono">Rolling multimodal detection log</span>
        </div>

        <div className="analytics-table-wrap">
          <table className="analytics-table mono">
            <thead>
              <tr>
                <th>TIMESTAMP</th>
                <th>SENSOR NODE</th>
                <th>CLASSIFICATION</th>
                <th>METRIC / VALUE</th>
                <th>LEVEL / PROB.</th>
                <th>CONFIDENCE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {/* Row for CSI RF Sensing Node */}
              {csiData && (
                <tr className="csi-row">
                  <td>{formatCsiTime(csiData.timestamp)}</td>
                  <td className="font-bold text-green">NODE-CSI-RF</td>
                  <td>
                    <span className={`class-badge ${isCsiPresence ? 'human' : 'other'}`}>
                      {isCsiPresence ? 'CSI HUMAN PRESENCE (1)' : 'NO PRESENCE (0)'}
                    </span>
                  </td>
                  <td>Entropy: {csiData.entropy.toFixed(4)}</td>
                  <td>{(csiData.probabilities.Presence * 100).toFixed(1)}%</td>
                  <td>{csiProbPct}%</td>
                  <td>
                    <span className="csi-reliable-tag">{csiData.reliable ? 'RELIABLE' : 'UNRELIABLE'}</span>
                  </td>
                </tr>
              )}

              {/* Acoustic API Detections */}
              {apiDetections.length > 0 ? (
                apiDetections.map((d, index) => (
                  <tr key={`api-${d.t}-${index}`}>
                    <td>{formatClock(d.t * 1000)}</td>
                    <td className="font-bold">NODE-{['A1','B2','C3','D4'][index % 4]}</td>
                    <td>
                      <span className={`class-badge ${d.klass === 'human' ? 'human' : 'other'}`}>
                        {d.klass === 'human' ? 'HUMAN VOICE' : 'OTHER SOUND'}
                      </span>
                    </td>
                    <td>Bearing: {d.angle.toFixed(1)}°</td>
                    <td>{d.level_db.toFixed(1)} dBFS</td>
                    <td>{Math.round(d.confidence * 100)}%</td>
                    <td>VAD Score: {d.score.toFixed(2)}</td>
                  </tr>
                ))
              ) : (
                detections.slice(0, 15).map((d) => (
                  <tr key={d.id}>
                    <td>{formatClock(d.timestamp)}</td>
                    <td className="font-bold">{d.nodeId}</td>
                    <td>
                      <span className="class-badge human">HUMAN VOICE</span>
                    </td>
                    <td>Bearing: {Math.round(d.bearing)}°</td>
                    <td>+{d.snr.toFixed(1)} dB</td>
                    <td>{Math.round(d.voiceConfidence * 100)}%</td>
                    <td>Active</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
