import React from 'react';
import type { ApiDetection, ApiState } from '../../types';
import { CsiPresenceData, CsiHistoryEntry, formatCsiTime } from '../../hooks/useCsiData';
import { PolarPlot } from '../PolarPlot/PolarPlot';
import './PolarModal.css';

interface PolarModalProps {
  isOpen: boolean;
  onClose: () => void;
  detections: ApiDetection[];
  apiState: ApiState | null;
  csiData: CsiPresenceData | null;
  csiHistory?: CsiHistoryEntry[];
  isCsiConnected: boolean;
}

export const PolarModal: React.FC<PolarModalProps> = ({
  isOpen,
  onClose,
  detections,
  apiState,
  csiData,
  csiHistory = [],
  isCsiConnected,
}) => {
  if (!isOpen) return null;

  const isPresence = csiData ? (csiData.class_id === 1 || csiData.label === 'Presence') : false;
  const presenceConf = csiData ? Math.round(csiData.confidence * 100) : 0;
  const noPresenceConf = csiData ? Math.round((csiData.probabilities['No Presence'] || 0) * 100) : 0;
  const timeFormatted = csiData ? formatCsiTime(csiData.timestamp) : '--:--:--';

  return (
    <div className="polar-modal-overlay" onClick={onClose}>
      <div className="polar-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="pm-header">
          <div className="pm-title-group">
            <h2 className="pm-title">ACOUSTIC & CSI HUMAN PRESENCE RADAR</h2>
            <p className="pm-subtitle mono">Full-spectrum survivor detection & CSI RF sensing</p>
          </div>

          <button className="pm-close-btn" onClick={onClose} title="Close Modal">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="pm-body-grid">
          {/* Left Column: Enlarged Polar Radar Plot */}
          <div className="pm-plot-col">
            <div className="pm-plot-wrapper">
              <PolarPlot
                detections={detections}
                currentAngle={apiState?.angle ?? null}
                currentConfidence={apiState?.confidence ?? 0}
              />
            </div>
          </div>

          {/* Right Column: CSI Presence & Telemetry Panel */}
          <div className="pm-data-col">

            {/* 1. CSI Human Presence Box */}
            <div className="pm-card csi-presence-box">
              <div className="csi-card-header">
                <span className="pm-card-label mono">CSI HUMAN PRESENCE (RF SENSING)</span>
                <span className={`csi-link-badge mono ${isCsiConnected ? 'live' : 'sim'}`}>
                  {isCsiConnected ? 'LIVE RE-SENSING' : 'CSI ACTIVE'}
                </span>
              </div>

              {csiData ? (
                <div className="csi-content">
                  <div className="csi-hero-row">
                    <div className={`csi-status-badge mono ${isPresence ? 'presence-yes' : 'presence-no'}`}>
                      <span className="csi-dot"></span>
                      <span>{isPresence ? 'HUMAN PRESENCE DETECTED' : 'NO PRESENCE'}</span>
                    </div>
                    <span className="csi-class-id mono">class_id: {csiData.class_id}</span>
                  </div>

                  {/* Clean Formatted Timestamp */}
                  <div className="csi-timestamp-row mono">
                    <span className="ts-label">LAST UPDATE:</span>
                    <span className="ts-val">{timeFormatted}</span>
                  </div>

                  <div className="csi-prob-meter-wrap">
                    <div className="csi-prob-header mono">
                      <span>Presence Probability</span>
                      <strong className={isPresence ? 'text-green' : ''}>{presenceConf}%</strong>
                    </div>
                    <div className="csi-bar-track">
                      <div
                        className={`csi-bar-fill ${isPresence ? 'fill-green' : 'fill-blue'}`}
                        style={{ width: `${presenceConf}%` }}
                      />
                    </div>
                  </div>

                  <div className="csi-metrics-grid mono">
                    <div className="csi-m-col">
                      <span className="csi-m-title">Presence</span>
                      <strong>{(csiData.probabilities.Presence * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="csi-m-col">
                      <span className="csi-m-title">No Presence</span>
                      <strong>{noPresenceConf.toFixed(1)}%</strong>
                    </div>
                    <div className="csi-m-col">
                      <span className="csi-m-title">Entropy</span>
                      <strong>{csiData.entropy.toFixed(4)}</strong>
                    </div>
                    <div className="csi-m-col">
                      <span className="csi-m-title">Reliable</span>
                      <strong className={csiData.reliable ? 'text-green' : 'text-red'}>
                        {csiData.reliable ? 'YES' : 'NO'}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="csi-loading mono">Polling CSI presence sensor...</div>
              )}
            </div>

            {/* 2. Time-Sequence History Log */}
            <div className="pm-card csi-seq-card">
              <span className="pm-card-label mono">CSI PRESENCE TIME SEQUENCE HISTORY</span>
              <div className="csi-seq-list mono">
                {csiHistory.length > 0 ? (
                  csiHistory.slice(0, 6).map((h) => {
                    const hIsPres = h.class_id === 1 || h.label === 'Presence';
                    return (
                      <div key={h.id} className="csi-seq-item">
                        <span className="csi-seq-time">{h.timeFormatted}</span>
                        <span className={`csi-seq-pill ${hIsPres ? 'yes' : 'no'}`}>
                          {hIsPres ? 'PRESENCE (1)' : 'NO PRESENCE (0)'}
                        </span>
                        <span className="csi-seq-conf">{Math.round(h.confidence * 100)}%</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="csi-seq-empty">Tracking time sequence...</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
