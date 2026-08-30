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
      <div class="tactical-survivor-hud">
        <div class="survivor-beacon-wave wave-1"></div>
        <div class="survivor-beacon-wave wave-2"></div>
        <div class="survivor-target-center">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </div>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });

  return (
    <>
      <Circle
        center={center}
        radius={estimate.uncertaintyRadius}
        pathOptions={{
          color: '#ef4444',
          weight: 1.5,
          opacity: 0.55,
          dashArray: '5 5',
          fillColor: '#ef4444',
          fillOpacity: 0.08
        }}
      />
      <Marker position={center} icon={survivorIcon} />
    </>
  );
};
