import { nextTier, tierFor, tierProgress } from "@/lib/achievements";

/** Current WPM rank with a progress bar toward the next rank. */
export function SpeedRank({ wpm, compact = false }: { wpm: number; compact?: boolean }) {
  const tier = tierFor(wpm);
  const next = nextTier(wpm);
  const pct = Math.round(tierProgress(wpm) * 100);
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className={compact ? "text-2xl" : "text-4xl"} aria-hidden="true">
          {tier.icon}
        </span>
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">Speed rank</div>
          <div className={`font-display leading-tight text-amber ${compact ? "text-base" : "text-xl"}`}>{tier.name}</div>
          {!compact && <div className="text-xs text-mist">{tier.blurb}</div>}
        </div>
      </div>
      <div className="mt-3">
        <div
          className="h-2.5 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label={next ? `Progress to ${next.name}` : "Top rank reached"}
        >
          <div className="h-full rounded-full bg-gradient-to-r from-orange to-amber" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] text-fog">
          <span>{tier.min} WPM</span>
          {next ? (
            <span>
              <span className="font-bold text-ink">{next.min - wpm} WPM</span> to {next.icon} {next.name}
            </span>
          ) : (
            <span className="font-bold text-amber">Maxed out. Legend.</span>
          )}
        </div>
      </div>
    </div>
  );
}
