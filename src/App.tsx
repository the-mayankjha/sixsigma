import { useCallback, useEffect } from 'react';
import { useTheme } from './hooks/useTheme';
import { useDataStream } from './hooks/useDataStream';
import { Sidebar } from './components/Sidebar/Sidebar';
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

  // Select NODE-A1 by default on first load if available
  useEffect(() => {
    if (!state.selectedNodeId && Object.keys(state.nodes).length > 0) {
      selectNode('NODE-A1');
    }
  }, [state.nodes, state.selectedNodeId, selectNode]);

  const selectedNode = state.selectedNodeId
    ? state.nodes[state.selectedNodeId] ?? null
    : null;

  const handleSelectDetection = useCallback((detection: DetectionEntry) => {
    selectNode(detection.nodeId);
  }, [selectNode]);

  const handleClosePanel = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  const handleToggleNode = useCallback((nodeId: string) => {
    const states = simulationControls.getNodeStates();
    if (states[nodeId] === 'dead') {
      simulationControls.reviveNode(nodeId);
    } else {
      simulationControls.killNode(nodeId);
    }
  }, []);

  return (
    <div className="app-shell">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar />

      {/* 2. Center Content Area (Header + Map + Bottom Cards) */}
      <main className="app-center-workspace">
        <Header theme={theme} onToggleTheme={toggleTheme} />

        <div className="center-body-grid">
          {/* Map Viewport */}
          <div className="center-map-section">
            <MapView
              nodes={state.nodes}
              activeDetections={state.activeDetections}
              survivorEstimate={state.survivorEstimate}
              selectedNodeId={state.selectedNodeId}
              onSelectNode={selectNode}
              theme={theme}
            />
          </div>

          {/* Bottom HUD Cards */}
          <div className="center-bottom-cards">
            <div className="bottom-card-item recent-detections-col">
              <RecentDetections
                detections={state.detectionLog}
                onSelectDetection={handleSelectDetection}
              />
            </div>

            <div className="bottom-card-item timeline-demo-col">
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
      </main>

      {/* 3. Right Node Detail Panel */}
      {selectedNode && (
        <NodePanel
          node={selectedNode}
          onClose={handleClosePanel}
          nodeStates={simulationControls.getNodeStates()}
          onToggleNode={handleToggleNode}
        />
      )}
    </div>
  );
}
