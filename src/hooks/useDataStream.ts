/**
 * useDataStream Hook
 *
 * Subscribes to data sources (mock simulation or real K210 API),
 * maintains rolling packet buffer locally in localStorage for timeline replay,
 * tracks per-node state, expires old detections, and runs triangulation.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  DetectionPacket,
  NodeInfo,
  ActiveDetection,
  DetectionEntry,
  SurvivorEstimate,
  PlaybackMode,
  AppState,
} from '../types';
import { dataSource } from '../data';
import { estimateSurvivorPosition } from '../geometry';

const DETECTION_EXPIRY_MS = 5000;       // 5 seconds
const MAX_LOG_ENTRIES = 100;
const MAX_SIGNAL_HISTORY = 60;           // ~60 data points
const BUFFER_DURATION_MS = 10 * 60_000; // 10 minutes replay buffer
const STORAGE_KEY = 'sdbs_packet_buffer_v1';

// Load stored buffer from localStorage
function loadLocalBuffer(): DetectionPacket[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const cutoff = Date.now() - BUFFER_DURATION_MS;
    return Array.isArray(parsed) ? parsed.filter((p: DetectionPacket) => p.timestamp >= cutoff) : [];
  } catch {
    return [];
  }
}

// Save buffer to localStorage
function saveLocalBuffer(buffer: DetectionPacket[]) {
  try {
    const cutoff = Date.now() - BUFFER_DURATION_MS;
    const clean = buffer.filter(p => p.timestamp >= cutoff).slice(-300); // keep last 300
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // quota exceeded or disabled
  }
}

export function useDataStream() {
  const [state, setState] = useState<AppState>({
    nodes: {},
    activeDetections: [],
    detectionLog: [],
    survivorEstimate: null,
    lastPacketTime: null,
    playbackMode: 'live',
    selectedNodeId: null,
  });

  // Replay buffer: initialized from local storage
  const packetBuffer = useRef<DetectionPacket[]>(loadLocalBuffer());

  // Process a single packet into state
  const processPacket = useCallback((packet: DetectionPacket) => {
    const now = Date.now();

    setState(prev => {
      // 1. Update node info
      const nodeInfo: NodeInfo = prev.nodes[packet.nodeId]
        ? { ...prev.nodes[packet.nodeId] }
        : {
            nodeId: packet.nodeId,
            position: packet.position,
            state: packet.state,
            battery: packet.battery,
            rssi: packet.rssi,
            gpsQuality: packet.gpsQuality,
            uptime: packet.uptime,
            lastPacketTime: packet.timestamp,
            lastBearing: null,
            lastConfidence: 0,
            lastVoiceConfidence: 0,
            lastSnr: 0,
            lastDetectionProbability: 0,
            energy360: new Array(72).fill(0),
            signalHistory: [],
          };

      nodeInfo.position = packet.position;
      nodeInfo.state = packet.state;
      nodeInfo.battery = packet.battery;
      nodeInfo.rssi = packet.rssi;
      nodeInfo.gpsQuality = packet.gpsQuality;
      nodeInfo.uptime = packet.uptime;
      nodeInfo.lastPacketTime = packet.timestamp;
      nodeInfo.lastBearing = packet.bearing;
      nodeInfo.lastConfidence = packet.confidence;
      nodeInfo.lastVoiceConfidence = packet.voiceConfidence;
      nodeInfo.lastSnr = packet.snr;
      nodeInfo.lastDetectionProbability = packet.detectionProbability;
      nodeInfo.energy360 = packet.energy360;

      // Add to signal history
      const newHistory = [
        ...nodeInfo.signalHistory,
        { time: packet.timestamp, voice: packet.voiceConfidence, snr: packet.snr },
      ].slice(-MAX_SIGNAL_HISTORY);
      nodeInfo.signalHistory = newHistory;

      const nodes = { ...prev.nodes, [packet.nodeId]: nodeInfo };

      // 2. Update active detections — expire old ones
      const newDetection: ActiveDetection = {
        nodeId: packet.nodeId,
        position: packet.position,
        bearing: packet.bearing,
        confidence: packet.confidence,
        timestamp: packet.timestamp,
        age: 0,
      };

      const activeDetections = [
        ...prev.activeDetections.filter(d =>
          (now - d.timestamp) < DETECTION_EXPIRY_MS && d.nodeId !== packet.nodeId
        ),
        newDetection,
      ].map(d => ({ ...d, age: (now - d.timestamp) / 1000 }));

      // 3. Detection log entry
      const logEntry: DetectionEntry = {
        id: packet.id,
        timestamp: packet.timestamp,
        nodeId: packet.nodeId,
        bearing: packet.bearing,
        voiceConfidence: packet.voiceConfidence,
        snr: packet.snr,
        detectionProbability: packet.detectionProbability,
        position: packet.position,
        active: true,
      };

      const detectionLog = [logEntry, ...prev.detectionLog].slice(0, MAX_LOG_ENTRIES);

      // Mark old log entries as inactive
      for (const entry of detectionLog) {
        entry.active = activeDetections.some(
          d => d.nodeId === entry.nodeId && Math.abs(d.timestamp - entry.timestamp) < 100
        );
      }

      // 4. Run triangulation
      const validDetections = activeDetections.filter(d => {
        const node = nodes[d.nodeId];
        return node && node.state !== 'dead';
      });

      const survivorEstimate = estimateSurvivorPosition(validDetections);

      return {
        ...prev,
        nodes,
        activeDetections,
        detectionLog,
        survivorEstimate,
        lastPacketTime: packet.timestamp,
      };
    });
  }, []);

  // Push new packet to buffer and persist
  const ingestPacket = useCallback((packet: DetectionPacket) => {
    packetBuffer.current.push(packet);
    saveLocalBuffer(packetBuffer.current);
    processPacket(packet);
  }, [processPacket]);

  // Subscribe to live simulation data
  useEffect(() => {
    const unsub = dataSource.subscribe((packet) => {
      setState(prev => {
        if (prev.playbackMode === 'live') {
          ingestPacket(packet);
        }
        return prev;
      });
    });

    dataSource.start();

    return () => {
      unsub();
      dataSource.stop();
    };
  }, [ingestPacket]);

  // Expire stale detections periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setState(prev => {
        if (prev.playbackMode !== 'live') return prev;

        const activeDetections = prev.activeDetections
          .filter(d => (now - d.timestamp) < DETECTION_EXPIRY_MS)
          .map(d => ({ ...d, age: (now - d.timestamp) / 1000 }));

        const validDetections = activeDetections.filter(d => {
          const node = prev.nodes[d.nodeId];
          return node && node.state !== 'dead';
        });

        const survivorEstimate = estimateSurvivorPosition(validDetections);

        const detectionLog = prev.detectionLog.map(entry => ({
          ...entry,
          active: activeDetections.some(
            d => d.nodeId === entry.nodeId && Math.abs(d.timestamp - entry.timestamp) < 100
          ),
        }));

        return { ...prev, activeDetections, survivorEstimate, detectionLog };
      });
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // Select a node
  const selectNode = useCallback((nodeId: string | null) => {
    setState(prev => ({ ...prev, selectedNodeId: nodeId }));
  }, []);

  // Replay controls
  const setPlaybackMode = useCallback((mode: PlaybackMode) => {
    setState(prev => ({ ...prev, playbackMode: mode }));
  }, []);

  const getReplayBuffer = useCallback(() => packetBuffer.current, []);

  const replayToTime = useCallback((timestamp: number) => {
    const packets = packetBuffer.current.filter(p => p.timestamp <= timestamp);
    const latest = packets.slice(-20);

    setState(prev => {
      const nodes: Record<string, NodeInfo> = {};
      const activeDetections: ActiveDetection[] = [];
      let lastPacketTime: number | null = null;

      for (const p of latest) {
        if (!nodes[p.nodeId]) {
          nodes[p.nodeId] = {
            nodeId: p.nodeId,
            position: p.position,
            state: p.state,
            battery: p.battery,
            rssi: p.rssi,
            gpsQuality: p.gpsQuality,
            uptime: p.uptime,
            lastPacketTime: p.timestamp,
            lastBearing: p.bearing,
            lastConfidence: p.confidence,
            lastVoiceConfidence: p.voiceConfidence,
            lastSnr: p.snr,
            lastDetectionProbability: p.detectionProbability,
            energy360: p.energy360,
            signalHistory: [],
          };
        } else {
          const n = nodes[p.nodeId];
          n.state = p.state;
          n.battery = p.battery;
          n.lastPacketTime = p.timestamp;
          n.lastBearing = p.bearing;
          n.lastConfidence = p.confidence;
          n.lastVoiceConfidence = p.voiceConfidence;
          n.lastSnr = p.snr;
          n.lastDetectionProbability = p.detectionProbability;
          n.energy360 = p.energy360;
        }

        if (timestamp - p.timestamp < DETECTION_EXPIRY_MS) {
          const idx = activeDetections.findIndex(d => d.nodeId === p.nodeId);
          if (idx >= 0) activeDetections.splice(idx, 1);

          activeDetections.push({
            nodeId: p.nodeId,
            position: p.position,
            bearing: p.bearing,
            confidence: p.confidence,
            timestamp: p.timestamp,
            age: (timestamp - p.timestamp) / 1000,
          });
        }

        lastPacketTime = p.timestamp;
      }

      const validDetections = activeDetections.filter(d => {
        const node = nodes[d.nodeId];
        return node && node.state !== 'dead';
      });
      const survivorEstimate = estimateSurvivorPosition(validDetections);

      return {
        ...prev,
        nodes,
        activeDetections,
        survivorEstimate,
        lastPacketTime,
        playbackMode: 'replay' as PlaybackMode,
      };
    });
  }, []);

  return {
    state,
    selectNode,
    setPlaybackMode,
    getReplayBuffer,
    replayToTime,
    ingestPacket,
  };
}
