/**
 * PolarPlot — Presence Density Focused RADAR Visualization
 *
 * Dynamically identifies and locks onto the densest populated detection sector,
 * scanning back & forth across active clusters instead of blind 360° rotation.
 *
 * ANGLE CONVENTION (from API docs):
 *   angle is 0 = East, counter-clockwise.
 *   Canvas y grows downward, so:
 *     const rad = -angle * Math.PI / 180;
 *     x = cx + r * Math.cos(rad);
 *     y = cy + r * Math.sin(rad);
 */

import React, { useRef, useEffect, useCallback } from 'react';
import type { ApiDetection } from '../../types/api';
import './PolarPlot.css';

interface PolarPlotProps {
  detections: ApiDetection[];
  currentAngle: number | null;
  currentConfidence: number;
}

const FADE_SECONDS = 12;

function shortestAngleDiff(from: number, to: number): number {
  let diff = (to - from) % 360;
  if (diff < -180) diff += 360;
  if (diff > 180) diff -= 360;
  return diff;
}

export const PolarPlot: React.FC<PolarPlotProps> = ({
  detections,
  currentAngle,
  currentConfidence,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const sweepAngleRef = useRef<number>(0);
  const focusedCenterRef = useRef<number>(45);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(cx, cy) - 20;

    // ─── 1. Calculate Densest Detection Cluster Angle ─────
    let densestAngle: number | null = null;
    let maxDensity = 0;

    if (detections.length > 0) {
      const densityBins = new Float32Array(360);
      for (const det of detections) {
        const ageFraction = Math.min(det.age / FADE_SECONDS, 1);
        const weight = (1 - ageFraction) * (det.klass === 'human' ? 2.5 : 1.0) * (det.amplitude || 0.5);
        if (weight <= 0) continue;

        for (let deg = 0; deg < 360; deg += 5) {
          let diff = Math.abs(deg - det.angle);
          if (diff > 180) diff = 360 - diff;
          const d = weight * Math.exp(-(diff * diff) / (2 * 25 * 25));
          densityBins[deg] += d;
        }
      }

      for (let deg = 0; deg < 360; deg += 5) {
        if (densityBins[deg] > maxDensity) {
          maxDensity = densityBins[deg];
          densestAngle = deg;
        }
      }
    }

    // Determine target focus angle
    let targetAngle: number;
    if (densestAngle !== null && maxDensity > 0.05) {
      targetAngle = densestAngle;
    } else if (currentAngle !== null) {
      targetAngle = currentAngle;
    } else {
      // Fallback: rotate slowly
      targetAngle = (focusedCenterRef.current + 0.5) % 360;
    }

    // Smoothly lerp focused center toward target density cluster
    const diff = shortestAngleDiff(focusedCenterRef.current, targetAngle);
    focusedCenterRef.current = (focusedCenterRef.current + diff * 0.08 + 360) % 360;
    const centerFocus = focusedCenterRef.current;

    // If focused on a cluster, oscillate sweep ±32° around centerFocus; otherwise continuous scan
    const hasCluster = maxDensity > 0.05 || (detections.length > 0);
    let currentSweep: number;

    if (hasCluster) {
      const osc = Math.sin(Date.now() / 350) * 32;
      currentSweep = (centerFocus + osc + 360) % 360;
    } else {
      sweepAngleRef.current = (sweepAngleRef.current + 1.6) % 360;
      currentSweep = sweepAngleRef.current;
    }

    ctx.clearRect(0, 0, W, H);

    // ─── Theme Colors ─────────────────────────────────────
    const ringColor = isLight ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    const crossColor = isLight ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.05)';
    const textColor = isLight ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.4)';
    const centerColor = isLight ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.3)';

    // ─── Concentric Grid Rings ────────────────────────────
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const r = (maxR * i) / 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ─── 45° Radial Cross Lines ───────────────────────────
    ctx.strokeStyle = crossColor;
    ctx.lineWidth = 0.5;
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = (-deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + maxR * Math.cos(rad), cy + maxR * Math.sin(rad));
      ctx.stroke();
    }

    // ─── DENSELY POPULATED SECTOR HIGHLIGHT ───────────────
    if (hasCluster) {
      const sectorHalfWidth = 35; // ±35° sector glow
      const startRad = (-(centerFocus + sectorHalfWidth) * Math.PI) / 180;
      const endRad = (-(centerFocus - sectorHalfWidth) * Math.PI) / 180;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, startRad, endRad, false);
      ctx.closePath();

      // Pulsing fill for densest cluster sector
      const pulse = 0.15 + Math.sin(Date.now() / 400) * 0.05;
      const clusterGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      clusterGrad.addColorStop(0, `rgba(16, 185, 129, ${pulse + 0.1})`);
      clusterGrad.addColorStop(0.7, `rgba(16, 185, 129, ${pulse})`);
      clusterGrad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
      ctx.fillStyle = clusterGrad;
      ctx.fill();

      // Sector boundary dashed lines
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + maxR * Math.cos(startRad), cy + maxR * Math.sin(startRad));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + maxR * Math.cos(endRad), cy + maxR * Math.sin(endRad));
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.restore();
    }

    // ─── FOCUSED RADAR SWEEP BEAM (Sector Wedge) ──────────
    const sweepRad = (-currentSweep * Math.PI) / 180;
    const sweepArc = (35 * Math.PI) / 180; // 35 degree wedge

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, sweepRad, sweepRad + sweepArc, false);
    ctx.closePath();

    const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
    if (isLight) {
      sweepGrad.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
      sweepGrad.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
    } else {
      sweepGrad.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
      sweepGrad.addColorStop(1, 'rgba(16, 185, 129, 0.04)');
    }
    ctx.fillStyle = sweepGrad;
    ctx.fill();
    ctx.restore();

    // Leading Radar Line at currentSweep
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + maxR * Math.cos(sweepRad), cy + maxR * Math.sin(sweepRad));
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.0;
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0; // reset glow

    // ─── Cardinal Labels ──────────────────────────────────
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const labels: [string, number][] = [
      ['N', 90], ['NE', 45], ['E', 0], ['SE', 315],
      ['S', 270], ['SW', 225], ['W', 180], ['NW', 135],
    ];

    for (const [label, deg] of labels) {
      const rad = (-deg * Math.PI) / 180;
      const lr = maxR + 14;
      ctx.fillText(label, cx + lr * Math.cos(rad), cy + lr * Math.sin(rad));
    }

    // ─── Densely Populated Zone Badge Text ───────────────
    if (hasCluster) {
      ctx.save();
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = isLight ? '#047857' : '#10b981';
      ctx.textAlign = 'center';

      const badgeRad = (-centerFocus * Math.PI) / 180;
      const badgeR = maxR - 15;
      const bx = cx + badgeR * Math.cos(badgeRad);
      const by = cy + badgeR * Math.sin(badgeRad);

      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(10, 11, 13, 0.85)';
      ctx.fillRect(bx - 48, by - 8, 96, 16);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 48, by - 8, 96, 16);

      ctx.fillStyle = '#10b981';
      ctx.fillText(`DENSE ZONE ${Math.round(centerFocus)}°`, bx, by + 1);
      ctx.restore();
    }

    // ─── Acoustic Target Detection Circles ───────────────
    for (const det of detections) {
      const ageFraction = Math.min(det.age / FADE_SECONDS, 1);
      const opacity = Math.max(0.1, 1 - ageFraction);
      const r = maxR * (1 - ageFraction * 0.7);

      const rad = (-det.angle * Math.PI) / 180;
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);

      const circleR = 4 + det.amplitude * 16;
      const isHuman = det.klass === 'human';
      const baseColor = isHuman ? [16, 185, 129] : [59, 130, 246];

      // Highlight target when radar sweep line passes over it
      const angleDiff = Math.abs((det.angle - currentSweep + 360) % 360);
      const isSwept = angleDiff < 18;
      const boostOpacity = isSwept ? Math.min(1, opacity * 1.6) : opacity;

      ctx.globalAlpha = boostOpacity;

      // Outer Glow Ring
      ctx.beginPath();
      ctx.arc(x, y, circleR + (isSwept ? 6 : 3), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${baseColor[0]},${baseColor[1]},${baseColor[2]},${boostOpacity * (isSwept ? 0.4 : 0.2)})`;
      ctx.fill();

      // Target Circle
      ctx.beginPath();
      ctx.arc(x, y, circleR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${baseColor[0]},${baseColor[1]},${baseColor[2]},${boostOpacity * 0.95})`;
      ctx.lineWidth = isSwept ? 2.5 : 1.5;
      ctx.stroke();
      ctx.fillStyle = `rgba(${baseColor[0]},${baseColor[1]},${baseColor[2]},${boostOpacity * 0.35})`;
      ctx.fill();

      ctx.globalAlpha = 1;
    }

    // ─── Radar Center Pivot ───────────────────────────────
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    animRef.current = requestAnimationFrame(draw);
  }, [detections, currentAngle, currentConfidence]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="polar-plot-container">
      <canvas ref={canvasRef} className="polar-plot-canvas" />
      <div className="polar-legend">
        <span className="polar-legend-item">
          <span className="polar-dot human"></span>
          human voice
        </span>
        <span className="polar-legend-item">
          <span className="polar-dot other"></span>
          other sound
        </span>
      </div>
      <div className="polar-note mono">
        PRESENCE DENSITY SWEEP · focused on highest detection cluster · circles fade over 12 s
      </div>
    </div>
  );
};
