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

export const MapView: React.FC<MapViewProps> = ({
  nodes,
  activeDetections,
  survivorEstimate,
  selectedNodeId,
  onSelectNode,
  theme
}) => {
  const contributingCount = survivorEstimate ? survivorEstimate.nodeCount : 0;
  const uncertainty = survivorEstimate ? survivorEstimate.uncertaintyRadius : 0;

  return (
    <div className="map-view-container">
      {/* Top Left Localization Status Card */}
      <div className="map-overlay-status">
        <span className="status-badge-title mono">LOCALIZATION STATUS</span>
        <h2 className="status-badge-headline">PROBABLE SURVIVOR</h2>
        <div className="status-badge-meta mono">
          {survivorEstimate ? (
            <>
              <span>{contributingCount} nodes contributing </span>
              <strong className="status-error-val">±{uncertainty} m</strong>
            </>
          ) : (
            <span className="text-muted">Insufficient signal for fix</span>
          )}
        </div>
      </div>

      {/* Bottom Left Legend Card */}
      <div className="map-overlay-legend mono">
        <div className="legend-row">
          <span className="legend-sym line-survivor"></span>
          <span>PROBABLE SURVIVOR</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym line-bearing"></span>
          <span>ACTIVE BEARING</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-alive"></span>
          <span>ALIVE</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-quiet"></span>
          <span>QUIET</span>
        </div>
        <div className="legend-row">
          <span className="legend-sym dot-dead"></span>
          <span>OFFLINE</span>
        </div>
      </div>

      <MapContainer
        center={[37.7736, -122.4214]}
        zoom={17}
        className="map-container"
        zoomControl={true}
      >
        <TileLayer
          key={theme}
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          subdomains="abc"
          maxZoom={19}
        />
        <BoundsFitter nodes={nodes} />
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
