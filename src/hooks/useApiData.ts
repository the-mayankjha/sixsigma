/**
 * useApiData Hook
 *
 * Polls the real K210 backend API for detection data and device state.
 * Supports power ON/OFF toggle to start/stop API polling requests.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { ApiDetection, ApiState } from '../types/api';

const API_BASE = 'http://10.63.37.78:8000';
const POLL_INTERVAL_MS = 200;      // 200ms
const STATE_POLL_INTERVAL_MS = 250;
const MAX_DETECTION_AGE = 12;       // seconds

export interface ApiData {
  detections: ApiDetection[];
  deviceState: ApiState | null;
  isConnected: boolean;
  isWarm: boolean;
  threshold: number;
  scoreHistory: { t: number; score: number; level_db: number }[];
  isApiEnabled: boolean;
}

export function useApiData() {
  const [isApiEnabled, setIsApiEnabled] = useState<boolean>(true);

  const [data, setData] = useState<ApiData>({
    detections: [],
    deviceState: null,
    isConnected: false,
    isWarm: false,
    threshold: 2.39,
    scoreHistory: [],
    isApiEnabled: true,
  });

  const scoreHistoryRef = useRef<{ t: number; score: number; level_db: number }[]>([]);

  const toggleApi = useCallback((enabled?: boolean | unknown) => {
    setIsApiEnabled(prev => {
      const next = typeof enabled === 'boolean' ? enabled : !prev;
      setData(d => ({
        ...d,
        isApiEnabled: next,
        isConnected: next ? d.isConnected : false,
        detections: next ? d.detections : [],
      }));
      return next;
    });
  }, []);

  // Poll /api/detections
  useEffect(() => {
    if (!isApiEnabled) return;
    let active = true;

    const poll = async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/detections`);
        if (!resp.ok) return;
        const json = await resp.json();
        if (!active || !isApiEnabled) return;

        const detections: ApiDetection[] = (json.detections || [])
          .filter((d: ApiDetection) => d.age <= MAX_DETECTION_AGE);

        setData(prev => ({ ...prev, detections }));
      } catch {
        // Silently fail if server down
      }
    };

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => { active = false; clearInterval(id); };
  }, [isApiEnabled]);

  // Poll /api/state
  useEffect(() => {
    if (!isApiEnabled) return;
    let active = true;

    const poll = async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/state`);
        if (!resp.ok) return;
        const state: ApiState = await resp.json();
        if (!active || !isApiEnabled) return;

        const now = Date.now() / 1000;
        const entry = { t: now, score: state.score, level_db: state.level_db };
        scoreHistoryRef.current = [
          ...scoreHistoryRef.current.filter(h => (now - h.t) < 60),
          entry,
        ];

        setData(prev => ({
          ...prev,
          deviceState: state,
          isConnected: state.connected,
          isWarm: state.warm,
          threshold: state.threshold,
          scoreHistory: [...scoreHistoryRef.current],
        }));
      } catch {
        if (active) {
          setData(prev => ({ ...prev, isConnected: false }));
        }
      }
    };

    poll();
    const id = setInterval(poll, STATE_POLL_INTERVAL_MS);
    return () => { active = false; clearInterval(id); };
  }, [isApiEnabled]);

  // Set threshold
  const setThreshold = useCallback(async (v: number) => {
    try {
      const resp = await fetch(`${API_BASE}/api/threshold?v=${v}`);
      if (!resp.ok) return;
      const json = await resp.json();
      setData(prev => ({ ...prev, threshold: json.threshold }));
    } catch {
      // ignore
    }
  }, []);

  return { apiData: data, setThreshold, toggleApi };
}
