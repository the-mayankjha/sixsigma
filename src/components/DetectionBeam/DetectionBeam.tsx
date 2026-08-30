import React from 'react';
import { Polyline } from 'react-leaflet';
import { ActiveDetection } from '../../types/packets';
import { bearingToPoint } from '../../geometry';

interface DetectionBeamProps {
  detection: ActiveDetection;
}

export const DetectionBeam: React.FC<DetectionBeamProps> = ({ detection }) => {
  const start: [number, number] = [detection.position.lat, detection.position.lng];
  const endPoint = bearingToPoint(detection.position, detection.bearing, 260);
  const end: [number, number] = [endPoint.lat, endPoint.lng];

  const maxAge = 5; // 5s expiry window
  const ageFactor = Math.max(0.1, 1 - detection.age / maxAge);
  const opacity = (0.45 + detection.confidence * 0.45) * ageFactor;

  return (
    <Polyline
      positions={[start, end]}
      pathOptions={{
        color: '#f97316',
        weight: 1.8,
        opacity: opacity,
        dashArray: '5 5',
        lineCap: 'round',
      }}
    />
  );
};
