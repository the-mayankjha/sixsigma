import React, { useState, useEffect } from 'react';
import './Header.css';
import { NodeInfo } from '../../types/packets';

interface HeaderProps {
  nodes: Record<string, NodeInfo>;
  lastPacketTime: number | null;
  playbackMode: 'live' | 'replay';
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  nodes,
  lastPacketTime,
  playbackMode,
  theme,
  onToggleTheme
}) => {
  const [timeSinceLastPacket, setTimeSinceLastPacket] = useState<number | null>(null);

  useEffect(() => {
    if (lastPacketTime === null) {
      setTimeSinceLastPacket(null);
      return;
    }

    const updateTimer = () => {
      setTimeSinceLastPacket((Date.now() - lastPacketTime) / 1000);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 500);
    return () => clearInterval(interval);
  }, [lastPacketTime]);

  const nodeValues = Object.values(nodes);
  const totalNodes = nodeValues.length;
  const onlineNodes = nodeValues.filter(n => n.state === 'alive' || n.state === 'quiet').length;

  const isSystemNominal = totalNodes > 0 && onlineNodes >= totalNodes;

  return (
    <header className="header-container">
      <div className="header-left">
        <div className="header-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="2" width="20" height="20" rx="3" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="5" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="1.5" fill="#ef4444" />
            <line x1="12" y1="3" x2="12" y2="7" stroke="#ef4444" strokeWidth="1.5" />
            <line x1="12" y1="17" x2="12" y2="21" stroke="#ef4444" strokeWidth="1.5" />
            <line x1="3" y1="12" x2="7" y2="12" stroke="#ef4444" strokeWidth="1.5" />
            <line x1="17" y1="12" x2="21" y2="12" stroke="#ef4444" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="header-titles">
          <h1 className="app-title">SURVIVOR DETECTION</h1>
          <span className="app-subtitle mono">BASE STATION / ACOUSTIC LOCALIZATION</span>
        </div>
      </div>

      <div className="header-right">
        <div className="header-status-pill mono">
          <span className={`status-dot-pulse ${isSystemNominal ? 'dot-green' : 'dot-amber'}`} />
          <span className="status-label">
            {isSystemNominal ? 'SYSTEM NOMINAL' : `${onlineNodes}/${totalNodes} NODES ONLINE`}
          </span>
        </div>

        <div className={`mode-badge mono ${playbackMode === 'live' ? 'badge-live' : 'badge-replay'}`}>
          {playbackMode === 'live' ? 'LIVE' : 'REPLAY'}
        </div>

        <button 
          className="theme-toggle-btn" 
          onClick={onToggleTheme} 
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
};
