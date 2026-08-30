import React, { useState, useEffect } from 'react';
import { DetectionPacket } from '../../types/packets';
import './Timeline.css';

interface TimelineProps {
  playbackMode: 'live' | 'replay';
  onSetMode: (mode: 'live' | 'replay') => void;
  buffer: DetectionPacket[];
  onScrub: (timestamp: number) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  playbackMode,
  onSetMode,
  buffer,
  onScrub,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentScrub, setCurrentScrub] = useState<number>(0);

  const startTime = buffer.length > 0 ? buffer[0].timestamp : Date.now() - 3 * 60 * 1000;
  const endTime = buffer.length > 0 ? buffer[buffer.length - 1].timestamp : Date.now();
  
  useEffect(() => {
    if (playbackMode === 'live') {
      setCurrentScrub(endTime);
      setIsPlaying(false);
    }
  }, [playbackMode, endTime]);

  const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentScrub(val);
    onSetMode('replay');
    onScrub(val);
  };

  const handleLiveClick = () => {
    onSetMode('live');
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      onSetMode('replay');
    }
  };

  const totalRange = Math.max(1, endTime - startTime);
  const progressPercent = Math.min(100, Math.max(0, ((currentScrub - startTime) / totalRange) * 100));

  // Compute offset display (e.g. - 01:24)
  const diffSec = Math.max(0, Math.floor((endTime - currentScrub) / 1000));
  const diffMinutes = Math.floor(diffSec / 60);
  const diffRemainderSec = diffSec % 60;
  const offsetLabel = diffSec === 0 ? 'LIVE' : `- ${String(diffMinutes).padStart(2, '0')}:${String(diffRemainderSec).padStart(2, '0')}`;

  return (
    <div className="timeline-card">
      <div className="tl-card-header">
        <span className="tl-header-title mono">TIMELINE REPLAY</span>
        <div className="tl-header-status-bar" />
      </div>

      <div className="tl-controls-row">
        <button 
          className="tl-action-btn tl-play-btn" 
          onClick={togglePlay}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1"></rect>
              <rect x="14" y="4" width="4" height="16" rx="1"></rect>
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          )}
        </button>

        <div className="tl-track-container">
          <input 
            type="range"
            min={startTime}
            max={endTime}
            value={currentScrub}
            onChange={handleScrubChange}
            className="tl-slider-input"
            style={{
              background: `linear-switch, linear-gradient(to right, #ef4444 0%, #ef4444 ${progressPercent}%, #282d38 ${progressPercent}%, #282d38 100%)`
            }}
          />
        </div>

        <span className="tl-offset-readout mono">{offsetLabel}</span>

        <button 
          className={`tl-return-live-btn mono ${playbackMode === 'live' ? 'is-active-live' : ''}`}
          onClick={handleLiveClick}
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="1 4 1 10 7 10"></polyline>
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
          </svg>
          <span>RETURN LIVE</span>
        </button>
      </div>
    </div>
  );
};
