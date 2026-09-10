import { useState, useCallback } from 'react';
import { useTheme } from './hooks/useTheme';
import { useDataStream } from './hooks/useDataStream';
import { useApiData } from './hooks/useApiData';
import { useCsiData } from './hooks/useCsiData';
import { Sidebar } from './components/Sidebar/Sidebar';
import { Header } from './components/Header/Header';
import { MapView } from './components/MapView/MapView';
import { NodePanel } from './components/NodePanel/NodePanel';
import { RecentDetections } from './components/RecentDetections/RecentDetections';
import { Timeline } from './components/Timeline/Timeline';
import { DemoControls } from './components/DemoControls/DemoControls';
import { NodesView } from './components/NodesView/NodesView';
import { AnalyticsView } from './components/AnalyticsView/AnalyticsView';
import { simulationControls } from './simulation/survivorSimulation';
import type { DetectionEntry } from './types';
import './App.css';

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState<'live' | 'nodes' | 'analytics'>('live');

  const {
    state,
    selectNode,
    setPlaybackMode,
    getReplayBuffer,
    replayToTime,
  } = useDataStream();

  const { apiData, toggleApi } = useApiData();
  const { csiData, csiHistory, isCsiConnected, isCsiEnabled, toggleCsi } = useCsiData();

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

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(prev => !prev);
  }, []);

  return (
    <div className="app-shell">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={toggleSidebar}
        activeTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab as 'live' | 'nodes' | 'analytics')}
        isConnected={apiData.isConnected}
      />

      {/* 2. Center Content Area */}
      <main className="app-center-workspace">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleSidebar={toggleSidebar}
          isConnected={apiData.isConnected}
          currentTab={currentTab}
          isApiEnabled={apiData.isApiEnabled}
          onToggleApi={toggleApi}
          isCsiEnabled={isCsiEnabled}
          onToggleCsi={toggleCsi}
        />

        {/* ═══ LIVE OVERVIEW VIEW ═══ */}
        {currentTab === 'live' && (
          <div className="center-body-grid">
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

            <div className="center-bottom-cards">
              <div className="bottom-card-item recent-detections-col">
                <RecentDetections
                  detections={state.detectionLog}
                  onSelectDetection={handleSelectDetection}
                  apiDetections={apiData.detections}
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
        )}

        {/* ═══ NODES MANAGEMENT VIEW ═══ */}
        {currentTab === 'nodes' && (
          <NodesView
            nodes={state.nodes}
            onSelectNode={selectNode}
            onToggleNode={handleToggleNode}
            apiState={apiData.deviceState}
            isConnected={apiData.isConnected}
            csiData={csiData}
            isCsiConnected={isCsiConnected}
          />
        )}

        {/* ═══ ACOUSTIC ANALYTICS VIEW ═══ */}
        {currentTab === 'analytics' && (
          <AnalyticsView
            detections={state.detectionLog}
            apiDetections={apiData.detections}
            apiState={apiData.deviceState}
            isConnected={apiData.isConnected}
            csiData={csiData}
            isCsiConnected={isCsiConnected}
          />
        )}
      </main>

      {/* 3. Right Node Detail Panel */}
      {selectedNode && (
        <NodePanel
          node={selectedNode}
          onClose={handleClosePanel}
          nodeStates={simulationControls.getNodeStates()}
          onToggleNode={handleToggleNode}
          apiDetections={apiData.detections}
          apiState={apiData.deviceState}
          isConnected={apiData.isConnected}
          csiData={csiData}
          csiHistory={csiHistory}
          isCsiConnected={isCsiConnected}
          isApiEnabled={apiData.isApiEnabled}
          onToggleApi={toggleApi}
          isCsiEnabled={isCsiEnabled}
          onToggleCsi={toggleCsi}
        />
      )}
    </div>
  );
}
