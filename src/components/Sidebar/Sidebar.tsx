import React from 'react';
import './Sidebar.css';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isConnected: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  activeTab,
  onSelectTab,
  isConnected,
}) => {
  return (
    <>
      {/* Sidebar overlay backdrop */}
      {isOpen && <div className="sidebar-overlay" onClick={onToggle} />}

      {/* Sidebar panel */}
      <aside className={`app-sidebar ${isOpen ? 'open' : 'closed'}`}>
        {/* Brand Header */}
        <div className="sidebar-brand">
          <div className="brand-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6"/>
              <circle cx="12" cy="12" r="6" stroke="#ef4444" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="2" fill="#ef4444"/>
              <line x1="12" y1="2" x2="12" y2="6" stroke="#ef4444" strokeWidth="1.5"/>
              <line x1="12" y1="18" x2="12" y2="22" stroke="#ef4444" strokeWidth="1.5"/>
              <line x1="2" y1="12" x2="6" y2="12" stroke="#ef4444" strokeWidth="1.5"/>
              <line x1="18" y1="12" x2="22" y2="12" stroke="#ef4444" strokeWidth="1.5"/>
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-title">SURVIVOR</span>
            <span className="brand-subtitle mono">DETECTION SYSTEM</span>
          </div>

          <button className="sidebar-close-btn" onClick={onToggle} title="Close Sidebar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activeTab === 'live' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('live');
              onToggle();
            }}
          >
            <svg className="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            <span className="nav-label">Live Overview</span>
            <svg className="nav-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>

          <button
            className={`nav-item ${activeTab === 'nodes' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('nodes');
              onToggle();
            }}
          >
            <svg className="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"></circle>
              <circle cx="6" cy="12" r="3"></circle>
              <circle cx="18" cy="19" r="3"></circle>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
            </svg>
            <span className="nav-label">Nodes</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => {
              onSelectTab('analytics');
              onToggle();
            }}
          >
            <svg className="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            <span className="nav-label">Analytics</span>
          </button>
        </nav>

        {/* Dynamic System Status Card */}
        <div className="sidebar-footer">
          <div className="sidebar-status-card">
            <div className="status-header">
              <span className={`status-dot ${isConnected ? 'dot-alive' : 'dot-down'}`}></span>
              <span className={`status-title mono ${isConnected ? 'title-alive' : 'title-down'}`}>
                {isConnected ? 'SYSTEM NOMINAL' : 'SERVER DOWN'}
              </span>
            </div>
            <p className="status-sub">
              {isConnected ? 'All systems operational' : 'Hardware API offline'}
            </p>
            <p className="status-sub-dim">
              {isConnected ? 'Monitoring active' : 'Check backend http://10.63.37.78:8000'}
            </p>
            <div className="status-wave-container">
              <svg viewBox="0 0 160 28" fill="none" className="status-wave-svg">
                <path
                  d="M 0 14 Q 20 2, 40 14 T 80 14 T 120 14 T 160 14"
                  stroke={isConnected ? '#10b981' : '#ef4444'}
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="sidebar-help-card">
            <h4 className="help-title">Need Help?</h4>
            <p className="help-sub">System documentation and support</p>
            <button className="help-btn" onClick={() => window.open('#', '_blank')}>
              <span>View Docs</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                <polyline points="15 3 21 3 21 9"></polyline>
                <line x1="10" y1="14" x2="21" y2="3"></line>
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
