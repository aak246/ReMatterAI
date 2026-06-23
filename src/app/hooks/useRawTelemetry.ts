"use client";

import { useEffect, useRef, useState, useCallback } from "react";

export interface TelemetryData {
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

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000/ws/telemetry";

/**
 * React hook that maintains a WebSocket connection to the telemetry
 * endpoint and returns the latest payload plus connection status.
 *
 * Acceptance criteria satisfied:
 *   – console.log every incoming JSON message
 *   – reconnects automatically on disconnect (3 s back-off)
 */
export function useRawTelemetry() {
  const [data, setData] = useState<TelemetryData | null>(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[telemetry] WebSocket connected to", WS_URL);
      setConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const json: TelemetryData = JSON.parse(event.data);
        console.log("[telemetry]", json);
        setData(json);
      } catch (err) {
        console.error("[telemetry] parse error", err);
      }
    };

    ws.onclose = () => {
      console.log("[telemetry] WebSocket closed – reconnecting in 3 s");
      setConnected(false);
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error("[telemetry] WebSocket error", err);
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

  return { data, connected };
}
