import React from 'react';
import { Circle, Marker } from 'react-leaflet';
import L from 'leaflet';
import { SurvivorEstimate } from '../../types/packets';
import './SurvivorMarker.css';

interface SurvivorMarkerProps {
  estimate: SurvivorEstimate;
}

export const SurvivorMarker: React.FC<SurvivorMarkerProps> = ({ estimate }) => {
  const center: [number, number] = [estimate.position.lat, estimate.position.lng];

  const survivorIcon = L.divIcon({
    className: 'custom-survivor-icon-wrapper',
    html: `
      <div class="tactical-survivor-marker">
        <div class="survivor-beacon-pulse"></div>
        <div class="survivor-core-circle">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

  return (
    <>
      <Circle
        center={center}
        radius={estimate.uncertaintyRadius}
        pathOptions={{
          color: '#ef4444',
          weight: 1.5,
          opacity: 0.45,
          dashArray: '4 4',
          fillColor: '#ef4444',
          fillOpacity: 0.12
        }}
      />
      <Marker position={center} icon={survivorIcon} />
    </>
  );
};
