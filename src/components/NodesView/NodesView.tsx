import React from 'react';
import type { NodeInfo, ApiState } from '../../types';
import type { CsiPresenceData } from '../../hooks/useCsiData';
import { formatCsiTime } from '../../hooks/useCsiData';
import './NodesView.css';

interface NodesViewProps {
  nodes: Record<string, NodeInfo>;
  onSelectNode: (nodeId: string) => void;
  onToggleNode: (nodeId: string) => void;
  apiState: ApiState | null;
  isConnected: boolean;
  csiData?: CsiPresenceData | null;
  isCsiConnected?: boolean;
}

export const NodesView: React.FC<NodesViewProps> = ({
  nodes,
  onSelectNode,
  onToggleNode,
  apiState,
  isConnected,
  csiData,
  isCsiConnected = false,
}) => {
  const nodeList = Object.values(nodes);
  const activeCount = nodeList.filter(n => n.state === 'alive').length;
  const quietCount = nodeList.filter(n => n.state === 'quiet').length;
  const deadCount = nodeList.filter(n => n.state === 'dead').length;

  const isCsiPresence = csiData ? (csiData.class_id === 1 || csiData.label === 'Presence') : false;
  const csiConfPct = csiData ? Math.round(csiData.confidence * 100) : 0;
  const csiTimeStr = csiData ? formatCsiTime(csiData.timestamp) : '--:--:--';

  return (
    <div className="nodes-view-container">
      {/* Top Filter Bar */}
      <div className="nodes-filter-bar">
        <span className="nodes-filter-label mono">SENSOR TOPOLOGY STATUS</span>
        <div className="nodes-header-stats mono">
          <span className="stat-pill text-green">{activeCount} ACOUSTIC ALIVE</span>
          <span className={`stat-pill ${isCsiConnected ? 'text-green' : 'text-amber'}`}>
            {isCsiConnected ? 'CSI RF ONLINE' : 'CSI RF ACTIVE'}
          </span>
          <span className="stat-pill text-red">{deadCount} OFFLINE</span>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="nodes-summary-grid">
        <div className="summary-card">
          <span className="summary-label mono">TOTAL SENSOR NODES</span>
          <span className="summary-val mono">{nodeList.length + 1}</span>
          <span className="summary-sub mono">4 Acoustic Arrays + 1 CSI RF Node</span>
        </div>

        <div className="summary-card">
          <span className="summary-label mono">HARDWARE LINK STATUS</span>
          <span className={`summary-val mono ${isConnected ? 'text-green' : 'text-red'}`}>
            {isConnected ? 'LIVE CONNECTED' : 'SERVER DOWN'}
          </span>
          <span className="summary-sub mono">
            {isConnected && apiState ? `K210 board · ${apiState.packets} packets` : 'http://10.63.37.78:8000'}
          </span>
        </div>

        <div className="summary-card">
          <span className="summary-label mono">CSI RF SENSING LINK</span>
          <span className={`summary-val mono ${isCsiConnected ? 'text-green' : 'text-amber'}`}>
            {isCsiConnected ? 'LIVE CONNECTED' : 'RF ACTIVE'}
          </span>
          <span className="summary-sub mono">http://10.63.37.201:8000</span>
        </div>

        <div className="summary-card">
          <span className="summary-label mono">CSI PRESENCE DETECTED</span>
          <span className={`summary-val mono ${isCsiPresence ? 'text-green' : 'text-blue'}`}>
            {isCsiPresence ? 'HUMAN (1)' : 'NO PRESENCE (0)'}
          </span>
          <span className="summary-sub mono">{csiConfPct}% probability</span>
        </div>
      </div>

      {/* Node Cards Grid */}
      <div className="nodes-cards-grid">
        {/* Dedicated CSI RF Sensing Node Card */}
        <div className="node-manage-card csi-node-card">
          <div className="nm-card-header">
            <div className="nm-title-wrap">
              <h3 className="nm-node-id mono">NODE-CSI-RF</h3>
              <span className={`nm-badge mono ${isCsiPresence ? 'node-alive' : 'node-quiet'}`}>
                {isCsiPresence ? 'PRESENCE (1)' : 'NO PRESENCE (0)'}
              </span>
            </div>
            <span className="csi-node-tag mono">RF CSI SENSING</span>
          </div>

          <div className="nm-card-body mono">
            <div className="nm-data-row">
              <span className="nm-label">Sensor API Endpoint</span>
              <span className="nm-val" style={{ fontSize: 10.5 }}>http://10.63.37.201:8000</span>
            </div>

            <div className="nm-data-row">
              <span className="nm-label">Class ID</span>
              <span className="nm-val highlight">{csiData?.class_id ?? 1}</span>
            </div>

            <div className="nm-data-row">
              <span className="nm-label">Presence Confidence</span>
              <div className="nm-bar-wrap">
                <div className="nm-bar-bg">
                  <div
                    className="nm-bar-fill"
                    style={{
                      width: `${csiConfPct}%`,
                      background: isCsiPresence ? '#10b981' : '#3b82f6',
                    }}
                  />
                </div>
                <span>{csiConfPct}%</span>
              </div>
            </div>

            <div className="nm-data-row">
              <span className="nm-label">Entropy</span>
              <span className="nm-val">{csiData?.entropy.toFixed(4) ?? '0.1237'}</span>
            </div>

            <div className="nm-data-row">
              <span className="nm-label">Reliable Signal</span>
              <span className={`nm-val ${csiData?.reliable ? 'text-green' : 'text-red'}`}>
                {csiData?.reliable ? 'YES (TRUE)' : 'NO'}
              </span>
            </div>

            <div className="nm-data-row">
              <span className="nm-label">Last Packet Time</span>
              <span className="nm-val">{csiTimeStr}</span>
            </div>
          </div>

          <div className="nm-card-footer">
            <span className="csi-footer-status mono">
              {isCsiConnected ? '● REAL-TIME STREAMING' : '● SIMULATING DUMMY RF SCENE'}
            </span>
          </div>
        </div>

        {/* Deployed Acoustic Sensor Nodes */}
        {nodeList.map((node) => {
          const isAlive = node.state === 'alive';
          const isQuiet = node.state === 'quiet';
          const stateClass = isAlive ? 'node-alive' : isQuiet ? 'node-quiet' : 'node-dead';

          return (
            <div key={node.nodeId} className="node-manage-card">
              <div className="nm-card-header">
                <div className="nm-title-wrap">
                  <h3 className="nm-node-id mono">{node.nodeId}</h3>
                  <span className={`nm-badge mono ${stateClass}`}>
                    {node.state.toUpperCase()}
                  </span>
                </div>
                <button
                  className="nm-inspect-btn mono"
                  onClick={() => onSelectNode(node.nodeId)}
                  title="Inspect node details"
                >
                  Inspect →
                </button>
              </div>

              <div className="nm-card-body mono">
                <div className="nm-data-row">
                  <span className="nm-label">Coordinates</span>
                  <span className="nm-val">{node.position.lat.toFixed(4)}, {node.position.lng.toFixed(4)}</span>
                </div>

                <div className="nm-data-row">
                  <span className="nm-label">Battery Level</span>
                  <div className="nm-bar-wrap">
                    <div className="nm-bar-bg">
                      <div
                        className="nm-bar-fill"
                        style={{
                          width: `${node.battery}%`,
                          background: node.battery > 50 ? '#10b981' : node.battery > 20 ? '#f59e0b' : '#ef4444',
                        }}
                      />
                    </div>
                    <span>{node.battery.toFixed(1)}%</span>
                  </div>
                </div>

                <div className="nm-data-row">
                  <span className="nm-label">Last Bearing</span>
                  <span className="nm-val highlight">
                    {node.lastBearing !== null ? `${Math.round(node.lastBearing)}°` : '—'}
                  </span>
                </div>

                <div className="nm-data-row">
                  <span className="nm-label">Voice Confidence</span>
                  <span className="nm-val">{Math.round(node.lastVoiceConfidence * 100)}%</span>
                </div>

                <div className="nm-data-row">
                  <span className="nm-label">SNR Level</span>
                  <span className="nm-val">{node.lastSnr.toFixed(1)} dB</span>
                </div>
              </div>

              <div className="nm-card-footer">
                <button
                  className={`nm-toggle-btn mono ${node.state === 'dead' ? 'revive' : 'kill'}`}
                  onClick={() => onToggleNode(node.nodeId)}
                >
                  {node.state === 'dead' ? 'Set Active' : 'Set Offline'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
