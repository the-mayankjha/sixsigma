/**
 * Triangulation & Geometry Module
 *
 * Pure mathematical functions for geodesic bearing calculation,
 * bearing-line intersection, and survivor position estimation.
 *
 * This module has NO React dependencies and NO data-source imports.
 * It operates solely on coordinates and numbers.
 */

import type { LatLng, ActiveDetection, SurvivorEstimate, FixQuality } from '../types';

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const EARTH_R = 6_371_000; // metres

// ─── Bearing between two points (geodesic) ────────────────
/** Returns bearing in degrees [0, 360) from `from` to `to`. */
export function calculateBearing(from: LatLng, to: LatLng): number {
  const φ1 = from.lat * DEG;
  const φ2 = to.lat * DEG;
  const Δλ = (to.lng - from.lng) * DEG;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  return ((Math.atan2(y, x) * RAD) + 360) % 360;
}

// ─── Project a point along a bearing ──────────────────────
/** Returns a new LatLng `distance` metres from `origin` along `bearing` (degrees). */
export function bearingToPoint(origin: LatLng, bearing: number, distance: number): LatLng {
  const φ1 = origin.lat * DEG;
  const λ1 = origin.lng * DEG;
  const θ = bearing * DEG;
  const δ = distance / EARTH_R;

  const φ2 = Math.asin(
    Math.sin(φ1) * Math.cos(δ) +
    Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  );
  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
    );

  return { lat: φ2 * RAD, lng: λ2 * RAD };
}

// ─── Distance between two points ──────────────────────────
/** Haversine distance in metres. */
export function distanceBetween(a: LatLng, b: LatLng): number {
  const φ1 = a.lat * DEG;
  const φ2 = b.lat * DEG;
  const Δφ = (b.lat - a.lat) * DEG;
  const Δλ = (b.lng - a.lng) * DEG;

  const h =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;

  return 2 * EARTH_R * Math.asin(Math.sqrt(h));
}

// ─── Bearing-line intersection (least-squares) ────────────
/**
 * Given N bearing lines (each defined by an origin + bearing),
 * estimate the best-fit intersection point using a weighted
 * least-squares approach on a local Cartesian approximation.
 *
 * Each line is weighted by its detection confidence.
 */
function intersectBearings(
  origins: LatLng[],
  bearings: number[],
  weights: number[]
): LatLng | null {
  if (origins.length < 2) return null;

  // Use centroid as local origin for Cartesian projection
  const cLat = origins.reduce((s, o) => s + o.lat, 0) / origins.length;
  const cLng = origins.reduce((s, o) => s + o.lng, 0) / origins.length;

  // Metres per degree at this latitude
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * Math.cos(cLat * DEG);

  // Build the normal equations  A^T W A x = A^T W b
  let ata00 = 0, ata01 = 0, ata11 = 0;
  let atb0 = 0, atb1 = 0;

  for (let i = 0; i < origins.length; i++) {
    const θ = bearings[i] * DEG;
    // Direction unit vector (east, north)
    const dx = Math.sin(θ);
    const dy = Math.cos(θ);
    // Normal to the bearing line: (-dy, dx)
    const nx = -dy;
    const ny = dx;

    // Origin in local metres
    const ox = (origins[i].lng - cLng) * mPerDegLng;
    const oy = (origins[i].lat - cLat) * mPerDegLat;

    const w = weights[i];
    const b = nx * ox + ny * oy;

    ata00 += w * nx * nx;
    ata01 += w * nx * ny;
    ata11 += w * ny * ny;
    atb0 += w * nx * b;
    atb1 += w * ny * b;
  }

  const det = ata00 * ata11 - ata01 * ata01;
  if (Math.abs(det) < 1e-12) return null;

  const xm = (ata11 * atb0 - ata01 * atb1) / det;
  const ym = (ata00 * atb1 - ata01 * atb0) / det;

  return {
    lat: cLat + ym / mPerDegLat,
    lng: cLng + xm / mPerDegLng,
  };
}

