import React, { useState } from 'react';
import { NodeInfo, NodeState } from '../../types/packets';
import { Energy360 } from '../Energy360/Energy360';
import { ConfidenceBar } from '../ConfidenceBar/ConfidenceBar';
import { SignalGraph } from '../SignalGraph/SignalGraph';
import './NodePanel.css';

interface NodePanelProps {
  node: NodeInfo | null;
  onClose: () => void;
  nodeStates?: Record<string, NodeState>;
  onToggleNode?: (nodeId: string) => void;
}

export const NodePanel: React.FC<NodePanelProps> = ({ 
  node, 
  onClose,
  nodeStates,
  onToggleNode
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'signal' | 'telemetry'>('overview');
  const [showSimDropdown, setShowSimDropdown] = useState(false);

  if (!node) return null;

  const isAlive = node.state === 'alive';
  const isQuiet = node.state === 'quiet';
  const stateClass = isAlive ? 'node-alive' : isQuiet ? 'node-quiet' : 'node-dead';

  const formatUptime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <aside className="node-detail-panel">
      {/* Panel Header */}
      <div className="np-header">
        <div className="np-title-row">
          <h2 className="np-name mono">{node.nodeId}</h2>
          <span className={`np-status-badge mono ${stateClass}`}>
            {node.state.toUpperCase()}
          </span>
        </div>
        <button className="np-close-btn" onClick={onClose} title="Close Panel">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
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
        {/* Section 1: Voice Detection Confidence */}
        <div className="np-card">
          <ConfidenceBar value={node.lastVoiceConfidence} threshold={0.65} />
        </div>

        {/* Section 2: Bearing & Radar Compass */}
        <div className="np-card np-bearing-card">
          <div className="np-bearing-left">
            <span className="np-card-label mono">BEARING</span>
            <div className="np-bearing-value mono">
              {node.lastBearing !== null ? `${Math.round(node.lastBearing)}°` : '--'}
            </div>
          </div>
          <div className="np-bearing-radar">
            <Energy360 energy360={node.energy360} bearing={node.lastBearing} />
          </div>
        </div>

        {/* Section 3: Signal History 60s */}
        <div className="np-card">
          <span className="np-card-label mono">SIGNAL HISTORY (60S)</span>
          <SignalGraph history={node.signalHistory} />
        </div>

        {/* Section 4: Signal Metrics */}
        <div className="np-card">
          <span className="np-card-label mono">SIGNAL METRICS</span>
          <div className="np-metrics-grid mono">
            <div className="np-metric-col">
              <span className="metric-title">SNR</span>
              <strong className="metric-val">{node.lastSnr.toFixed(1)} dB</strong>
            </div>
            <div className="np-metric-col">
              <span className="metric-title">Detection Prob.</span>
              <strong className="metric-val">{Math.round(node.lastDetectionProbability * 100)}%</strong>
            </div>
            <div className="np-metric-col">
              <span className="metric-title">RSSI</span>
              <strong className="metric-val">{node.rssi} dBm</strong>
            </div>
          </div>
        </div>

        {/* Section 5: Telemetry */}
        <div className="np-card">
          <span className="np-card-label mono">TELEMETRY</span>
          <div className="np-metrics-grid mono">
            <div className="np-metric-col">
              <span className="metric-title">Battery</span>
              <div className="metric-val icon-val">
                <span className="battery-icon">🔋</span>
                <strong>{node.battery.toFixed(1)}%</strong>
              </div>
            </div>
            <div className="np-metric-col">
              <span className="metric-title">GPS Quality</span>
              <div className="metric-val icon-val">
                <span className="gps-indicator">📶</span>
                <strong className={`gps-${node.gpsQuality}`}>
                  {node.gpsQuality === 'good' ? 'Good' : node.gpsQuality === 'fair' ? 'Fair' : 'Poor'}
                </strong>
              </div>
            </div>
            <div className="np-metric-col">
              <span className="metric-title">Uptime</span>
              <div className="metric-val icon-val">
                <span className="uptime-icon">⏱</span>
                <strong>{formatUptime(node.uptime)}</strong>
              </div>
            </div>
          </div>
        </div>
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
  );
};
