import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { NodeInfo } from '../../types/packets';
import './NodeMarker.css';

interface NodeMarkerProps {
  node: NodeInfo;
  isSelected: boolean;
  onSelect: (nodeId: string) => void;
}

export const NodeMarker: React.FC<NodeMarkerProps> = ({ node, isSelected, onSelect }) => {
  const isAlive = node.state === 'alive';
  const isQuiet = node.state === 'quiet';
  const stateClass = isAlive ? 'node-alive' : isQuiet ? 'node-quiet' : 'node-dead';

  const voicePercent = Math.round(node.lastVoiceConfidence * 100);

  const customIcon = L.divIcon({
    className: 'custom-node-icon-wrapper',
    html: `
      <div class="node-hud-wrapper ${stateClass} ${isSelected ? 'is-selected' : ''}">
        <div class="node-rings-container">
          <div class="node-pulse-ring"></div>
          <div class="node-middle-ring"></div>
          <div class="node-core-dot"></div>
        </div>
        <div class="node-hud-pill">
          <span class="node-hud-id mono">${node.nodeId}</span>
          <span class="node-hud-voice mono">${voicePercent}% voice</span>
        </div>
      </div>
    `,
    iconSize: [80, 60],
    iconAnchor: [40, 16],
    popupAnchor: [0, -24],
  });

  return (
    <Marker
      position={[node.position.lat, node.position.lng]}
      icon={customIcon}
      eventHandlers={{
        click: () => onSelect(node.nodeId)
      }}
    >
      <Popup className="tactical-popup">
        <div className="node-popup-card">
          <div className="popup-header">
            <span className="popup-title mono">{node.nodeId}</span>
            <span className={`popup-badge mono ${stateClass}`}>{node.state.toUpperCase()}</span>
          </div>
          <div className="popup-grid mono">
            <div className="popup-row">
              <span>BATTERY</span>
              <strong>{node.battery.toFixed(0)}%</strong>
            </div>
            <div className="popup-row">
              <span>RADIO / RSSI</span>
              <strong>{node.rssi} dBm</strong>
            </div>
            <div className="popup-row">
              <span>GPS QUALITY</span>
              <strong>{node.gpsQuality.toUpperCase()}</strong>
            </div>
            <div className="popup-row">
              <span>BEARING</span>
              <strong>{node.lastBearing !== null ? `${Math.round(node.lastBearing)}°` : '--'}</strong>
            </div>
            <div className="popup-row">
              <span>VOICE CONF</span>
              <strong>{voicePercent}%</strong>
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  );
};
