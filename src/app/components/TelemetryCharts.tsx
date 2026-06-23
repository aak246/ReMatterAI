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
} from 'recharts';
import type { TelemetrySample } from '../hooks/useTelemetry';

type Props = {
  data: TelemetrySample[];
};

function formatTime(ts: number) {
  const d = new Date(ts);
  return `${d.getMinutes().toString().padStart(2, '0')}:${d
    .getSeconds()
    .toString()
    .padStart(2, '0')}`;
}

export function TelemetryCharts({ data }: Props) {
  // Recharts wants plain objects; we also pre-format time.
  const chartData = data.map((s) => ({
    time: formatTime(s.timestamp),
    hotTemp: s.hotTemp,
    coldTemp: s.coldTemp,
    deltaT: s.deltaT,
    powerWatts: s.powerWatts,
  }));

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {/* Hot vs Cold */}
      <div className="flex flex-col rounded-xl border border-white/5 bg-black/40 p-3">
        <span className="text-[11px] text-white/60 mb-1">Hot vs Cold</span>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
              <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} />
              <YAxis stroke="#9ca3af" fontSize={10} />
              <Tooltip
                contentStyle={{ fontSize: 11, background: '#020617', border: '1px solid #4b5563' }}
              />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Line
                type="monotone"
                dataKey="hotTemp"
                name="Hot"
                stroke="#f97316"
                dot={false}
                strokeWidth={2}
                isAnimationActive
              />
              <Line
                type="monotone"
                dataKey="coldTemp"
                name="Cold"
                stroke="#22d3ee"
                dot={false}
                strokeWidth={2}
                isAnimationActive
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Delta T */}
      <div className="flex flex-col rounded-xl border border-white/5 bg-black/40 p-3">
        <span className="text-[11px] text-white/60 mb-1">ΔT</span>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
              <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} />
              <YAxis stroke="#9ca3af" fontSize={10} />
              <Tooltip
                contentStyle={{ fontSize: 11, background: '#020617', border: '1px solid #4b5563' }}
              />
              <Line
                type="monotone"
                dataKey="deltaT"
                name="ΔT"
                stroke="#22c55e"
                dot={false}
                strokeWidth={2}
                isAnimationActive
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Power Output */}
      <div className="flex flex-col rounded-xl border border-white/5 bg-black/40 p-3">
        <span className="text-[11px] text-white/60 mb-1">Power Output</span>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2933" />
              <XAxis dataKey="time" stroke="#9ca3af" fontSize={10} />
              <YAxis stroke="#9ca3af" fontSize={10} />
              <Tooltip
                contentStyle={{ fontSize: 11, background: '#020617', border: '1px solid #4b5563' }}
              />
              <Line
                type="monotone"
                dataKey="powerWatts"
                name="Watts"
                stroke="#a855f7"
                dot={false}
                strokeWidth={2}
                isAnimationActive
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
