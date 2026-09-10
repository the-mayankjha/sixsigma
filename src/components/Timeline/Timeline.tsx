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
  const [currentScrub, setCurrentScrub] = useState<number>(Date.now());

  const startTime = buffer.length > 0 ? buffer[0].timestamp : Date.now() - 60 * 1000;
  const endTime = buffer.length > 0 ? buffer[buffer.length - 1].timestamp : Date.now();

  useEffect(() => {
    if (playbackMode === 'live') {
      setCurrentScrub(endTime);
      setIsPlaying(false);
    }
  }, [playbackMode, endTime]);

  // Handle Play/Pause timeline animation playback
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setCurrentScrub(prev => {
        const next = prev + 1000;
        if (next >= endTime) {
          setIsPlaying(false);
          onSetMode('live');
          return endTime;
        }
        onScrub(next);
        return next;
      });
    }, 250);

    return () => clearInterval(timer);
  }, [isPlaying, endTime, onScrub, onSetMode]);

  const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrentScrub(val);
    onSetMode('replay');
    onScrub(val);
  };

  const togglePlay = () => {
    if (!isPlaying) {
      if (currentScrub >= endTime - 1000) {
        setCurrentScrub(startTime);
        onScrub(startTime);
      }
      setIsPlaying(true);
      onSetMode('replay');
    } else {
      setIsPlaying(false);
    }
  };

  const totalRange = Math.max(1, endTime - startTime);
  const progressPercent = Math.min(100, Math.max(0, ((currentScrub - startTime) / totalRange) * 100));

  const formatClock = (ts: number) => {
    const d = new Date(ts);
    return d.toTimeString().split(' ')[0];
  };

  return (
    <div className="timeline-section">
      <div className="tl-header">
        <span className="tl-title mono">TIMELINE REPLAY</span>
      </div>

      <div className="tl-controls-row">
        <button
          className={`tl-play-square ${isPlaying ? 'playing' : ''}`}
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
              <polygon points="6 4 20 12 6 20"></polygon>
            </svg>
          )}
        </button>

        <span className="tl-time-bound mono">{formatClock(startTime)}</span>

        <div className="tl-slider-track-wrap">
          <input
            type="range"
            min={startTime}
            max={endTime}
            value={currentScrub}
            onChange={handleScrubChange}
            className="tl-scrubber-input"
            style={{
              background: `linear-gradient(to right, #10b981 0%, #10b981 ${progressPercent}%, #1e2638 ${progressPercent}%, #1e2638 100%)`
            }}
          />
        </div>

        <span className="tl-time-bound mono">{formatClock(endTime)}</span>

        <button
          className={`tl-live-pill mono ${playbackMode === 'live' ? 'is-live' : 'is-replay'}`}
          onClick={() => {
            setIsPlaying(false);
            onSetMode('live');
          }}
          title="Return to real-time stream"
        >
          LIVE
        </button>

        <button className="tl-expand-btn" title="Expand Timeline">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>
          </svg>
        </button>
      </div>
    </div>
  );
};
