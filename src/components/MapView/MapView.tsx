import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { NodeInfo, ActiveDetection, SurvivorEstimate } from '../../types/packets';
import { NodeMarker } from '../NodeMarker/NodeMarker';
import { DetectionBeam } from '../DetectionBeam/DetectionBeam';
import { SurvivorMarker } from '../SurvivorMarker/SurvivorMarker';
import './MapView.css';

interface MapViewProps {
  nodes: Record<string, NodeInfo>;
  activeDetections: ActiveDetection[];
  survivorEstimate: SurvivorEstimate | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  theme: 'dark' | 'light';
}

const BoundsFitter: React.FC<{ nodes: Record<string, NodeInfo> }> = ({ nodes }) => {
  const map = useMap();
  const lastCenter = useRef<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    const nodeValues = Object.values(nodes);
    if (nodeValues.length > 0) {
      const avgLat = nodeValues.reduce((sum, n) => sum + n.position.lat, 0) / nodeValues.length;
      const avgLng = nodeValues.reduce((sum, n) => sum + n.position.lng, 0) / nodeValues.length;

      const hasMoved = !lastCenter.current ||
        Math.abs(lastCenter.current.lat - avgLat) > 0.001 ||
        Math.abs(lastCenter.current.lng - avgLng) > 0.001;

      if (hasMoved) {
        const bounds = nodeValues.map(n => [n.position.lat, n.position.lng] as [number, number]);
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 18, animate: true });
        lastCenter.current = { lat: avgLat, lng: avgLng };
      }
    }
  }, [map, nodes]);

  return null;
};

/** Fixes grey bounds issue when map mounts or container changes size */
const MapResizer: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    const timer2 = setTimeout(() => {
      map.invalidateSize();
    }, 500);

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      clearTimeout(timer2);
      window.removeEventListener('resize', handleResize);
    };
  }, [map]);

  return null;
};

// Custom map tools controller (Zoom in, Zoom out, Recenter)
const MapControls: React.FC<{ nodes: Record<string, NodeInfo> }> = ({ nodes }) => {
  const map = useMap();

  const handleZoomIn = () => map.zoomIn();
  const handleZoomOut = () => map.zoomOut();
  const handleRecenter = () => {
    const nodeValues = Object.values(nodes);
    if (nodeValues.length > 0) {
      const bounds = nodeValues.map(n => [n.position.lat, n.position.lng] as [number, number]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 18, animate: true });
    }
  };

  return (
    <div className="map-custom-controls">
      <button className="map-ctrl-btn" onClick={handleZoomIn} title="Zoom in">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
      </button>
      <button className="map-ctrl-btn" onClick={handleZoomOut} title="Zoom out">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
      </button>
      <button className="map-ctrl-btn" onClick={handleRecenter} title="Fit all nodes">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="7"></circle>
          <circle cx="12" cy="12" r="2" fill="currentColor"></circle>
          <line x1="12" y1="2" x2="12" y2="5"></line>
          <line x1="12" y1="19" x2="12" y2="22"></line>
          <line x1="2" y1="12" x2="5" y2="12"></line>
          <line x1="19" y1="12" x2="22" y2="12"></line>
        </svg>
      </button>
    </div>
  );
};

export const MapView: React.FC<MapViewProps> = ({
  nodes,
  activeDetections,
  survivorEstimate,
  selectedNodeId,
  onSelectNode,
  theme
}) => {
  const contributingCount = survivorEstimate ? survivorEstimate.nodeCount : 0;
  const uncertainty = survivorEstimate ? survivorEstimate.uncertaintyRadius : 28;

  return (
    <div className="map-view-card">
      {/* Top Left Localization Status Card */}
      <div className="map-overlay-status">
        <span className="status-badge-title mono">LOCALIZATION STATUS</span>
        <h2 className="status-badge-headline">PROBABLE SURVIVOR</h2>
        <div className="status-badge-meta mono">
          <span>{contributingCount} nodes contributing</span>
          <span className="status-error-val">±{uncertainty} m accuracy</span>
        </div>
      </div>

      {/* Bottom Left Legend Card */}
      <div className="map-overlay-legend">
        <div className="legend-row">
          <span className="legend-sym line-survivor"></span>
          <span>Probable Survivor</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym line-bearing"></span>
          <span>Active Bearing</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-alive"></span>
          <span>Alive</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-quiet"></span>
          <span>Quiet</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-dead"></span>
          <span>Offline</span>
        </div>
      </div>

      <MapContainer
        center={[37.7736, -122.4214]}
        zoom={17}
        className="map-container"
        zoomControl={false}
      >
        <TileLayer
          key={theme}
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
          subdomains="abc"
          maxZoom={19}
        />
        <MapResizer />
        <BoundsFitter nodes={nodes} />
        <MapControls nodes={nodes} />
        {Object.values(nodes).map(node => (
          <NodeMarker
            key={node.nodeId}
            node={node}
            isSelected={selectedNodeId === node.nodeId}
            onSelect={onSelectNode}
          />
        ))}
        {activeDetections.map(detection => (
          <DetectionBeam
            key={`${detection.nodeId}-${detection.timestamp}`}
            detection={detection}
          />
        ))}
        {survivorEstimate && (
          <SurvivorMarker estimate={survivorEstimate} />
        )}
      </MapContainer>
    </div>
  );
};
