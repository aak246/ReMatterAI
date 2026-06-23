'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const TEN_MIN_MS = 10 * 60 * 1000;

/** Shape of data broadcast by the /ws/telemetry develop endpoint */
interface WsPayload {
  device_id: string;
  ts: number;
  hot_c: number | null;
  cold_c: number | null;
  delta_t: number | null;
  teg_v: number | null;
  teg_a: number | null;
  teg_w: number | null;
  heater_pwm: number | null;
  fan_pwm: number | null;
  battery_v: number | null;
  status: string | null;
  fault: string | null;
  recorded_at: string | null;
}

export type TelemetrySample = {
  timestamp: number;
  hotTemp: number;
  coldTemp: number;
  deltaT: number;
  powerWatts: number;
  status: 'WARMING_UP' | 'STABLE_GENERATION' | 'CHARGING_DEVICE' | 'SAFETY_PAUSE';
  fault?: 'OVERTEMP' | 'SENSOR_DISCONNECTED' | null;
};

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:8000/ws/telemetry';

/** Map raw WS payload status string to the typed enum used by the UI */
function mapStatus(
  raw: string | null,
  hotTemp: number
): TelemetrySample['status'] {
  if (raw) {
    const s = raw.toLowerCase();
    if (s.includes('stable') || s.includes('generation')) return 'STABLE_GENERATION';
    if (s.includes('charg')) return 'CHARGING_DEVICE';
    if (s.includes('pause') || s.includes('safety')) return 'SAFETY_PAUSE';
  }
  // Derive from temperature when status string is generic/null
  if (hotTemp < 80) return 'WARMING_UP';
  if (hotTemp < 200) return 'STABLE_GENERATION';
  if (hotTemp < 250) return 'CHARGING_DEVICE';
  return 'SAFETY_PAUSE';
}

/** Map raw fault string to the typed enum used by the UI */
function mapFault(raw: string | null): TelemetrySample['fault'] {
  if (!raw) return null;
  const f = raw.toLowerCase();
  if (f.includes('sensor') || f.includes('disconnect')) return 'SENSOR_DISCONNECTED';
  return 'OVERTEMP';
}

function toSample(p: WsPayload): TelemetrySample {
  const hotTemp = p.hot_c ?? 0;
  const coldTemp = p.cold_c ?? 0;
  return {
    timestamp: p.ts ? p.ts * 1000 : Date.now(),
    hotTemp,
    coldTemp,
    deltaT: p.delta_t ?? hotTemp - coldTemp,
    powerWatts: p.teg_w ?? 0,
    status: mapStatus(p.status, hotTemp),
    fault: mapFault(p.fault),
  };
}

export function useTelemetry() {
  const [samples, setSamples] = useState<TelemetrySample[]>([]);
  const [lastSampleAt, setLastSampleAt] = useState<number>(Date.now());
  const [clock, setClock] = useState<number>(Date.now());
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();

  // Tick clock for connection-age calculation
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[app/telemetry] WebSocket connected to', WS_URL);
    };

    ws.onmessage = (event) => {
      try {
        const payload: WsPayload = JSON.parse(event.data);
        console.log('[app/telemetry]', payload);
        const sample = toSample(payload);
        const now = Date.now();
        setSamples((prev) => {
          const cutoff = now - TEN_MIN_MS;
          return [...prev, sample].filter((s) => s.timestamp >= cutoff);
        });
        setLastSampleAt(now);
      } catch (err) {
        console.error('[app/telemetry] parse error', err);
      }
    };

    ws.onclose = () => {
      console.log('[app/telemetry] WebSocket closed – reconnecting in 3 s');
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error('[app/telemetry] WebSocket error', err);
      ws.close();
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const latest = samples[samples.length - 1] ?? null;

  const connection = useMemo(() => {
    const age = clock - lastSampleAt;
    if (age < 2000) return 'CONNECTED' as const;
    if (age < 6000) return 'DEGRADED' as const;
    return 'DISCONNECTED' as const;
  }, [clock, lastSampleAt]);

  const status = latest?.status ?? 'WARMING_UP';
  const fault = latest?.fault ?? null;

  return {
    samples,
    latest,
    connection,
    status,
    fault,
  };
}
