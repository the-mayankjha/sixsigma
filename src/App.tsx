import { useCallback } from 'react';
import { useTheme } from './hooks/useTheme';
import { useDataStream } from './hooks/useDataStream';
import { Header } from './components/Header/Header';
import { MapView } from './components/MapView/MapView';
import { NodePanel } from './components/NodePanel/NodePanel';
import { RecentDetections } from './components/RecentDetections/RecentDetections';
import { Timeline } from './components/Timeline/Timeline';
import { DemoControls } from './components/DemoControls/DemoControls';
import { simulationControls } from './simulation/survivorSimulation';
import type { DetectionEntry } from './types';
import './App.css';

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const {
    state,
    selectNode,
    setPlaybackMode,
    getReplayBuffer,
    replayToTime,
  } = useDataStream();

  const selectedNode = state.selectedNodeId
    ? state.nodes[state.selectedNodeId] ?? null
    : null;

  const handleSelectDetection = useCallback((detection: DetectionEntry) => {
    selectNode(detection.nodeId);
  }, [selectNode]);

  const handleClosePanel = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  return (
    <div className="app-layout">
      <Header
        nodes={state.nodes}
        lastPacketTime={state.lastPacketTime}
        playbackMode={state.playbackMode}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <div className="app-main">
        <div className={`app-map-area ${state.selectedNodeId ? 'panel-open' : ''}`}>
          <MapView
            nodes={state.nodes}
            activeDetections={state.activeDetections}
            survivorEstimate={state.survivorEstimate}
            selectedNodeId={state.selectedNodeId}
            onSelectNode={selectNode}
            theme={theme}
          />
        </div>

        <NodePanel
          node={selectedNode}
          onClose={handleClosePanel}
        />
      </div>

      <div className="app-bottom-bar">
        <div className="bottom-bar-left">
          <RecentDetections
            detections={state.detectionLog}
            onSelectDetection={handleSelectDetection}
          />
        </div>

        <div className="bottom-bar-right">
          <Timeline
            playbackMode={state.playbackMode}
            onSetMode={setPlaybackMode}
            buffer={getReplayBuffer()}
            onScrub={replayToTime}
          />
          <DemoControls controls={simulationControls} />
        </div>
      </div>
    </div>
  );
}
