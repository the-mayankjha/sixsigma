import React from 'react';
import './Header.css';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onToggleSidebar?: () => void;
  isConnected: boolean;
  currentTab: 'live' | 'nodes' | 'analytics';
  isApiEnabled?: boolean;
  onToggleApi?: () => void;
  isCsiEnabled?: boolean;
  onToggleCsi?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  onToggleSidebar,
  isConnected,
  currentTab,
  isApiEnabled = true,
  onToggleApi,
  isCsiEnabled = true,
  onToggleCsi,
}) => {
  const titles = {
    live: {
      title: 'LIVE OVERVIEW',
      subtitle: 'Real-time survivor detection and localization',
    },
    nodes: {
      title: 'FIELD NODE MANAGEMENT',
      subtitle: 'Network topology & acoustic sensor node diagnostics',
    },
    analytics: {
      title: 'ACOUSTIC ANALYTICS & LOGS',
      subtitle: 'Historical signal classification and sensor metrics',
    },
  };

  const { title, subtitle } = titles[currentTab] || titles.live;

  return (
    <header className="main-header">
      <div className="header-left">
        {onToggleSidebar && (
          <button
            className="header-hamburger-btn"
            onClick={onToggleSidebar}
            title="Toggle sidebar menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
        )}

        <div className="header-title-group">
          <h1 className="header-page-title">{title}</h1>
          <p className="header-page-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="header-actions">
        {/* Dynamic System / Server Status Badge */}
        <div className={`header-status-badge mono ${isConnected ? 'nominal' : 'down'}`}>
          <span className={`badge-pulse-dot ${isConnected ? 'dot-green' : 'dot-red'}`}></span>
          <span>{isConnected ? 'SYSTEM NOMINAL' : 'SERVER DOWN'}</span>
        </div>

        {/* Dynamic Live / Offline Pill */}
        <div className={`header-live-pill mono ${isConnected ? 'pill-live' : 'pill-offline'}`}>
          {isConnected ? 'LIVE' : 'OFFLINE'}
        </div>

        <button
          className="header-icon-btn"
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