// ─── Uncertainty estimation ───────────────────────────────
/**
 * Estimate the circular error probable (CEP) in metres.
 *
 * Factors:
 * - Number of contributing nodes (more = better geometry)
 * - Average confidence of detections
 * - Geometric dilution (how spread out the bearings are)
 */
function calculateUncertainty(
  nodeCount: number,
  avgConfidence: number,
  bearings: number[]
): number {
  if (nodeCount < 2) return Infinity;

  // Base uncertainty for 2 bearings: ~30 m
  const baseUncertainty = 30;

  // Node count factor: more nodes = lower uncertainty
  const countFactor = Math.sqrt(2 / nodeCount);

  // Confidence factor: higher confidence = lower uncertainty
  const confidenceFactor = 1 / Math.max(avgConfidence, 0.1);

  // Geometric dilution: measure angular spread
  // Best case: bearings 90° apart. Worst case: nearly parallel.
  let maxAngularSpread = 0;
  for (let i = 0; i < bearings.length; i++) {
    for (let j = i + 1; j < bearings.length; j++) {
      let diff = Math.abs(bearings[i] - bearings[j]);
      if (diff > 180) diff = 360 - diff;
      maxAngularSpread = Math.max(maxAngularSpread, diff);
    }
  }
  // If bearings are nearly parallel (< 15°), geometry is poor
  const geometryFactor = maxAngularSpread < 15 ? 3.0 :
                          maxAngularSpread < 30 ? 1.5 :
                          maxAngularSpread < 60 ? 1.0 : 0.8;

  const uncertainty = baseUncertainty * countFactor * confidenceFactor * geometryFactor;
  return Math.round(Math.max(uncertainty, 5));
}

// ─── Fix quality determination ────────────────────────────
function determineFixQuality(nodeCount: number, avgConfidence: number): FixQuality {
  if (nodeCount >= 3 && avgConfidence >= 0.4) return 'strong';
  if (nodeCount >= 2 && avgConfidence >= 0.2) return 'weak';
  return 'none';
}

// ─── Build human-readable label ───────────────────────────
function buildLabel(quality: FixQuality, nodeCount: number, uncertainty: number): string {
  switch (quality) {
    case 'strong':
      return `Probable survivor · ${nodeCount} nodes · ±${uncertainty} m`;
    case 'weak':
      return `Weak fix · ${nodeCount} nodes · ±${uncertainty} m`;
    case 'none':
      return 'No reliable position';
  }
}

// ─── Main estimation function ─────────────────────────────
/**
 * Given a set of active (non-expired) detections, estimate
 * the probable survivor position, uncertainty, and fix quality.
 *
 * Returns null if insufficient data for any estimate.
 */
export function estimateSurvivorPosition(
  detections: ActiveDetection[]
): SurvivorEstimate | null {
  // Filter to detections with meaningful confidence
  const valid = detections.filter(d => d.confidence > 0.1);

  if (valid.length < 2) {
    return null;
  }

  // Deduplicate: use only the latest detection per node
  const byNode = new Map<string, ActiveDetection>();
  for (const d of valid) {
    const existing = byNode.get(d.nodeId);
    if (!existing || d.timestamp > existing.timestamp) {
      byNode.set(d.nodeId, d);
    }
  }

  const unique = Array.from(byNode.values());
  if (unique.length < 2) return null;

  const origins = unique.map(d => d.position);
  const bearings = unique.map(d => d.bearing);
  const weights = unique.map(d => d.confidence);

  const position = intersectBearings(origins, bearings, weights);
  if (!position) return null;

  const avgConfidence = weights.reduce((s, w) => s + w, 0) / weights.length;
  const nodeCount = unique.length;
  const uncertainty = calculateUncertainty(nodeCount, avgConfidence, bearings);
  const quality = determineFixQuality(nodeCount, avgConfidence);

  if (quality === 'none') return null;

  return {
    position,
    uncertaintyRadius: uncertainty,
    nodeCount,
    quality,
    label: buildLabel(quality, nodeCount, uncertainty),
  };
}

export { intersectBearings, calculateUncertainty };
