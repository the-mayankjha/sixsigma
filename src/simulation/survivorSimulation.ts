/**
 * Survivor Simulation Module
 *
 * Manages the simulated survivor position, node health states,
 * and environmental noise level for the demo.
 * Supports dynamic real GPS coordinates.
 */

import type { LatLng, NodeState, SimulationControls } from '../types';

// ─── Default node positions ──────────────────────────────
export const DEFAULT_NODES: { nodeId: string; position: LatLng }[] = [
  { nodeId: 'NODE-A1', position: { lat: 37.7731, lng: -122.4225 } },
  { nodeId: 'NODE-B2', position: { lat: 37.7745, lng: -122.4202 } },
  { nodeId: 'NODE-C3', position: { lat: 37.7725, lng: -122.4205 } },
  { nodeId: 'NODE-D4', position: { lat: 37.7743, lng: -122.4228 } },
];

let baseCenter: LatLng = { lat: 37.7736, lng: -122.4214 };
let survivorPosition: LatLng = { lat: 37.7736, lng: -122.4214 };
let noiseLevel = 0.15; // 0–1
const nodeStates: Record<string, NodeState> = {};

// Initialise all nodes as alive
for (const n of DEFAULT_NODES) {
  nodeStates[n.nodeId] = 'alive';
}

/** Recenter all nodes and survivor around a given real geographic coordinate */
export function setBaseLocation(centerLat: number, centerLng: number) {
  baseCenter = { lat: centerLat, lng: centerLng };

  const cosLat = Math.cos((centerLat * Math.PI) / 180);
  const dLat = 0.0006; // ~65m north/south
  const dLng = 0.0006 / (cosLat || 1); // ~65m east/west adjusted for latitude

  DEFAULT_NODES[0].position = { lat: centerLat - dLat * 0.7, lng: centerLng - dLng * 0.8 };
  DEFAULT_NODES[1].position = { lat: centerLat + dLat * 0.9, lng: centerLng + dLng * 0.6 };
  DEFAULT_NODES[2].position = { lat: centerLat - dLat * 0.8, lng: centerLng + dLng * 0.7 };
  DEFAULT_NODES[3].position = { lat: centerLat + dLat * 0.8, lng: centerLng - dLng * 0.7 };

  survivorPosition = {
    lat: centerLat + dLat * 0.15,
    lng: centerLng + dLng * 0.1,
  };
}

// ─── Auto-detect Real Browser Geolocation on load ────────
if (typeof navigator !== 'undefined' && navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      setBaseLocation(pos.coords.latitude, pos.coords.longitude);
    },
    (err) => {
      console.info('GPS fallback to default coordinates:', err.message);
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

// Small random drift for the survivor (simulates movement)
let driftInterval: ReturnType<typeof setInterval> | null = null;

function startDrift() {
  if (driftInterval) return;
  driftInterval = setInterval(() => {
    // Very small random walk: ±0.000005 degrees ≈ ±0.5 m
    survivorPosition = {
      lat: survivorPosition.lat + (Math.random() - 0.5) * 0.00001,
      lng: survivorPosition.lng + (Math.random() - 0.5) * 0.00001,
    };
  }, 2000);
}

function stopDrift() {
  if (driftInterval) {
    clearInterval(driftInterval);
    driftInterval = null;
  }
}

// Start drift by default
startDrift();

// ─── Exported controls ────────────────────────────────────
export const simulationControls: SimulationControls = {
  setSurvivorPosition(pos: LatLng) {
    survivorPosition = { ...pos };
  },

  getSurvivorPosition(): LatLng {
    return { ...survivorPosition };
  },

  setBaseLocation(lat: number, lng: number) {
    setBaseLocation(lat, lng);
  },

  getBaseLocation(): LatLng {
    return { ...baseCenter };
  },

  killNode(nodeId: string) {
    if (nodeId in nodeStates) {
      nodeStates[nodeId] = 'dead';
    }
  },

  reviveNode(nodeId: string) {
    if (nodeId in nodeStates) {
      nodeStates[nodeId] = 'alive';
    }
  },

  setNoiseLevel(level: number) {
    noiseLevel = Math.max(0, Math.min(1, level));
  },

  getNoiseLevel(): number {
    return noiseLevel;
  },

  getNodeStates(): Record<string, NodeState> {
    return { ...nodeStates };
  },
};

// ─── Getters for the mock data generator ──────────────────
export function getSurvivorPosition(): LatLng {
  return { ...survivorPosition };
}

export function getNoiseLevel(): number {
  return noiseLevel;
}

export function getNodeState(nodeId: string): NodeState {
  return nodeStates[nodeId] ?? 'dead';
}

export { startDrift, stopDrift };
