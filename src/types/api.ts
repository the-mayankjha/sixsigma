// ─── Real K210 API Types ───────────────────────────────────

export interface ApiDetection {
  t: number;           // unix timestamp
  angle: number;       // 0–360, 0 = East, counter-clockwise
  amplitude: number;   // 0–1, mapped from level
  level_db: number;    // raw dBFS, roughly −60 to −6
  confidence: number;  // 0–1 bearing quality
  score: number;       // raw classifier logit, roughly −15 to +10
  klass: 'human' | 'non_human';
  age: number;         // seconds since event
}

export interface ApiDetectionsResponse {
  count: number;
  detections: ApiDetection[];
}

export interface ApiState {
  connected: boolean;
  diagnosis: string;
  threshold: number;
  angle: number | null;
  confidence: number;
  score: number;
  level_db: number;
  speech: boolean;
  warm: boolean;
  packets: number;
  dropped: number;
  audio_frames: number;
  lag_x: number;
  lag_y: number;
  device_speech: boolean;
  last_packet_time: number;
  device_lines: string[];
}

export interface ApiHealthResponse {
  ok: boolean;
  packets: number;
  dropped: number;
}
