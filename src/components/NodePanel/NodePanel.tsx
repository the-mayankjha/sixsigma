import React from 'react';
import { NodeInfo } from '../../types/packets';
import { Energy360 } from '../Energy360/Energy360';
import { ConfidenceBar } from '../ConfidenceBar/ConfidenceBar';
import { SignalGraph } from '../SignalGraph/SignalGraph';
import './NodePanel.css';

interface NodePanelProps {
  node: NodeInfo | null;
  onClose: () => void;
}

export const NodePanel: React.FC<NodePanelProps> = ({ node, onClose }) => {
  const isVisible = node !== null;

  return (
    <div className={`node-panel ${isVisible ? 'open' : ''}`}>
      {node && (
        <>
          <div className="np-header">
            <div className="np-title">
              <h2>Node {node.nodeId}</h2>
              <span className={`np-badge np-state-${node.state}`}>
                {node.state.toUpperCase()}
              </span>
            </div>
            <button className="np-close" onClick={onClose} aria-label="Close panel">
              &times;
            </button>
          </div>

          <div className="np-content">
            <div className="np-section np-hero">
              <Energy360 energy360={node.energy360} bearing={node.lastBearing} />
            </div>

            <div className="np-section">
              <ConfidenceBar value={node.lastVoiceConfidence} threshold={0.65} />
            </div>

            <div className="np-section">
              <h3 className="np-section-title">Signal History (60s)</h3>
              <SignalGraph history={node.signalHistory} />
            </div>

            <div className="np-section">
              <h3 className="np-section-title">Signal Metrics</h3>
              <table className="np-table">
                <tbody>
                  <tr>
                    <td>Bearing</td>
                    <td>{node.lastBearing !== null ? `${Math.round(node.lastBearing)}°` : 'N/A'}</td>
                  </tr>
                  <tr>
                    <td>SNR</td>
                    <td>{node.lastSnr.toFixed(1)} dB</td>
                  </tr>
                  <tr>
                    <td>Detection Prob.</td>
                    <td>{(node.lastDetectionProbability * 100).toFixed(0)}%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="np-section">
              <h3 className="np-section-title">Telemetry</h3>
              <table className="np-table">
                <tbody>
                  <tr>
                    <td>Battery</td>
                    <td>{node.battery}%</td>
                  </tr>
                  <tr>
                    <td>RSSI</td>
                    <td>{node.rssi} dBm</td>
                  </tr>
                  <tr>
                    <td>GPS Quality</td>
                    <td className={`np-gps-${node.gpsQuality}`}>{node.gpsQuality}</td>
                  </tr>
                  <tr>
                    <td>Uptime</td>
                    <td>{Math.floor(node.uptime / 60)}m {node.uptime % 60}s</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
