// ─── Coordinates ───────────────────────────────────────────
export interface LatLng {
  lat: number;
  lng: number;
}

// ─── Node State ────────────────────────────────────────────
export type NodeState = 'alive' | 'quiet' | 'dead';
export type GpsQuality = 'good' | 'fair' | 'poor' | 'none';
export type FixQuality = 'strong' | 'weak' | 'none';

// ─── Detection Packet ──────────────────────────────────────
/** A single telemetry + detection payload from a field node. */
export interface DetectionPacket {
  id: string;
  nodeId: string;
  timestamp: number;           // epoch ms
  position: LatLng;
  battery: number;             // 0–100 %
  rssi: number;                // dBm (negative)
  bearing: number;             // 0–360 deg, magnetic north CW
  confidence: number;          // 0–1 detection confidence
  detectionProbability: number; // 0–1
  voiceConfidence: number;     // 0–1
  snr: number;                 // dB, signal-to-noise
  gpsQuality: GpsQuality;
  uptime: number;              // seconds
  energy360: number[];         // 72 bins × 5° each, normalised 0–1
  state: NodeState;
}

// ─── Node Info (aggregated) ────────────────────────────────
export interface NodeInfo {
  nodeId: string;
  position: LatLng;
  state: NodeState;
  battery: number;
  rssi: number;
  gpsQuality: GpsQuality;
  uptime: number;
  lastPacketTime: number;
  lastBearing: number | null;
  lastConfidence: number;
  lastVoiceConfidence: number;
  lastSnr: number;
  lastDetectionProbability: number;
  energy360: number[];
  signalHistory: { time: number; voice: number; snr: number }[];
}

// ─── Survivor Estimate ─────────────────────────────────────
export interface SurvivorEstimate {
  position: LatLng;
  uncertaintyRadius: number;   // metres
  nodeCount: number;
  quality: FixQuality;
  label: string;               // human-readable, e.g. "Probable survivor · 3 nodes · ±14 m"
}

// ─── Active Detection ──────────────────────────────────────
/** A bearing detection that is still within the validity window. */
export interface ActiveDetection {
  nodeId: string;
  position: LatLng;
  bearing: number;
  confidence: number;
  timestamp: number;
  age: number;                 // seconds since detection
}

// ─── Detection Log Entry ───────────────────────────────────
export interface DetectionEntry {
  id: string;
  timestamp: number;
  nodeId: string;
  bearing: number;
  voiceConfidence: number;
  snr: number;
  detectionProbability: number;
  position: LatLng;
  active: boolean;             // still contributing to estimate
}

// ─── Data Source Interface ─────────────────────────────────
export type PacketCallback = (packet: DetectionPacket) => void;

export interface DataSource {
  subscribe(callback: PacketCallback): () => void;
  start(): void;
  stop(): void;
}

// ─── Simulation Controls ───────────────────────────────────
export interface SimulationControls {
  setSurvivorPosition(pos: LatLng): void;
  getSurvivorPosition(): LatLng;
  setBaseLocation(lat: number, lng: number): void;
  getBaseLocation(): LatLng;
  killNode(nodeId: string): void;
  reviveNode(nodeId: string): void;
  setNoiseLevel(level: number): void;  // 0–1
  getNoiseLevel(): number;
  getNodeStates(): Record<string, NodeState>;
}

// ─── App State ─────────────────────────────────────────────
export type PlaybackMode = 'live' | 'replay';

export interface AppState {
  nodes: Record<string, NodeInfo>;
  activeDetections: ActiveDetection[];
  detectionLog: DetectionEntry[];
  survivorEstimate: SurvivorEstimate | null;
  lastPacketTime: number | null;
  playbackMode: PlaybackMode;
  selectedNodeId: string | null;
}
