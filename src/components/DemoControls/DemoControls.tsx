import React, { useState, useEffect } from 'react';
import type { SimulationControls } from '../../types/packets';
import './DemoControls.css';

interface DemoControlsProps {
  controls: SimulationControls;
}

export const DemoControls: React.FC<DemoControlsProps> = ({ controls }) => {
  const [noise, setNoise] = useState<number>(Math.round(controls.getNoiseLevel() * 100));
  const [isLocating, setIsLocating] = useState(false);

  const handleNoiseChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setNoise(val);
    controls.setNoiseLevel(val / 100);
  };

  const handleRandomMove = () => {
    const current = controls.getSurvivorPosition();
    const newPos = {
      lat: current.lat + (Math.random() - 0.5) * 0.0006,
      lng: current.lng + (Math.random() - 0.5) * 0.0006,
    };
    controls.setSurvivorPosition(newPos);
  };

  const handleUseRealLocation = () => {
    if (!navigator.geolocation) return;

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        controls.setBaseLocation(latitude, longitude);
      },
      (err) => {
        setIsLocating(false);
        console.warn('GPS Error:', err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="demo-controls-section">
      <div className="dc-header">
        <span className="dc-title mono">DEMO CONTROLS</span>
      </div>

      <div className="dc-controls-row">
        {/* Real Location GPS Button */}
        <button 
          className={`dc-real-gps-btn ${isLocating ? 'locating' : ''}`}
          onClick={handleUseRealLocation}
          title="Center base station array at your actual GPS device location"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span>{isLocating ? 'Locating...' : 'Real GPS'}</span>
        </button>

        {/* Move Survivor Button */}
        <button 
          className="dc-move-survivor-btn" 
          onClick={handleRandomMove}
          title="Relocate survivor to test real-time bearing recalculation"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="2" x2="12" y2="6"></line>
            <line x1="12" y1="18" x2="12" y2="22"></line>
            <line x1="2" y1="12" x2="6" y2="12"></line>
            <line x1="18" y1="12" x2="22" y2="12"></line>
          </svg>
          <span>Move Survivor</span>
        </button>

        {/* Noise Level Slider */}
        <div className="dc-noise-slider-block">
          <span className="dc-noise-text">Noise Level</span>
          <div className="dc-noise-track">
            <input 
              type="range"
              min="0"
              max="100"
              value={noise}
              onChange={handleNoiseChange}
              className="dc-slider"
              style={{
                background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${noise}%, #1e2638 ${noise}%, #1e2638 100%)`
              }}
            />
          </div>
          <span className="dc-noise-num mono">{noise}%</span>
        </div>
      </div>
    </div>
  );
};
