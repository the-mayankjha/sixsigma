import React, { useState, useMemo } from 'react';
import { NodeInfo, NodeState, ApiDetection, ApiState } from '../../types';
import { CsiPresenceData, CsiHistoryEntry, formatCsiTime } from '../../hooks/useCsiData';
import { Energy360 } from '../Energy360/Energy360';
import { ConfidenceBar } from '../ConfidenceBar/ConfidenceBar';
import { SignalGraph } from '../SignalGraph/SignalGraph';
import { PolarPlot } from '../PolarPlot/PolarPlot';
import { PolarModal } from '../PolarModal/PolarModal';
import './NodePanel.css';

interface NodePanelProps {
  node: NodeInfo | null;
  onClose: () => void;
  nodeStates?: Record<string, NodeState>;
  onToggleNode?: (nodeId: string) => void;
  apiDetections?: ApiDetection[];
  apiState?: ApiState | null;
  isConnected?: boolean;
  csiData?: CsiPresenceData | null;
  csiHistory?: CsiHistoryEntry[];
  isCsiConnected?: boolean;
  isApiEnabled?: boolean;
  onToggleApi?: () => void;
  isCsiEnabled?: boolean;
  onToggleCsi?: () => void;
}

/** Generate realistic 72-bin energy distribution peaked around real API bearing angle */
function generateRealEnergy360(peakBearing: number, confidence: number): number[] {
  const bins = 72; // 5° per bin
  const energy = new Array(bins).fill(0);
  const peakBin = Math.floor((((peakBearing % 360) + 360) % 360) / 5);
  const spread = 4;

  for (let i = 0; i < bins; i++) {
    let dist = Math.abs(i - peakBin);
    if (dist > bins / 2) dist = bins - dist;
    const signal = Math.exp(-(dist * dist) / (2 * spread * spread));
    energy[i] = Math.max(0, Math.min(1, signal * Math.max(0.4, confidence) + 0.05 * Math.random()));
  }
  return energy;
}

