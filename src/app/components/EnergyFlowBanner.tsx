'use client';

type Props = { flowing: boolean };

const steps = [
  {
    key: 'heat',
    label: 'Heat',
    sub: 'Source',
    activeText: 'text-amber-300',
    activeBg: 'bg-amber-300',
    icon: (
      <path
        d="M12 2s3 3 3 7-3 5-3 9 3 5 3 5-3-1-5-4-1-6 0-8 2-3 2-9z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    key: 'gen',
    label: 'Generator',
    sub: 'TEG',
    activeText: 'text-orange-300',
    activeBg: 'bg-orange-300',
    icon: (
      <path
        d="M13 10V3L4 14h7v7l9-11h-7z"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    key: 'bat',
    label: 'Battery',
    sub: 'Buffer',
    activeText: 'text-emerald-300',
    activeBg: 'bg-emerald-300',
    icon: (
      <>
        <path d="M7 7h11v10H7V7z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 10h1a2 2 0 0 1 0 4h-1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    key: 'usb',
    label: 'USB',
    sub: '5V Output',
    activeText: 'text-sky-300',
    activeBg: 'bg-sky-300',
    icon: (
      <>
        <path d="M12 3v10m0 0l-3-3m3 3l3-3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 21h8" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  {
    key: 'phone',
    label: 'Phone',
    sub: 'Charging',
    activeText: 'text-violet-300',
    activeBg: 'bg-violet-300',
    icon: (
      <>
        <path
          d="M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M11 18h2" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
] as const;

export function EnergyFlowBanner({ flowing }: Props) {
  return (
    <div className="max-w-[1400px] mx-auto px-4 mt-3">
      {/* Section heading — matches all other Dashboard section headings */}
      <h2 className="text-xs font-bold uppercase tracking-widest text-rematter-orange mb-2">
        Energy Flow
      </h2>

      <div
        className={[
          'rounded-2xl border backdrop-blur-sm px-5 py-4',
          'shadow-[0_10px_25px_rgba(0,0,0,0.18)]',
          flowing
            ? 'bg-emerald-400/10 border-emerald-200/30'
            : 'bg-white/10 border-white/15',
        ].join(' ')}
      >
        {/* Top row: title + status pill */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-extrabold uppercase tracking-widest text-white/70">
            Heat → Generator → Battery → USB → Phone
          </p>
          <span
            className={[
              'inline-flex items-center gap-2 rounded-full border px-3 py-1',
              'text-xs font-bold uppercase tracking-wider',
              flowing
                ? 'bg-emerald-400/15 border-emerald-200/30 text-emerald-50'
                : 'bg-white/10 border-white/15 text-white/60',
            ].join(' ')}
          >
            {flowing ? 'Flowing' : 'Idle'}
            <span
              className={[
                'h-2 w-2 rounded-full',
                flowing ? 'bg-emerald-300 animate-pulse' : 'bg-white/35',
              ].join(' ')}
            />
          </span>
        </div>

        {/* Steps row */}
        <div className="flex items-center justify-between gap-1">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center gap-1 flex-1 min-w-0">
              {/* Step node */}
              <div className="flex flex-col items-center flex-1 min-w-0">
                <svg
                  className={['h-6 w-6 shrink-0', flowing ? s.activeText : 'text-white/40'].join(' ')}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  {s.icon}
                </svg>
                <p
                  className={[
                    'mt-1 text-[11px] font-extrabold uppercase tracking-widest truncate',
                    flowing ? 'text-white' : 'text-white/50',
                  ].join(' ')}
                >
                  {s.label}
                </p>
                <p
                  className={[
                    'text-[10px] truncate hidden sm:block',
                    flowing ? 'text-white/55' : 'text-white/30',
                  ].join(' ')}
                >
                  {s.sub}
                </p>
              </div>

              {/* Arrow between steps */}
              {i < steps.length - 1 && (
                <svg
                  className={['h-4 w-4 shrink-0', flowing ? 'text-white/60' : 'text-white/20'].join(' ')}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </div>
          ))}
        </div>

        {/* Animated energy bar */}
        <div className="mt-4 relative h-2 rounded-full bg-white/10 overflow-hidden border border-white/10">
          {flowing && (
            <div className="energy-banner-sweep absolute top-0 left-0 h-full w-[30%] rounded-full" />
          )}
          {/* Stage dots */}
          <div className="absolute inset-0 flex items-center justify-between px-[10%]">
            {steps.map((s) => (
              <span
                key={s.key}
                className={['h-1.5 w-1.5 rounded-full', flowing ? s.activeBg : 'bg-white/25'].join(' ')}
              />
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes energyBannerSlide {
          0%   { transform: translateX(-45%); }
          100% { transform: translateX(420%); }
        }
        .energy-banner-sweep {
          background: linear-gradient(
            90deg,
            rgba(226, 125, 60, 0) 0%,
            rgba(226, 125, 60, 0.9) 40%,
            rgba(226, 125, 60, 0.9) 60%,
            rgba(226, 125, 60, 0) 100%
          );
          animation: energyBannerSlide 2200ms linear infinite;
          filter: drop-shadow(0 0 8px rgba(226, 125, 60, 0.4));
        }
      `}</style>
    </div>
  );
}
