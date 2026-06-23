'use client';

type Props = {
  open: boolean;
  onClose: () => void;
  title?: string;
  runId?: string | null;
  summary?: Record<string, unknown> | null;
};

function formatValue(v: unknown) {
  if (v == null) return '—';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function RunSummaryModal({ open, onClose, title, runId, summary }: Props) {
  if (!open) return null;

  const entries = summary ? Object.entries(summary) : [];

  return (
    <div className="fixed inset-0 z-[60]">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-rematter-green/90 backdrop-blur-xl shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
            <div className="min-w-0">
              <p className="text-sm font-extrabold uppercase tracking-widest text-white/80">
                {title ?? 'Run Stopped'}
              </p>
              <p className="mt-1 text-lg font-bold text-white truncate">
                {runId ? `Run ID: ${runId}` : 'Run ID: —'}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-extrabold uppercase tracking-widest text-white/80 hover:bg-white/15"
            >
              Close
            </button>
          </div>

          <div className="px-6 py-5">
            {entries.length === 0 ? (
              <p className="text-white/70 text-sm">
                No summary stats returned by the API.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {entries.map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                  >
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-white/60">
                      {k}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {formatValue(v)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-extrabold uppercase tracking-widest text-white/80 hover:bg-white/15"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
