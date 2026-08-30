import React, { useState, useEffect, useRef } from 'react';
import type { SimulationControls, LatLng, NodeState } from '../../types/packets';
import './DemoControls.css';

interface DemoControlsProps {
  controls: SimulationControls;
}

export const DemoControls: React.FC<DemoControlsProps> = ({ controls }) => {
  const [noise, setNoise] = useState<number>(Math.round(controls.getNoiseLevel() * 100));
  const [nodeStates, setNodeStates] = useState<Record<string, NodeState>>(controls.getNodeStates());
  const [showNodeMenu, setShowNodeMenu] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [survivorPos, setSurvivorPos] = useState<LatLng>(controls.getSurvivorPosition());
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setNodeStates(controls.getNodeStates());
      setSurvivorPos(controls.getSurvivorPosition());
    }, 1000);
    return () => clearInterval(interval);
  }, [controls]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowNodeMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
    setSurvivorPos(newPos);
  };

  const handleUseRealLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported by browser');
      setTimeout(() => setGpsStatus(null), 3000);
      return;
    }

    setIsLocating(true);
    setGpsStatus('Acquiring real GPS...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        controls.setBaseLocation(latitude, longitude);
        setSurvivorPos(controls.getSurvivorPosition());
        setGpsStatus(`GPS LOCKED: ${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`);
        setTimeout(() => setGpsStatus(null), 4000);
      },
      (err) => {
        setIsLocating(false);
        setGpsStatus(`GPS error: ${err.message}`);
        setTimeout(() => setGpsStatus(null), 4000);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleApplyExactMove = (e: React.FormEvent) => {
    e.preventDefault();
    controls.setSurvivorPosition(survivorPos);
    setShowMoveModal(false);
  };

  const toggleNode = (nodeId: string) => {
    const current = nodeStates[nodeId] || 'alive';
    if (current === 'dead') {
      controls.reviveNode(nodeId);
    } else {
      controls.killNode(nodeId);
    }
    setNodeStates(controls.getNodeStates());
  };

  const nodesList = ['NODE-A1', 'NODE-B2', 'NODE-C3', 'NODE-D4'];
  const aliveNodesCount = Object.values(nodeStates).filter(s => s !== 'dead').length;
  const totalNodesCount = nodesList.length;

  return (
    <div className="demo-controls-card">
      <div className="dc-card-header">
        <span className="dc-header-title mono">DEMO CONTROLS</span>
        <span className="dc-header-meta mono">
          {gpsStatus ? (
            <span className="dc-gps-status">{gpsStatus}</span>
          ) : (
            'SIMULATION PARAMETERS'
          )}
        </span>
      </div>

      <div className="dc-controls-row">
        {/* Real Location GPS Button */}
        <button 
          className={`dc-real-loc-btn mono ${isLocating ? 'is-locating' : ''}`}
          onClick={handleUseRealLocation}
          title="Center base station array at your actual GPS device location"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span>{isLocating ? 'LOCATING...' : 'REAL GPS'}</span>
        </button>

        {/* Move Survivor Button */}
        <div className="dc-btn-group">
          <button 
            className="dc-action-btn mono" 
            onClick={handleRandomMove}
            title="Relocate survivor slightly to demonstrate real-time bearing recalculation"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="2" x2="12" y2="6"></line>
              <line x1="12" y1="18" x2="12" y2="22"></line>
              <line x1="2" y1="12" x2="6" y2="12"></line>
              <line x1="18" y1="12" x2="22" y2="12"></line>
            </svg>
            <span>MOVE SURVIVOR</span>
          </button>
          <button 
            className="dc-coords-toggle mono" 
            onClick={() => setShowMoveModal(!showMoveModal)}
            title="Edit exact coordinates"
          >
            ⚙
          </button>
        </div>

        {/* Noise Slider */}
        <div className="dc-noise-group mono">
          <span className="dc-noise-label">NOISE</span>
          <div className="dc-slider-wrapper">
            <input 
              type="range"
              min="0"
              max="100"
              value={noise}
              onChange={handleNoiseChange}
              className="dc-noise-slider"
              style={{
                background: `linear-gradient(to right, #f59e0b 0%, #f59e0b ${noise}%, #282d38 ${noise}%, #282d38 100%)`
              }}
            />
          </div>
          <span className="dc-noise-value">{noise}%</span>
        </div>

        {/* Node Active Selector Dropdown */}
        <div className="dc-dropdown-wrapper" ref={menuRef}>
          <button 
            className="dc-dropdown-btn mono" 
            onClick={() => setShowNodeMenu(!showNodeMenu)}
          >
            <span>
              {aliveNodesCount === totalNodesCount 
                ? 'ALL NODES ACTIVE' 
                : `${aliveNodesCount}/${totalNodesCount} NODES ACTIVE`}
            </span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          {showNodeMenu && (
            <div className="dc-dropdown-menu mono">
              <div className="dc-menu-header">TOGGLE NODE HEALTH</div>
              {nodesList.map(nodeId => {
                const isAlive = (nodeStates[nodeId] || 'alive') !== 'dead';
                return (
                  <div 
                    key={nodeId} 
                    className="dc-menu-item"
                    onClick={() => toggleNode(nodeId)}
                  >
                    <span className="dc-menu-node-name">{nodeId}</span>
                    <span className={`dc-menu-status-pill ${isAlive ? 'pill-alive' : 'pill-dead'}`}>
                      {isAlive ? 'ACTIVE' : 'OFFLINE'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Optional Coordinates Modal */}
      {showMoveModal && (
        <div className="dc-modal-overlay">
          <form className="dc-modal-card mono" onSubmit={handleApplyExactMove}>
            <div className="dc-modal-title">SET SURVIVOR COORDINATES</div>
            <div className="dc-modal-inputs">
              <label>
                <span>LATITUDE:</span>
                <input 
                  type="number" 
                  step="0.00001" 
                  value={survivorPos.lat} 
                  onChange={e => setSurvivorPos({...survivorPos, lat: Number(e.target.value)})} 
                />
              </label>
              <label>
                <span>LONGITUDE:</span>
                <input 
                  type="number" 
                  step="0.00001" 
                  value={survivorPos.lng} 
                  onChange={e => setSurvivorPos({...survivorPos, lng: Number(e.target.value)})} 
                />
              </label>
            </div>
            <div className="dc-modal-actions">
              <button type="button" onClick={() => setShowMoveModal(false)}>CANCEL</button>
              <button type="submit" className="dc-modal-apply">APPLY POSITION</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
