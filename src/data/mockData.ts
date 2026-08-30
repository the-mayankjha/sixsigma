/**
 * Mock Data Source
 *
 * Generates realistic detection packets on a timer (~1 s interval).
 *
 * Critical design:
 *   1. Calculates TRUE bearing from each node to the simulated survivor.
 *   2. Adds controlled Gaussian noise to the bearing.
 *   3. Generates energy360 peaked around that bearing.
 *   4. Derives confidence / SNR / voice values from distance + noise.
 *
 * This ensures beams genuinely converge and triangulation works.
 *
 * Implements the DataSource interface so it can be swapped with
 * real hardware by changing one import.
 */

import type {
  DataSource,
  DetectionPacket,
  PacketCallback,
  GpsQuality,
  NodeState,
} from '../types';
import { calculateBearing, distanceBetween } from '../geometry';
import {
  DEFAULT_NODES,
  getSurvivorPosition,
  getNoiseLevel,
  getNodeState,
} from '../simulation/survivorSimulation';

// ─── Helpers ──────────────────────────────────────────────
let packetCounter = 0;

function uid(): string {
  return `pkt-${Date.now()}-${++packetCounter}`;
}

/** Box-Muller Gaussian random. */
function gaussianRandom(mean: number, stdDev: number): number {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * stdDev;
}

/** Clamp a value between min and max. */
function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Generate a realistic energy360 array peaked around `peakBearing`. */
function generateEnergy360(peakBearing: number, confidence: number, noise: number): number[] {
  const bins = 72; // 5° per bin
  const energy: number[] = new Array(bins);
  const peakBin = ((peakBearing / 5) % bins + bins) % bins;
  const spread = 3 + (1 - confidence) * 8; // tighter peak = higher confidence

  for (let i = 0; i < bins; i++) {
    // Angular distance to peak (circular)
    let dist = Math.abs(i - peakBin);
    if (dist > bins / 2) dist = bins - dist;

    // Gaussian peak
    const signal = Math.exp(-(dist * dist) / (2 * spread * spread));
    // Noise floor
    const noiseVal = noise * 0.3 * Math.random();
    energy[i] = clamp(signal * confidence + noiseVal, 0, 1);
  }
  return energy;
}

// ─── Battery / telemetry simulation ───────────────────────
const nodeBatteries: Record<string, number> = {};
const nodeUptimes: Record<string, number> = {};
const nodeStartTimes: Record<string, number> = {};

for (const node of DEFAULT_NODES) {
  nodeBatteries[node.nodeId] = 75 + Math.random() * 20;  // 75–95%
  nodeStartTimes[node.nodeId] = Date.now() - Math.random() * 3600000; // up to 1hr ago
  nodeUptimes[node.nodeId] = 0;
}

function updateTelemetry(nodeId: string) {
  // Battery drains slowly
  nodeBatteries[nodeId] = Math.max(10, nodeBatteries[nodeId] - 0.002);
  // Uptime advances
  nodeUptimes[nodeId] = Math.floor((Date.now() - nodeStartTimes[nodeId]) / 1000);
}

// ─── Generate a single packet ─────────────────────────────
function generatePacket(nodeId: string): DetectionPacket {
  const nodeDef = DEFAULT_NODES.find(n => n.nodeId === nodeId)!;
  const state = getNodeState(nodeId);
  const survivorPos = getSurvivorPosition();
  const noise = getNoiseLevel();

  updateTelemetry(nodeId);

  // Distance to survivor
  const dist = distanceBetween(nodeDef.position, survivorPos);

  // True bearing to survivor
  const trueBearing = calculateBearing(nodeDef.position, survivorPos);

  // Add Gaussian angular error (stdDev 5–15° depending on noise)
  const bearingError = gaussianRandom(0, 5 + noise * 15);
  const measuredBearing = ((trueBearing + bearingError) % 360 + 360) % 360;

  // Signal quality degrades with distance and noise
  const distanceFactor = Math.max(0.2, 1 - dist / 300); // degrade over 300m
  const noiseFactor = 1 - noise * 0.6;

  const confidence = clamp(distanceFactor * noiseFactor * (0.7 + Math.random() * 0.3), 0, 1);
  const voiceConfidence = clamp(confidence * (0.8 + Math.random() * 0.2), 0, 1);
  const detectionProbability = clamp(confidence * (0.85 + Math.random() * 0.15), 0, 1);
  const snr = clamp(20 * distanceFactor * noiseFactor + gaussianRandom(0, 2), -5, 30);

  const rssi = clamp(-40 - Math.random() * 30, -90, -30);
  const gpsQualities: GpsQuality[] = ['good', 'good', 'good', 'fair'];
  const gpsQuality = gpsQualities[Math.floor(Math.random() * gpsQualities.length)];

  const energy360 = generateEnergy360(measuredBearing, confidence, noise);

  const nodeState: NodeState = state === 'dead'
    ? 'dead'
    : (voiceConfidence > 0.3 ? 'alive' : 'quiet');

  return {
    id: uid(),
    nodeId,
    timestamp: Date.now(),
    position: { ...nodeDef.position },
    battery: Math.round(nodeBatteries[nodeId] * 10) / 10,
    rssi: Math.round(rssi),
    bearing: Math.round(measuredBearing * 10) / 10,
    confidence: Math.round(confidence * 1000) / 1000,
    detectionProbability: Math.round(detectionProbability * 1000) / 1000,
    voiceConfidence: Math.round(voiceConfidence * 1000) / 1000,
    snr: Math.round(snr * 10) / 10,
    gpsQuality,
    uptime: nodeUptimes[nodeId],
    energy360,
    state: nodeState,
  };
}

// ─── Data Source implementation ────────────────────────────
class MockDataSource implements DataSource {
  private listeners: Set<PacketCallback> = new Set();
  private timer: ReturnType<typeof setInterval> | null = null;
  private nodeIndex = 0;

  subscribe(callback: PacketCallback): () => void {
    this.listeners.add(callback);
    return () => { this.listeners.delete(callback); };
  }

  start(): void {
    if (this.timer) return;

    // Emit one packet per ~800–1200ms, cycling through alive nodes
    this.timer = setInterval(() => {
      const aliveNodes = DEFAULT_NODES.filter(n => getNodeState(n.nodeId) !== 'dead');
      if (aliveNodes.length === 0) return;

      this.nodeIndex = (this.nodeIndex + 1) % aliveNodes.length;
      const packet = generatePacket(aliveNodes[this.nodeIndex].nodeId);

      for (const cb of this.listeners) {
        cb(packet);
      }
    }, 900 + Math.random() * 300);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

// Singleton export
export const mockDataSource = new MockDataSource();
