'use client';

/**
 * useDemoTelemetry
 *
 * Synthetic telemetry for demos / development when no backend is running.
 * - Pre-seeds 10 minutes of realistic chart history on mount.
 * - Adds a new point every 2 s so charts animate live.
 * - Cycles through all four system statuses via simulated temperature.
 * - Injects OVERTEMP then SENSOR_DISCONNECTED faults on a 60-second loop.
 * - Connection status is tied to fault state AND cycles independently for demo:
 *     fault active        → DISCONNECTED
 *     just after fault    → DEGRADED  (recovery window)
 *     normal demo cycle   → CONNECTED → DEGRADED → DISCONNECTED → back
 */

import { useEffect, useRef, useState } from 'react';
import type { TelemetrySample } from './useTelemetry';

type ConnectionStatus = 'CONNECTED' | 'DEGRADED' | 'DISCONNECTED';

const TEN_MIN_MS = 10 * 60 * 1000;
const TICK_MS = 2000;

// ── helpers ──────────────────────────────────────────────────────────────────

function hotAt(ms: number): number {
  const phase = (ms / (5 * 60 * 1000)) * Math.PI * 2;
  const base = 130 + Math.sin(phase) * 90;
  const ripple = Math.sin(ms / 8000) * 6;
  return Math.round((base + ripple) * 10) / 10;
}

function coldAt(ms: number): number {
  return Math.round((26 + Math.sin(ms / 40000) * 6) * 10) / 10;
}

function statusFrom(hotTemp: number): TelemetrySample['status'] {
  if (hotTemp < 80) return 'WARMING_UP';
  if (hotTemp < 160) return 'STABLE_GENERATION';
  if (hotTemp < 210) return 'CHARGING_DEVICE';
  return 'SAFETY_PAUSE';
}

function makeSample(ts: number): TelemetrySample {
  const hotTemp = hotAt(ts);
  const coldTemp = coldAt(ts);
  const deltaT = Math.round((hotTemp - coldTemp) * 10) / 10;
  const powerWatts = Math.round(Math.max(0, deltaT * 0.085 + Math.sin(ts / 12000) * 1.5) * 100) / 100;
  return {
    timestamp: ts,
    hotTemp,
    coldTemp,
    deltaT,
    powerWatts,
    status: statusFrom(hotTemp),
    fault: null,
  };
}

/**
 * Fault schedule — 60-second loop (elapsed % 60 000):
 *   0  – 24 999   null
 *   25 000 – 39 999   OVERTEMP
 *   40 000 – 49 999   null  (cleared — FaultBanner shows green for 2 s)
 *   50 000 – 59 999   SENSOR_DISCONNECTED
 */
function faultAt(elapsedMs: number): TelemetrySample['fault'] {
  const pos = elapsedMs % 60_000;
  if (pos >= 25_000 && pos < 40_000) return 'OVERTEMP';
  if (pos >= 50_000) return 'SENSOR_DISCONNECTED';
  return null;
}

/**
 * Connection schedule — derived from fault state + independent 30-second demo cycle.
 *
 * Priority:
 *  1. Fault active                          → DISCONNECTED
 *  2. Recovery window after fault clears    → DEGRADED  (40 s – 46 s in 60 s loop)
 *  3. Normal demo cycle (30 s loop):
 *       0 s – 19 s  → CONNECTED
 *      20 s – 24 s  → DEGRADED
 *      25 s – 27 s  → DISCONNECTED
 *      28 s – 29 s  → DEGRADED  (coming back up)
 */
function connectionFrom(
  elapsedMs: number,
  fault: TelemetrySample['fault'],
): ConnectionStatus {
  if (fault) return 'DISCONNECTED';

  // Recovery window right after OVERTEMP clears
  const pos = elapsedMs % 60_000;
  if (pos >= 40_000 && pos < 46_000) return 'DEGRADED';

  // Independent demo cycling so the pill is never static
  const demoPos = elapsedMs % 30_000;
  if (demoPos >= 28_000) return 'DEGRADED';
  if (demoPos >= 25_000) return 'DISCONNECTED';
  if (demoPos >= 20_000) return 'DEGRADED';

  return 'CONNECTED';
}

// ── hook ─────────────────────────────────────────────────────────────────────

export function useDemoTelemetry() {
  const startRef = useRef(Date.now());

  const [samples, setSamples] = useState<TelemetrySample[]>(() => {
    const now = Date.now();
    const history: TelemetrySample[] = [];
    for (let ago = TEN_MIN_MS; ago >= 0; ago -= TICK_MS) {
      history.push(makeSample(now - ago));
    }
    return history;
  });

  const [fault, setFault] = useState<TelemetrySample['fault']>(null);
  const [connection, setConnection] = useState<ConnectionStatus>('CONNECTED');

  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      const elapsed = now - startRef.current;

      setSamples((prev) => {
        const cutoff = now - TEN_MIN_MS;
        return [...prev, makeSample(now)].filter((s) => s.timestamp >= cutoff);
      });

      const nextFault = faultAt(elapsed);
      setFault(nextFault);
      setConnection(connectionFrom(elapsed, nextFault));
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  const latest = samples[samples.length - 1] ?? null;
  const status = latest?.status ?? 'WARMING_UP';

  return {
    samples,
    latest,
    connection,
    status,
    fault,
  };
}
