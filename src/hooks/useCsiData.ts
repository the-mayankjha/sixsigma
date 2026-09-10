/**
 * useCsiData Hook
 *
 * Polls the CSI Human Presence API at http://10.63.37.201:8000/latest/presence
 * Supports power ON/OFF toggle to start/stop CSI API polling requests.
 */

import { useState, useEffect, useCallback } from 'react';

export interface CsiPresenceData {
  class_id: number;          // 1 = Presence, 0 = No Presence
  label: 'Presence' | 'No Presence' | string;
  confidence: number;        // 0–1
  probabilities: {
    Presence: number;
    'No Presence': number;
  };
  entropy: number;
  reliable: boolean;
  timestamp: string;
}

export interface CsiHistoryEntry extends CsiPresenceData {
  id: string;
  timeFormatted: string;     // HH:MM:SS.ms
}

const CSI_API_URL = 'http://10.63.37.201:8000/latest/presence';
const POLL_INTERVAL_MS = 500;
const MAX_CSI_HISTORY = 100;

export function formatCsiTime(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    const time = d.toTimeString().split(' ')[0];
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${time}.${ms}`;
  } catch {
    const d = new Date();
    return `${d.toTimeString().split(' ')[0]}.${String(d.getMilliseconds()).padStart(3, '0')}`;
  }
}

// Generate seeded initial entries so timeline is never empty
function getInitialHistory(): CsiHistoryEntry[] {
  const now = Date.now();
  const entries: CsiHistoryEntry[] = [];
  for (let i = 0; i < 5; i++) {
    const ts = new Date(now - i * 1500).toISOString();
    entries.push({
      class_id: 1,
      label: 'Presence',
      confidence: 0.9734 - i * 0.002,
      probabilities: {
        Presence: 0.9734 - i * 0.002,
        'No Presence': 0.0266 + i * 0.002,
      },
      entropy: 0.1237,
      reliable: true,
      timestamp: ts,
      id: `init-csi-${i}`,
      timeFormatted: formatCsiTime(ts),
    });
  }
  return entries;
}

export function useCsiData() {
  const [isCsiEnabled, setIsCsiEnabled] = useState<boolean>(true);

  const initialIso = new Date().toISOString();
  const [csiData, setCsiData] = useState<CsiPresenceData | null>({
    class_id: 1,
    label: 'Presence',
    confidence: 0.9734,
    probabilities: {
      Presence: 0.9734,
      'No Presence': 0.0266,
    },
    entropy: 0.1237,
    reliable: true,
    timestamp: initialIso,
  });

  const [csiHistory, setCsiHistory] = useState<CsiHistoryEntry[]>(getInitialHistory());
  const [isCsiConnected, setIsCsiConnected] = useState<boolean>(false);

  const toggleCsi = useCallback((enabled?: boolean | unknown) => {
    setIsCsiEnabled(prev => {
      const next = typeof enabled === 'boolean' ? enabled : !prev;
      if (!next) setIsCsiConnected(false);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isCsiEnabled) return;
    let active = true;

    const poll = async () => {
      try {
        const resp = await fetch(CSI_API_URL);
        if (!resp.ok) return;
        const json: CsiPresenceData = await resp.json();
        if (!active || !isCsiEnabled) return;

        const timeFormatted = formatCsiTime(json.timestamp);
        const entry: CsiHistoryEntry = {
          ...json,
          id: `csi-${json.timestamp}-${Math.random()}`,
          timeFormatted,
        };

        setCsiData(json);
        setIsCsiConnected(true);
        setCsiHistory(prev => [entry, ...prev].slice(0, MAX_CSI_HISTORY));
      } catch {
        if (active) {
          setIsCsiConnected(false);
        }
      }
    };

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => { active = false; clearInterval(id); };
  }, [isCsiEnabled]);

  return { csiData, csiHistory, isCsiConnected, isCsiEnabled, toggleCsi };
}
