"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { SpeedRank } from "@/components/ui/SpeedRank";
import { ACHIEVEMENTS, nextTier, tierFor, WPM_TIERS } from "@/lib/achievements";
import { MODES } from "@/lib/game/modes";
import { averageWpm, type Records, type RunSummary } from "@/lib/storage";

const LINE = "#ff7a1a";
const SURFACE = "#120a20";

function niceMax(v: number) {
  return Math.max(40, Math.ceil((v + 5) / 20) * 20);
}

/** Single-series line chart of WPM per run, with best and next-goal reference lines. */
function WpmChart({ runs, best, goal }: { runs: RunSummary[]; best: number; goal: number | null }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [height, setHeight] = useState(230);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      setWidth(Math.max(260, Math.round(e.contentRect.width)));
      setHeight(Math.max(230, Math.min(380, Math.round(e.contentRect.height))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = { l: 34, r: 14, t: 16, b: 26 };
  const iw = width - pad.l - pad.r;
  const ih = height - pad.t - pad.b;
  const maxY = niceMax(Math.max(best, goal ?? 0, ...runs.map((r) => r.wpm)));
  const x = (i: number) => pad.l + (runs.length <= 1 ? iw / 2 : (i / (runs.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / maxY) * ih;
  const ticks = Array.from({ length: maxY / 20 + 1 }, (_, i) => i * 20);
  const path = runs.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r.wpm).toFixed(1)}`).join(" ");
  const area = runs.length > 1 ? `${path} L${x(runs.length - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";
  const h = hover !== null ? runs[hover] : null;
  const colW = runs.length > 1 ? iw / (runs.length - 1) : iw;

  return (
    <div ref={wrapRef} className="relative h-full min-h-[230px] w-full">
      <svg width={width} height={height} className="absolute inset-0 block" role="img" aria-label={`Line chart of words per minute over your last ${runs.length} runs. Best ${best} WPM.`}>
        <defs>
          <linearGradient id="wpm-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={LINE} stopOpacity="0.22" />
            <stop offset="1" stopColor={LINE} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* recessive grid + axis labels */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(212,163,255,0.08)" strokeWidth={1} />
            <text x={pad.l - 8} y={y(t)} fill="#8576a3" fontSize={10} textAnchor="end" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">
              {t}
            </text>
          </g>
        ))}
        {/* reference lines */}
        {goal !== null && (
          <g>
            <line x1={pad.l} x2={width - pad.r} y1={y(goal)} y2={y(goal)} stroke="#8576a3" strokeWidth={1} strokeDasharray="2 4" />
            <text x={width - pad.r} y={y(goal) - 6} fill="#b6a8d1" fontSize={10} textAnchor="end" fontFamily="JetBrains Mono, monospace">
              next rank {goal}
            </text>
          </g>
        )}
        {best > 0 && (
          <g>
            <line x1={pad.l} x2={width - pad.r} y1={y(best)} y2={y(best)} stroke="#f3ecff" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="6 4" />
            <text x={pad.l + 6} y={y(best) - 6} fill="#f3ecff" fontSize={10} fontFamily="JetBrains Mono, monospace">
              best {best}
            </text>
          </g>
        )}
        {area && <path d={area} fill="url(#wpm-area)" />}
        <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgba(243,236,255,0.25)" strokeWidth={1} />}
        {runs.map((r, i) => (
          <circle key={i} cx={x(i)} cy={y(r.wpm)} r={hover === i ? 5.5 : runs.length > 24 ? 0 : 3.5} fill={LINE} stroke={SURFACE} strokeWidth={2} />
        ))}
        {/* x labels: first and last run */}
        {runs.length > 0 && (
          <>
            <text x={x(0)} y={height - 8} fill="#8576a3" fontSize={10} textAnchor={runs.length > 1 ? "start" : "middle"} fontFamily="JetBrains Mono, monospace">
              {runs.length > 1 ? "older" : "run 1"}
            </text>
            {runs.length > 1 && (
              <text x={x(runs.length - 1)} y={height - 8} fill="#8576a3" fontSize={10} textAnchor="end" fontFamily="JetBrains Mono, monospace">
                latest
              </text>
            )}
          </>
        )}
        {/* hover hit targets (wider than the marks) */}
        {runs.map((_, i) => (
          <rect
            key={i}
            x={x(i) - colW / 2}
            y={pad.t}
            width={colW}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onTouchStart={() => setHover(i)}
          />
        ))}
      </svg>
      {h && hover !== null && (
        <div
          className="glass-strong pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs"
          style={{ left: Math.min(Math.max(x(hover) - 70, 0), width - 150), top: Math.max(0, y(h.wpm) - 78) }}
        >
          <div className="font-display text-base text-ink">{h.wpm} WPM</div>
          <div className="text-mist">
            {h.accuracy}% accuracy · {h.words} words
          </div>
          <div className="text-fog">
            {MODES[h.mode].name} · {h.date ? new Date(h.date).toLocaleDateString() : ""}
          </div>
        </div>
      )}
      {/* table view for screen readers */}
      <table className="sr-only">
        <caption>WPM per run</caption>
        <thead>
          <tr>
            <th>Run</th>
            <th>WPM</th>
            <th>Accuracy</th>
            <th>Mode</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((r, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              <td>{r.wpm}</td>
              <td>{r.accuracy}%</td>
              <td>{MODES[r.mode].name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export function SpeedProgress({ records }: { records: Records }) {
  const runs = records.history.slice(-30);
  const best = records.totals.bestWpm;
  const avg = averageWpm(records, 10);
  const last5 = runs.slice(-5);
  const prev5 = runs.slice(-10, -5);
  const mean = (a: RunSummary[]) => (a.length ? a.reduce((s, r) => s + r.wpm, 0) / a.length : 0);
  const trend = last5.length && prev5.length ? Math.round(mean(last5) - mean(prev5)) : null;
  const next = nextTier(best);
  const current = tierFor(best);
  const unlockedCount = ACHIEVEMENTS.filter((a) => records.achievements[a.id]).length;
  const sorted = [...ACHIEVEMENTS].sort((a, b) => Number(!!b.speed) - Number(!!a.speed));

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
        <motion.div {...fade} className="glass rounded-3xl p-6">
          <SpeedRank wpm={best} />
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {[
              { k: "Best WPM", v: best ? String(best) : "—" },
              { k: "Avg (10 runs)", v: avg ? String(avg) : "—" },
              { k: "Last run", v: runs.length ? String(runs[runs.length - 1].wpm) : "—" },
              {
                k: "Trend",
                v: trend === null ? "—" : `${trend >= 0 ? "▲" : "▼"} ${Math.abs(trend)}`,
                tone: trend === null ? "" : trend >= 0 ? "text-lime" : "text-blood",
              },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl border border-white/5 bg-black/25 px-3 py-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">{s.k}</div>
                <div className={`mt-1 font-display text-2xl tabular-nums ${s.tone || "text-ink"}`}>{s.v}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl border border-orange/20 bg-orange/[0.06] p-4">
            <div className="font-display text-sm text-orange">{next ? `Next target: ${next.min} WPM` : "You've reached the top rank"}</div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-mist">
              <li>• Accuracy first. Every typo resets your combo and costs you time.</li>
              <li>• Keep your eyes on the words, not on your keyboard.</li>
              <li>• Rest your fingers on the home row: ASDF and JKL;</li>
            </ul>
          </div>
        </motion.div>

        <motion.div {...fade} className="glass flex flex-col rounded-3xl p-6">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3 className="font-display text-lg text-ink">WPM per run</h3>
            <span className="text-xs text-fog">{runs.length ? `last ${runs.length} runs` : "no runs yet"}</span>
          </div>
          {runs.length ? (
            <div className="min-h-[230px] flex-1">
              <WpmChart runs={runs} best={best} goal={next?.min ?? null} />
            </div>
          ) : (
            <div className="grid h-[230px] place-items-center rounded-2xl border border-dashed border-white/10 text-center">
              <div>
                <div className="text-4xl" aria-hidden="true">
                  📈
                </div>
                <p className="mt-2 max-w-xs text-sm text-mist">Your typing speed chart starts with your first run. Every game adds a point.</p>
                <div className="mt-4">
                  <ButtonLink href="/play?mode=timeattack&start=1" size="sm">
                    Take a speed test
                  </ButtonLink>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Rank ladder */}
      <motion.div {...fade} className="glass rounded-3xl p-5">
        <h3 className="mb-4 font-display text-lg text-ink">Speed ranks</h3>
        <ol className="flex gap-2 overflow-x-auto pb-1" aria-label="WPM speed ranks">
          {WPM_TIERS.map((t) => {
            const reached = best >= t.min;
            const isCurrent = t === current && best > 0;
            const isNext = t === next;
            return (
              <li
                key={t.name}
                aria-current={isCurrent ? "step" : undefined}
                className={`relative min-w-[7.5rem] flex-1 rounded-2xl border px-3 py-3 text-center transition ${
                  isCurrent
                    ? "border-orange bg-orange/15 shadow-[0_0_0_1px_rgba(255,122,26,0.5),0_10px_30px_-12px_rgba(255,122,26,0.8)]"
                    : reached
                      ? "border-white/15 bg-white/[0.05]"
                      : "border-white/5 bg-black/20 opacity-60"
                }`}
              >
                {isNext && <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-neon px-2 font-mono text-[9px] font-bold uppercase text-white">next</span>}
                <div className="text-2xl" aria-hidden="true">
                  {reached ? t.icon : "🔒"}
                </div>
                <div className="mt-1 font-display text-[11px] leading-tight text-ink">{t.name}</div>
                <div className="font-mono text-[10px] text-fog">{t.min}+ WPM</div>
              </li>
            );
          })}
        </ol>
      </motion.div>

      {/* Achievements */}
      <motion.div {...fade} className="glass rounded-3xl p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-display text-lg text-ink">Achievements</h3>
          <span className="font-mono text-xs text-fog">
            <span className="font-bold text-amber">{unlockedCount}</span> / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((a) => {
            const got = !!records.achievements[a.id];
            return (
              <li
                key={a.id}
                className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${got ? "border-amber/35 bg-amber/[0.07]" : "border-white/5 bg-black/20"}`}
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl ${got ? "bg-amber/15" : "bg-white/5 grayscale"}`} aria-hidden="true">
                  {got ? a.icon : "🔒"}
                </span>
                <div className="min-w-0">
                  <div className={`flex items-center gap-2 font-display text-xs ${got ? "text-ink" : "text-mist"}`}>
                    {a.name}
                    {a.speed && <span className="rounded bg-orange/20 px-1.5 font-mono text-[9px] text-orange">SPEED</span>}
                  </div>
                  <div className="text-xs text-fog">{a.desc}</div>
                </div>
                <span className="sr-only">{got ? "Unlocked" : "Locked"}</span>
              </li>
            );
          })}
        </ul>
      </motion.div>
    </div>
  );
}