export const NodePanel: React.FC<NodePanelProps> = ({
  node,
  onClose,
  onToggleNode,
  apiDetections = [],
  apiState,
  isConnected = false,
  csiData,
  csiHistory = [],
  isCsiConnected = false,
  isApiEnabled = true,
  onToggleApi,
  isCsiEnabled = true,
  onToggleCsi,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'signal' | 'telemetry'>('overview');
  const [showSimDropdown, setShowSimDropdown] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!node) return null;

  const isAlive = node.state === 'alive';
  const isQuiet = node.state === 'quiet';
  const stateClass = isAlive ? 'node-alive' : isQuiet ? 'node-quiet' : 'node-dead';

  // Real API Values Priority
  const displayBearing = isConnected && apiState?.angle != null ? apiState.angle : node.lastBearing;
  const displayConfidence = isConnected && apiState ? apiState.confidence : node.lastVoiceConfidence;
  const displayScore = isConnected && apiState ? apiState.score : node.lastSnr;
  const displayLevel = isConnected && apiState ? apiState.level_db : null;

  // CSI Presence calculation
  const isPresence = csiData ? (csiData.class_id === 1 || csiData.label === 'Presence') : false;
  const csiConfidencePct = csiData ? Math.round(csiData.confidence * 100) : 0;
  const csiTimeFormatted = csiData ? formatCsiTime(csiData.timestamp) : '--:--:--';

  // Real Energy 360 array around current real bearing
  const energy360Data = useMemo(() => {
    if (isConnected && apiState?.angle != null) {
      return generateRealEnergy360(apiState.angle, apiState.confidence);
    }
    return node.energy360;
  }, [isConnected, apiState?.angle, apiState?.confidence, node.energy360]);

  // Real Signal History from API detections
  const realSignalHistory = useMemo(() => {
    if (isConnected && apiDetections.length > 0) {
      const now = Date.now();
      return apiDetections.slice(0, 60).map(d => ({
        time: now - d.age * 1000,
        voice: d.confidence,
        snr: d.level_db,
      }));
    }
    return node.signalHistory;
  }, [isConnected, apiDetections, node.signalHistory]);

  return (
    <>
      <aside className="node-detail-panel">
        {/* Panel Header */}
        <div className="np-header">
          <div className="np-title-row">
            <h2 className="np-name mono">{node.nodeId}</h2>
            <span className={`np-status-badge mono ${stateClass}`}>
              {node.state.toUpperCase()}
            </span>
          </div>

          <div className="np-power-actions">
            {onToggleApi && (
              <button
                className={`np-power-pill ${isApiEnabled ? 'enabled' : 'disabled'}`}
                onClick={() => onToggleApi()}
                title={isApiEnabled ? 'K210 API Stream: ACTIVE (Click to turn OFF)' : 'K210 API Stream: OFF (Click to turn ON)'}
              >
                <span className={`np-power-dot ${isApiEnabled ? 'dot-green' : 'dot-red'}`} />
                <span className="np-power-label mono">K210</span>
              </button>
            )}

            {onToggleCsi && (
              <button
                className={`np-power-pill ${isCsiEnabled ? 'enabled' : 'disabled'}`}
                onClick={() => onToggleCsi()}
                title={isCsiEnabled ? 'CSI RF API Stream: ACTIVE (Click to turn OFF)' : 'CSI RF API Stream: OFF (Click to turn ON)'}
              >
                <span className={`np-power-dot ${isCsiEnabled ? 'dot-green' : 'dot-red'}`} />
                <span className="np-power-label mono">CSI</span>
              </button>
            )}

            <button className="np-close-btn" onClick={onClose} title="Close Panel">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="np-tab-bar">
          <button
            className={`np-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            OVERVIEW
          </button>
          <button
            className={`np-tab-btn ${activeTab === 'signal' ? 'active' : ''}`}
            onClick={() => setActiveTab('signal')}
          >
            SIGNAL
          </button>
          <button
            className={`np-tab-btn ${activeTab === 'telemetry' ? 'active' : ''}`}
            onClick={() => setActiveTab('telemetry')}
          >
            TELEMETRY
          </button>
        </div>

        {/* Content Body */}
        <div className="np-scrollable-body">

          {/* ═══ OVERVIEW TAB ═══ */}
          {activeTab === 'overview' && (
            <>
              {/* CSI Human Presence Summary Card */}
              {csiData && (
                <div className="np-card csi-mini-card">
                  <div className="csi-mini-header mono">
                    <span>CSI RF PRESENCE SENSING</span>
                    <span className={`csi-status-pill mono ${isPresence ? 'yes' : 'no'}`}>
                      {isPresence ? 'HUMAN PRESENCE (1)' : 'NO PRESENCE (0)'}
                    </span>
                  </div>
                  <div className="csi-mini-body">
                    <span className="csi-mini-conf mono">{csiConfidencePct}% confidence</span>
                    <span className="csi-mini-time mono">{csiTimeFormatted}</span>
                  </div>
                </div>
              )}

              {/* Voice Detection Confidence */}
              <div className="np-card">
                <ConfidenceBar value={displayConfidence} threshold={0.65} />
              </div>

              {/* Bearing & Real Radar Compass */}
              <div className="np-card np-bearing-card">
                <div className="np-bearing-left">
                  <span className="np-card-label mono">BEARING</span>
                  <div className="np-bearing-value mono">
                    {displayBearing !== null ? `${Math.round(displayBearing)}°` : '--'}
                  </div>
                </div>
                <div className="np-bearing-radar">
                  <Energy360 energy360={energy360Data} bearing={displayBearing} />
                </div>
              </div>

              {/* Signal History 60s */}
              <div className="np-card">
                <span className="np-card-label mono">SIGNAL HISTORY (60S)</span>
                <SignalGraph history={realSignalHistory} />
              </div>

              {/* Real Signal Metrics */}
              <div className="np-card">
                <span className="np-card-label mono">SIGNAL METRICS</span>
                <div className="np-metrics-grid mono">
                  <div className="np-metric-col">
                    <span className="metric-title">VAD Score</span>
                    <strong className="metric-val">
                      {isConnected && displayScore != null ? displayScore.toFixed(2) : `${node.lastSnr.toFixed(1)} dB`}
                    </strong>
                  </div>
                  <div className="np-metric-col">
                    <span className="metric-title">Detection Prob.</span>
                    <strong className="metric-val">{Math.round(displayConfidence * 100)}%</strong>
                  </div>
                  <div className="np-metric-col">
                    <span className="metric-title">Level</span>
                    <strong className="metric-val">
                      {displayLevel != null ? `${displayLevel.toFixed(1)} dB` : '—'}
                    </strong>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ═══ SIGNAL TAB — Polar Plot & Acoustic Device Details ═══ */}
          {activeTab === 'signal' && (
            <>
              {/* Polar Plot with Maximize Button */}
              <div className="np-card np-polar-card">
                <div className="np-card-header-row">
                  <span className="np-card-label mono">ACOUSTIC DETECTION — POLAR VIEW</span>
                  <button
                    className="np-maximize-btn"
                    onClick={() => setIsModalOpen(true)}
                    title="Pop up enlarged graph at center"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <polyline points="9 21 3 21 3 15"></polyline>
                      <line x1="21" y1="3" x2="14" y2="10"></line>
                      <line x1="3" y1="21" x2="10" y2="14"></line>
                    </svg>
                  </button>
                </div>

                <PolarPlot
                  detections={apiDetections}
                  currentAngle={apiState?.angle ?? null}
                  currentConfidence={apiState?.confidence ?? 0}
                />
              </div>

              {/* CSI Presence Card in Signal Tab */}
              {csiData && (
                <div className="np-card csi-presence-signal-card">
                  <div className="csi-card-header">
                    <span className="np-card-label mono">CSI HUMAN PRESENCE (RF SENSING)</span>
                    <div className="csi-card-header-right">
                      {onToggleCsi && (
                        <button
                          className={`np-card-toggle ${isCsiEnabled ? 'enabled' : 'disabled'}`}
                          onClick={() => onToggleCsi()}
                          title={isCsiEnabled ? 'Click to disable CSI RF API' : 'Click to enable CSI RF API'}
                        >
                          <span className={`toggle-dot ${isCsiEnabled ? 'dot-green' : 'dot-red'}`} />
                          <span>{isCsiEnabled ? 'RF API ACTIVE' : 'RF API OFF'}</span>
                        </button>
                      )}
                      <span className="csi-mini-time mono">{csiTimeFormatted}</span>
                    </div>
                  </div>
                  <div className="csi-signal-hero">
                    <span className={`csi-status-badge mono ${isPresence ? 'presence-yes' : 'presence-no'}`}>
                      <span className="csi-dot"></span>
                      <span>{isPresence ? 'HUMAN PRESENCE (1)' : 'NO PRESENCE (0)'}</span>
                    </span>
                    <span className="csi-conf-pct mono">{csiConfidencePct}% confidence</span>
                  </div>
                </div>
              )}

              {/* Acoustic Survivor Detection Details Table */}
              <div className="np-card acoustic-details-card">
                <div className="adc-header">
                  <div>
                    <h3 className="adc-title">Acoustic Survivor Detection</h3>
                    <span className="adc-subtitle mono">K210 · 4 × INMP441 · 40 mm array</span>
                  </div>
                  {onToggleApi && (
                    <button
                      className={`np-card-toggle ${isApiEnabled ? 'enabled' : 'disabled'}`}
                      onClick={() => onToggleApi()}
                      title={isApiEnabled ? 'Click to disable K210 API' : 'Click to enable K210 API'}
                    >
                      <span className={`toggle-dot ${isApiEnabled ? 'dot-green' : 'dot-red'}`} />
                      <span>{isApiEnabled ? 'K210 ACTIVE' : 'K210 OFF'}</span>
                    </button>
                  )}
                </div>

                <div className="adc-table mono">
                  <div className="adc-row">
                    <span className="adc-label">Link</span>
                    <span className={`adc-val ${isConnected ? 'link-live' : 'link-down'}`}>
                      <span className="adc-dot"></span>
                      {isConnected ? 'live' : 'server down'}
                    </span>
                  </div>

                  <div className="adc-row">
                    <span className="adc-label">Bearing</span>
                    <span className="adc-val">
                      {isConnected && apiState?.angle != null ? `${apiState.angle.toFixed(1)}°` : '—'}
                    </span>
                  </div>

                  <div className="adc-row">
                    <span className="adc-label">Class</span>
                    <span className="adc-val">
                      {isConnected && apiState ? (apiState.speech ? 'human' : 'non_human') : '—'}
                    </span>
                  </div>

                  <div className="adc-row">
                    <span className="adc-label">VAD score</span>
                    <span className="adc-val">
                      {isConnected && apiState?.score != null ? apiState.score.toFixed(2) : '—'}
                    </span>
                  </div>

                  <div className="adc-row">
                    <span className="adc-label">Level</span>
                    <span className="adc-val">
                      {isConnected && apiState?.level_db != null ? `${apiState.level_db.toFixed(1)} dB` : '—'}
                    </span>
                  </div>

                  <div className="adc-row">
                    <span className="adc-label">DOA conf.</span>
                    <span className="adc-val">
                      {isConnected && apiState?.confidence != null ? apiState.confidence.toFixed(2) : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ═══ TELEMETRY TAB ═══ */}
          {activeTab === 'telemetry' && (
            <>
              {/* Real Battery Status */}
              <div className="np-card">
                <span className="np-card-label mono">BATTERY</span>
                <div className="np-telem-hero-row">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="1" y="6" width="18" height="12" rx="2" ry="2"></rect>
                    <line x1="23" y1="13" x2="23" y2="11"></line>
                  </svg>
                  <span className="np-telem-hero-val mono">{node.battery.toFixed(1)}%</span>
                </div>
                <div className="np-telem-bar">
                  <div
                    className="np-telem-bar-fill"
                    style={{
                      width: `${node.battery}%`,
                      background: node.battery > 50 ? '#10b981' : node.battery > 20 ? '#f59e0b' : '#ef4444',
                    }}
                  />
                </div>
              </div>

              {/* Real Hardware Data Metrics */}
              <div className="np-card">
                <span className="np-card-label mono">LINK & PACKET METRICS</span>
                <div className="np-metrics-grid mono">
                  <div className="np-metric-col">
                    <span className="metric-title">Packets</span>
                    <strong className="metric-val">{isConnected && apiState ? apiState.packets : '—'}</strong>
                  </div>
                  <div className="np-metric-col">
                    <span className="metric-title">Audio Frames</span>
                    <strong className="metric-val">{isConnected && apiState ? apiState.audio_frames : '—'}</strong>
                  </div>
                  <div className="np-metric-col">
                    <span className="metric-title">Dropped</span>
                    <strong className={`metric-val ${isConnected && apiState && apiState.dropped > 0 ? 'text-red' : ''}`}>
                      {isConnected && apiState ? apiState.dropped : '0'}
                    </strong>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Simulation Mode Dropdown in Footer */}
        <div className="np-footer">
          <span className="sim-mode-label">Simulation Mode</span>
          <div className="sim-dropdown-rel">
            <button
              className="sim-dropdown-btn mono"
              onClick={() => setShowSimDropdown(!showSimDropdown)}
            >
              <span>All Nodes Active</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            {showSimDropdown && (
              <div className="sim-dropdown-popover mono">
                <div
                  className="sim-popover-item"
                  onClick={() => {
                    if (onToggleNode) onToggleNode(node.nodeId);
                    setShowSimDropdown(false);
                  }}
                >
                  <span>Toggle {node.nodeId}</span>
                  <span className={node.state === 'dead' ? 'text-green' : 'text-red'}>
                    {node.state === 'dead' ? 'Set Active' : 'Set Offline'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Enlarged Centered Polar Radar Modal */}
      <PolarModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        detections={apiDetections}
        apiState={apiState ?? null}
        csiData={csiData ?? null}
        csiHistory={csiHistory}
        isCsiConnected={isCsiConnected}
      />
    </>
  );
};
