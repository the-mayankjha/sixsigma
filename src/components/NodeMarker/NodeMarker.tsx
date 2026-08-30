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
  const isDead = node.state === 'dead';

  const stateClass = isAlive ? 'node-alive' : isQuiet ? 'node-quiet' : 'node-dead';

  const customIcon = L.divIcon({
    className: 'custom-node-icon-wrapper',
    html: `
      <div class="tactical-node-marker ${stateClass} ${isSelected ? 'is-selected' : ''}">
        <div class="node-marker-outer-ring"></div>
        <div class="node-marker-core"></div>
        <div class="node-marker-label mono">${node.nodeId}</div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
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
              <strong>{Math.round(node.lastVoiceConfidence * 100)}%</strong>
            </div>
          </div>
        </div>
      </Popup>
    </Marker>
  );
};
