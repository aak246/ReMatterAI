'use client';

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';
import type { TelemetrySample } from '../hooks/useTelemetry';
import { EventLog } from './EventLog';

type Props = {
  samples: TelemetrySample[];
  heaterPct: number;
  fanPct: number;
  pidTarget: number;
};

function formatTime(ts: number) {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

/* ── Radial gauge (heater / fan) ──────────────────────────────────── */
function RadialGauge({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min(1, value / max);
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dashLen = pct * circ * 0.75; // 270° arc
  const dashGap = circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 100 100" className="w-28 h-28">
        {/* background arc */}
        <circle
          cx={50}
          cy={50}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={8}
          strokeDasharray={`${circ * 0.75} ${circ}`}
          strokeLinecap="round"
          transform="rotate(135 50 50)"
        />
        {/* value arc */}
        <circle
          cx={50}
          cy={50}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeDasharray={`${dashLen} ${dashGap}`}
          strokeLinecap="round"
          transform="rotate(135 50 50)"
          className="transition-all duration-300"
        />
        <text
          x={50}
          y={48}
          textAnchor="middle"
          className="fill-white text-lg font-bold"
          fontSize={18}
        >
          {Math.round(value)}%
        </text>
        <text
          x={50}
          y={66}
          textAnchor="middle"
          className="fill-white/50 text-[9px] uppercase tracking-widest"
          fontSize={9}
        >
          {label}
        </text>
      </svg>
    </div>
  );
}

/* ── Main panel ───────────────────────────────────────────────────── */
export function EngineeringPanel({ samples, heaterPct, fanPct, pidTarget }: Props) {
  const chartData = samples.map((s) => ({
    time: formatTime(s.timestamp),
    ts: s.timestamp,
    hotTemp: s.hotTemp,
    coldTemp: s.coldTemp,
    deltaT: s.deltaT,
    powerWatts: s.powerWatts,
  }));

  return (
    <div className="space-y-4">
      {/* ── Section header ── */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
          Engineering Mode
        </span>
        <span className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-bold text-amber-300 uppercase tracking-widest">
          Debug
        </span>
      </div>

      {/* ── Charts row ── */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Temp vs Time */}
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/50 mb-2 block">
            Temperature vs Time
          </span>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} />
                <YAxis stroke="#9ca3af" fontSize={10} unit="°C" />
                <Tooltip
                  contentStyle={{ fontSize: 11, background: '#020617', border: '1px solid #4b5563' }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="hotTemp" name="Hot" stroke="#f97316" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="coldTemp" name="Cold" stroke="#22d3ee" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="deltaT" name="ΔT" stroke="#22c55e" dot={false} strokeWidth={1.5} strokeDasharray="4 2" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Power vs Target */}
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/50 mb-2 block">
            Power Output vs PID Target
          </span>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} />
                <YAxis stroke="#9ca3af" fontSize={10} unit="W" />
                <Tooltip
                  contentStyle={{ fontSize: 11, background: '#020617', border: '1px solid #4b5563' }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="powerWatts" name="Power" stroke="#a855f7" dot={false} strokeWidth={2} />
                <ReferenceLine y={pidTarget} stroke="#ef4444" strokeDasharray="6 3" label={{ value: `Target ${pidTarget}°C`, fill: '#ef4444', fontSize: 10, position: 'right' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Actuator gauges row ── */}
      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
        <span className="text-[11px] font-bold uppercase tracking-widest text-white/50 mb-3 block">
          Actuator Output
        </span>
        <div className="flex items-center justify-center gap-10 flex-wrap">
          <RadialGauge label="Heater" value={heaterPct} max={100} color="#f97316" />
          <RadialGauge label="Fan" value={fanPct} max={100} color="#22d3ee" />
        </div>
      </div>

      {/* ── Event Log ── */}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-white/50 mb-2 block">
          Event Log
        </span>
        <EventLog />
      </div>
    </div>
  );
}
