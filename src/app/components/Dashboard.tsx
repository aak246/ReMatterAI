"use client";

import { useRawTelemetry, TelemetryData } from "../hooks/useRawTelemetry";
import { useDemoTelemetry } from "../hooks/useDemoTelemetry";
import { TelemetryCharts } from "./TelemetryCharts";
import { ConnectionStatusPill } from "./ConnectionStatus";
import { FaultBanner } from "./FaultBanner";
import { SystemStatusBanner } from "./SystemStatusBanner";
import { EnergyFlowBanner } from "./EnergyFlowBanner";
import { RunSummaryModal } from "./RunSummaryModal";
import { AlertToast } from "./AlertToast";
import { EventLog } from "./EventLog";
import { EngineeringPanel } from "./EngineeringPanel";
import { emitEvent } from "../hooks/useEventLog";
import { useRouter } from "next/navigation";
import { useState, useCallback, useEffect, useRef } from "react";

// ─── csv export ────────────────────────────────────────────────────
import type { TelemetrySample } from '../hooks/useTelemetry';

function exportTelemetryCsv(samples: TelemetrySample[]) {
  const header = 'Timestamp,Hot Temp (C),Cold Temp (C),Delta T (C),Power (W),Status,Fault';
  const rows = samples.map((s) => {
    const ts = new Date(s.timestamp).toISOString();
    return `${ts},${s.hotTemp},${s.coldTemp},${s.deltaT},${s.powerWatts},${s.status},${s.fault ?? ''}`;
  });
  const csv = [header, ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `telemetry-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── constants ─────────────────────────────────────────────────────
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const MODES = ["Manual", "PID_TEMP", "Optimize Power"] as const;
type Mode = (typeof MODES)[number];

// ─── api helpers ───────────────────────────────────────────────────
async function sendCommand(action: string, mode?: string, value?: number) {
  const res = await fetch(`${API_URL}/api/command`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      ...(mode ? { mode } : {}),
      ...(value !== undefined ? { value } : {}),
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function startRun(): Promise<{ run_id: string }> {
  const res = await fetch(`${API_URL}/api/runs/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function stopRun(runId: string): Promise<{ run_id: string; summary?: Record<string, unknown> }> {
  const res = await fetch(`${API_URL}/api/runs/stop`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ run_id: runId }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ─── helpers ───────────────────────────────────────────────────────
function fmt(v: number | null | undefined, decimals = 1, fallback = "--") {
  return v != null ? v.toFixed(decimals) : fallback;
}

function pct(v: number | null | undefined) {
  if (v == null) return "--";
  return `${Math.round(v * 100)}%`;
}

// ─── metric card ───────────────────────────────────────────────────
function MetricCard({
  label,
  value,
  unit,
  icon,
  accent = "bg-rematter-orange",
}: {
  label: string;
  value: string;
  unit: string;
  icon: React.ReactNode;
  accent?: string;
}) {
  return (
    <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 flex flex-col gap-1 min-w-0">
      <div className="flex items-center gap-2 mb-1">
        <div
          className={`w-8 h-8 ${accent} rounded-lg flex items-center justify-center shrink-0`}
        >
          {icon}
        </div>
        <span className="text-white/70 text-xs font-medium uppercase tracking-wide truncate">
          {label}
        </span>
      </div>
      <p className="text-white text-2xl font-bold leading-none">
        {value}
        <span className="text-sm font-normal text-white/60 ml-1">{unit}</span>
      </p>
    </div>
  );
}

// ─── icons (small inline SVGs) ─────────────────────────────────────
const ThermometerIcon = (
  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M12 9V3m0 0a3 3 0 00-3 3v6.236a5 5 0 106 0V6a3 3 0 00-3-3z" />
  </svg>
);
const BoltIcon = (
  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);
const GaugeIcon = (
  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);
const FanIcon = (
  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);
const FireIcon = (
  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
      d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
  </svg>
);
const DeltaIcon = (
  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4l-8 16h16L12 4zm0 4.5L16.5 18h-9L12 8.5z" />
  </svg>
);

// ─── main dashboard ────────────────────────────────────────────────
export default function Dashboard() {
  const { data, connected } = useRawTelemetry();
  const { samples, connection, status: liveStatus, fault: liveFault } = useDemoTelemetry();
  const router = useRouter();
  const d = data as TelemetryData | null;

  // machine control state
  const [running, setRunning] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [summaryModal, setSummaryModal] = useState<{
    runId: string;
    summary: Record<string, unknown> | null;
  } | null>(null);
  const [mode, setMode] = useState<Mode>("Manual");
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [cmdBusy, setCmdBusy] = useState(false);

  // actuator control state
  const [heaterDuty, setHeaterDuty] = useState(0);
  const [pidTarget, setPidTarget] = useState(150);
  const [fanSpeed, setFanSpeed] = useState(50);
  const HEATER_MAX = 80;      // hard clamp — matches backend
  const PID_MIN = 20;
  const PID_MAX = 300;
  const FAN_MAX = 100;

  // engineering-mode toggle (hidden by default, Ctrl+Shift+E)
  const [engMode, setEngMode] = useState(false);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'E') {
        e.preventDefault();
        setEngMode((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleSignOut = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
    }
    router.push("/sign-in");
  };

  // ── command helpers ────────────────────────────────────────────
  const execCommand = useCallback(async (action: string, newMode?: string, value?: number) => {
    setCmdBusy(true);
    try {
      const res = await sendCommand(action, newMode, value);
      if (res.state) {
        setRunning(res.state.running);
        if (res.state.mode) setMode(res.state.mode as Mode);
        if (res.state.heater_duty !== undefined) setHeaterDuty(res.state.heater_duty);
        if (res.state.pid_target !== undefined) setPidTarget(res.state.pid_target);
        if (res.state.fan_speed !== undefined) setFanSpeed(res.state.fan_speed);
      }
    } catch (err) {
      console.error("[command]", err);
    } finally {
      setCmdBusy(false);
    }
  }, []);

  const handleStartRun = () => {
    setConfirmDialog({
      title: "Start Run",
      message: "Are you sure you want to start a new processing run?",
      onConfirm: () => {
        setConfirmDialog(null);
        setCmdBusy(true);
        startRun()
          .then((res) => {
            setActiveRunId(res.run_id);
            setRunning(true);
            emitEvent({
              type: 'RUN_STARTED',
              severity: 'INFO',
              message: `Processing run ${res.run_id} started.`,
              runId: res.run_id,
            });
          })
          .catch((err) => console.error("[start_run]", err))
          .finally(() => setCmdBusy(false));
      },
    });
  };

  const handleStopRun = () => {
    setConfirmDialog({
      title: "Stop Run",
      message: "Are you sure you want to stop the current run? This will halt all processing.",
      onConfirm: () => {
        setConfirmDialog(null);
        setCmdBusy(true);
        const runId = activeRunId ?? "unknown";
        stopRun(runId)
          .then((res) => {
            setRunning(false);
            setActiveRunId(null);
            emitEvent({
              type: 'RUN_STOPPED',
              severity: 'INFO',
              message: `Processing run ${res.run_id ?? runId} stopped.`,
              runId: res.run_id ?? runId,
            });
            setSummaryModal({
              runId: res.run_id ?? runId,
              summary: res.summary ?? null,
            });
          })
          .catch((err) => console.error("[stop_run]", err))
          .finally(() => setCmdBusy(false));
      },
    });
  };

  const handleModeChange = (newMode: Mode) => {
    setConfirmDialog({
      title: "Change Mode",
      message: `Switch operating mode to "${newMode}"?`,
      onConfirm: () => {
        setConfirmDialog(null);
        execCommand("set_mode", newMode);
      },
    });
  };

  // ── actuator handlers (clamped locally + on server) ────────────
  const handleHeaterChange = (raw: number) => {
    const clamped = Math.max(0, Math.min(HEATER_MAX, Math.round(raw)));
    setHeaterDuty(clamped);
    execCommand("set_heater", undefined, clamped);
  };
  const handlePidTargetChange = (raw: number) => {
    const clamped = Math.max(PID_MIN, Math.min(PID_MAX, Math.round(raw * 10) / 10));
    setPidTarget(clamped);
    execCommand("set_pid_target", undefined, clamped);
  };
  const handleFanChange = (raw: number) => {
    const clamped = Math.max(0, Math.min(FAN_MAX, Math.round(raw)));
    setFanSpeed(clamped);
    execCommand("set_fan", undefined, clamped);
  };

  // ── emit events on fault / status changes ──────────────────────
  const prevFaultRef  = useRef<typeof liveFault>(undefined);
  const prevStatusRef = useRef<typeof liveStatus>(undefined);
  const activeRunIdRef = useRef<string | null>(null);
  activeRunIdRef.current = activeRunId;

  useEffect(() => {
    if (prevFaultRef.current === undefined) { prevFaultRef.current = liveFault; return; }
    const prev = prevFaultRef.current;
    prevFaultRef.current = liveFault;
    if (liveFault && liveFault !== prev) {
      emitEvent({
        type: liveFault,
        severity: 'CRITICAL',
        message: liveFault === 'OVERTEMP'
          ? 'Temperature exceeded safe threshold. Check cooling and reduce load.'
          : 'A sensor is not reporting data. Check wiring.',
        runId: activeRunIdRef.current,
      });
    } else if (!liveFault && prev) {
      emitEvent({
        type: 'FAULT_CLEARED',
        severity: 'INFO',
        message: `${prev} fault cleared. System returned to normal monitoring.`,
        runId: activeRunIdRef.current,
      });
    }
  }, [liveFault]);

  useEffect(() => {
    if (prevStatusRef.current === undefined) { prevStatusRef.current = liveStatus; return; }
    const prev = prevStatusRef.current;
    prevStatusRef.current = liveStatus;
    if (liveStatus !== prev) {
      const msgs: Record<string, string> = {
        WARMING_UP:        'System entering warm-up phase.',
        STABLE_GENERATION: 'Stable power generation achieved.',
        CHARGING_DEVICE:   'Device charging initiated.',
        SAFETY_PAUSE:      'Safety pause triggered — monitoring closely.',
      };
      emitEvent({
        type: 'STATUS_CHANGE',
        severity: liveStatus === 'SAFETY_PAUSE' ? 'WARNING' : 'INFO',
        message: msgs[liveStatus] ?? `Status changed to ${liveStatus}.`,
        runId: activeRunIdRef.current,
      });
    }
  }, [liveStatus]);

  // ── safety indicators derived from telemetry ───────────────────
  const tempSafe      = d?.hot_c != null ? d.hot_c < 250 : null;
  const coolingActive = d?.fan_pwm != null ? d.fan_pwm > 0 : null;
  const batterySafe   = d?.battery_v != null ? d.battery_v > 11 : null;
  const heatStable    = d?.delta_t != null ? (d.delta_t > 30 && d.delta_t < 200) : null;

  return (
    <>
      {/* ══════════ ALERT TOASTS ══════════ */}
      <AlertToast />

      {/* ══════════ RUN SUMMARY MODAL ══════════ */}
      <RunSummaryModal
        open={summaryModal !== null}
        onClose={() => setSummaryModal(null)}
        title="Run Complete"
        runId={summaryModal?.runId}
        summary={summaryModal?.summary}
      />

      {/* ══════════ CONFIRMATION DIALOG MODAL ══════════ */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-rematter-green border border-white/20 rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4">
            <h3 className="text-white text-lg font-bold mb-2">{confirmDialog.title}</h3>
            <p className="text-white/70 text-sm mb-6">{confirmDialog.message}</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-lg border border-white/20 text-white/70 hover:bg-white/10 text-sm font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 rounded-lg bg-rematter-orange hover:bg-rematter-orange/80 text-white text-sm font-bold transition"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ FIXED E-STOP — always top-right corner ══════════ */}
      <button
        onClick={() => {
          if (confirm("EMERGENCY STOP — Are you sure?")) {
            console.warn("[E-STOP] Emergency stop triggered!");
            execCommand("e_stop");
          }
        }}
        className="fixed top-4 right-4 z-50 bg-red-600 hover:bg-red-700 active:bg-red-800
                   text-white font-extrabold rounded-xl shadow-2xl shadow-red-900/50
                   border-4 border-red-400 px-5 py-3 flex flex-col items-center
                   transition-all duration-100 hover:scale-105 active:scale-95 select-none"
        style={{ minWidth: 100 }}
      >
        <svg className="w-7 h-7 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span className="text-[11px] leading-tight tracking-wider">E-STOP</span>
        <span className="text-[9px] leading-tight opacity-80">EMERGENCY STOP</span>
      </button>

      {/* ══════════ HEADER ══════════ */}
      <header className="bg-rematter-green/40 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo + Name */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 flex items-center justify-center">
              <img src="/logo.svg" alt="ReMatter logo" className="w-10 h-10 rounded-full" />
            </div>
            <h1 className="text-2xl font-bold text-white">ReMatter</h1>
          </div>

          {/* Right: run ID + connection status + sign out */}
          <div className="flex items-center gap-3 mr-32">
            {activeRunId && (
              <span className="flex items-center gap-1.5 rounded-full border border-green-400/30 bg-green-400/10 px-3 py-1 text-xs font-bold text-green-300">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                RUN {activeRunId}
              </span>
            )}
            <ConnectionStatusPill status={connection} />
            <button
              onClick={() => setEngMode((v) => !v)}
              title="Toggle Engineering Mode (Ctrl+Shift+E)"
              className={`p-1.5 rounded-lg border transition ${
                engMode
                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                  : 'border-white/10 text-white/30 hover:text-white/60 hover:bg-white/5'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <button
              onClick={handleSignOut}
              className="text-white/70 hover:text-white text-sm font-medium
                         border border-white/20 rounded-lg px-4 py-1.5
                         hover:bg-white/10 transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* ══════════ FAULT BANNER ══════════ */}
      <FaultBanner fault={liveFault ?? null} />
      <SystemStatusBanner status={liveStatus} />
      <EnergyFlowBanner flowing={liveStatus === 'STABLE_GENERATION' || liveStatus === 'CHARGING_DEVICE'} />

      {/* ══════════ BODY ══════════ */}
      <div className="max-w-[1400px] mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── LEFT: SAFETY & PROCESS (2 cols wide) ── */}
        <section className="lg:col-span-2 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange">
            Safety &amp; Process
          </h2>

          {/* 8 live metric cards — 2×4 grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <MetricCard
              label="Hot Temp"
              value={fmt(d?.hot_c)}
              unit="°C"
              icon={ThermometerIcon}
              accent="bg-red-500"
            />
            <MetricCard
              label="Cold Temp"
              value={fmt(d?.cold_c)}
              unit="°C"
              icon={ThermometerIcon}
              accent="bg-blue-500"
            />
            <MetricCard
              label="ΔT"
              value={fmt(d?.delta_t)}
              unit="°C"
              icon={DeltaIcon}
            />
            <MetricCard
              label="Power"
              value={fmt(d?.teg_w, 2)}
              unit="W"
              icon={BoltIcon}
            />
            <MetricCard
              label="Voltage"
              value={fmt(d?.teg_v, 2)}
              unit="V"
              icon={GaugeIcon}
            />
            <MetricCard
              label="Current"
              value={fmt(d?.teg_a, 3)}
              unit="A"
              icon={GaugeIcon}
            />
            <MetricCard
              label="Heater"
              value={pct(d?.heater_pwm)}
              unit=""
              icon={FireIcon}
              accent="bg-orange-500"
            />
            <MetricCard
              label="Fan"
              value={pct(d?.fan_pwm)}
              unit=""
              icon={FanIcon}
              accent="bg-cyan-500"
            />
          </div>

          {/* ── Control Panels row ── */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mt-2">
            Controls
          </h2>

          {/* Start / Stop Run */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              disabled={cmdBusy || running}
              onClick={handleStartRun}
              className={`relative overflow-hidden rounded-xl p-5 text-left transition-all duration-150
                ${running
                  ? "bg-white/5 border border-white/10 cursor-not-allowed opacity-50"
                  : "bg-green-600/80 hover:bg-green-500 border border-green-400/30 hover:scale-[1.02] active:scale-[0.98]"
                }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/30 flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Start Run</h3>
                  <p className="text-white/60 text-xs">Begin processing run</p>
                </div>
              </div>
              {running && (
                <span className="absolute top-2 right-3 text-[10px] text-green-300 font-semibold uppercase tracking-widest">
                  Active
                </span>
              )}
            </button>

            <button
              disabled={cmdBusy || !running}
              onClick={handleStopRun}
              className={`relative overflow-hidden rounded-xl p-5 text-left transition-all duration-150
                ${!running
                  ? "bg-white/5 border border-white/10 cursor-not-allowed opacity-50"
                  : "bg-red-600/80 hover:bg-red-500 border border-red-400/30 hover:scale-[1.02] active:scale-[0.98]"
                }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-500/30 flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <rect x="6" y="6" width="12" height="12" rx="1" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Stop Run</h3>
                  <p className="text-white/60 text-xs">Halt all processing</p>
                </div>
              </div>
              {running && (
                <span className="absolute top-2 right-3 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  <span className="text-[10px] text-red-300 font-semibold uppercase tracking-widest">
                    Running
                  </span>
                </span>
              )}
            </button>
          </div>

          {/* Mode Selector */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mt-2">
            Operating Mode
          </h2>
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex flex-wrap gap-3">
              {MODES.map((m) => (
                <button
                  key={m}
                  disabled={cmdBusy}
                  onClick={() => m !== mode && handleModeChange(m)}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150
                    ${m === mode
                      ? "bg-rematter-orange text-white shadow-lg shadow-rematter-orange/30 scale-105"
                      : "bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <p className="text-white/50 text-xs mt-3">
              Current mode: <span className="text-white font-semibold">{mode}</span>
              {running && <span className="text-green-400 ml-2">● Run active</span>}
            </p>
          </div>

          {/* ── Quick Controls grid ── */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mt-2">
            Quick Controls
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <ControlButton label="Power Control" desc="Start / Stop machine" icon={BoltIcon} />
            <ControlButton label="Speed Control" desc="Adjust processing speed" icon={GaugeIcon} />
            <ControlButton label="Cycle Control" desc="Manage process cycles" icon={FanIcon} />
            <ControlButton label="Pressure" desc="Adjust system pressure" icon={
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            } />
            <ControlButton label="Maintenance" desc="Service &amp; diagnostics" icon={
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            } />
          </div>
        </section>

        {/* ── RIGHT: SAFETY, CONTROLS & I/O ── */}
        <section className="space-y-4">
          {/* ════ SAFETY PANEL ════ */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange">
            Safety Panel
          </h2>
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 grid grid-cols-2 gap-3">
            <SafetyIndicator label="Temperature Safe" ok={tempSafe} />
            <SafetyIndicator label="Cooling Active" ok={coolingActive} />
            <SafetyIndicator label="Battery Safe" ok={batterySafe} />
            <SafetyIndicator label="Heat Waves Stable" ok={heatStable} />
          </div>

          {/* ════ HEATER / PID / FAN CONTROLS ════ */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange">
            Actuator Controls
          </h2>

          {/* Heater Duty Slider */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                  {FireIcon}
                </div>
                <span className="text-white font-semibold text-sm">Heater Duty</span>
              </div>
              <span className="text-white font-bold text-lg">{heaterDuty}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={HEATER_MAX}
              value={heaterDuty}
              onChange={(e) => handleHeaterChange(Number(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer
                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5
                         [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full
                         [&::-webkit-slider-thumb]:bg-rematter-orange [&::-webkit-slider-thumb]:shadow-lg
                         [&::-webkit-slider-thumb]:cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-white/40 mt-1">
              <span>0%</span>
              <span className="text-rematter-orange font-semibold">Max {HEATER_MAX}%</span>
            </div>
          </div>

          {/* PID Target Temperature */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                  {ThermometerIcon}
                </div>
                <span className="text-white font-semibold text-sm">PID Target Temp</span>
              </div>
              <span className="text-white font-bold text-lg">{pidTarget}°C</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={PID_MIN}
                max={PID_MAX}
                step={1}
                value={pidTarget}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!isNaN(v)) setPidTarget(Math.max(PID_MIN, Math.min(PID_MAX, v)));
                }}
                onBlur={() => handlePidTargetChange(pidTarget)}
                onKeyDown={(e) => { if (e.key === "Enter") handlePidTargetChange(pidTarget); }}
                className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2
                           text-white text-sm font-mono focus:outline-none focus:ring-2
                           focus:ring-rematter-orange/50"
              />
              <button
                onClick={() => handlePidTargetChange(pidTarget)}
                disabled={cmdBusy}
                className="bg-rematter-orange hover:bg-rematter-orange/80 text-white text-xs
                           font-bold px-4 py-2 rounded-lg transition disabled:opacity-50"
              >
                SET
              </button>
            </div>
            <div className="flex justify-between text-[10px] text-white/40 mt-1">
              <span>Min {PID_MIN}°C</span>
              <span>Max {PID_MAX}°C</span>
            </div>
          </div>

          {/* Fan Speed Slider */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center">
                  {FanIcon}
                </div>
                <span className="text-white font-semibold text-sm">Fan Speed</span>
              </div>
              <span className="text-white font-bold text-lg">{fanSpeed}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={FAN_MAX}
              value={fanSpeed}
              onChange={(e) => handleFanChange(Number(e.target.value))}
              className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer
                         [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5
                         [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full
                         [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:shadow-lg
                         [&::-webkit-slider-thumb]:cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-white/40 mt-1">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange">
            Input &amp; Output
          </h2>

          {/* Material Input */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-rematter-orange rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </div>
              <span className="text-white font-semibold text-sm">Material Input</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-3 bg-white/20 rounded-full overflow-hidden">
                <div className="h-full bg-rematter-orange rounded-full" style={{ width: "62%" }} />
              </div>
              <button className="bg-rematter-orange hover:bg-rematter-orange/80 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition">
                LOAD
              </button>
            </div>
          </div>

          {/* Output Monitor */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-rematter-orange rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <span className="text-white font-semibold text-sm">Output Monitor</span>
            </div>
            <p className="text-white/70 text-xs">
              POWER: <span className="text-white font-semibold">{fmt(d?.teg_w, 1)} W</span>{" "}
              &nbsp;|&nbsp; EFFICIENCY:{" "}
              <span className="text-white font-semibold">
                {d?.teg_w != null ? `${Math.min(100, Math.round((d.teg_w / 200) * 100))}%` : "--"}
              </span>
            </p>
          </div>

        </section>
      </div>

      {/* ══════════ LIVE TELEMETRY CHARTS ══════════ */}
      <div className="max-w-[1400px] mx-auto px-4 pb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange">
            Live Telemetry · Last 10 min
          </h2>
          <button
            onClick={() => exportTelemetryCsv(samples)}
            disabled={samples.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-rematter-orange/30
                       bg-rematter-orange/10 px-3 py-1.5 text-xs font-bold text-rematter-orange
                       hover:bg-rematter-orange/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>
        </div>
        <TelemetryCharts data={samples} />
      </div>

      {/* ══════════ ENGINEERING MODE ══════════ */}
      {engMode && (
        <div className="max-w-[1400px] mx-auto px-4 pb-4">
          <EngineeringPanel
            samples={samples}
            heaterPct={heaterDuty}
            fanPct={fanSpeed}
            pidTarget={pidTarget}
          />
        </div>
      )}

      {/* ══════════ EVENT LOG ══════════ */}
      <div className="max-w-[1400px] mx-auto px-4 pb-4">
        <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mb-3">
          Event Log
        </h2>
        <EventLog />
      </div>

      {/* ══════════ BOTTOM STATUS BAR ══════════ */}
      <div className="max-w-[1400px] mx-auto px-4 pb-6">
        <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-white/60 text-xs mb-0.5">System Status</p>
            <p className="text-white font-semibold text-sm">
              {connected ? "Online – Ready" : "Disconnected"}
            </p>
          </div>
          <div
            className={`w-3 h-3 rounded-full ${
              connected ? "bg-green-400 animate-pulse" : "bg-red-400"
            }`}
          />
        </div>
      </div>
    </>
  );
}

// ─── small control button ──────────────────────────────────────────
function ControlButton({
  label,
  desc,
  icon,
}: {
  label: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <button className="bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl p-4 transition-all duration-150 hover:scale-[1.03] text-left">
      <div className="w-8 h-8 bg-rematter-orange rounded-lg flex items-center justify-center mb-2">
        {icon}
      </div>
      <h3 className="text-white font-semibold text-sm">{label}</h3>
      <p className="text-white/50 text-xs">{desc}</p>
    </button>
  );
}

// ─── safety indicator light ────────────────────────────────────────
function SafetyIndicator({ label, ok }: { label: string; ok: boolean | null }) {
  const color =
    ok === null
      ? "bg-gray-500"        // no data yet
      : ok
        ? "bg-green-500"     // safe
        : "bg-red-500";      // unsafe
  const textColor =
    ok === null
      ? "text-white/40"
      : ok
        ? "text-green-300"
        : "text-red-300";
  return (
    <div className="flex items-center gap-2">
      <span className={`w-3 h-3 rounded-full ${color} ${ok !== null && ok ? "animate-pulse" : ""} shrink-0`} />
      <span className={`text-xs font-medium ${textColor}`}>{label}</span>
    </div>
  );
}
