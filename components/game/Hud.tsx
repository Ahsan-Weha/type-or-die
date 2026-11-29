"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { HudSnapshot, ModeId } from "@/lib/game/types";

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function Heart({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 sm:h-6 sm:w-6 ${full ? "drop-shadow-[0_0_6px_rgba(255,46,85,0.8)]" : ""}`} aria-hidden="true">
      <path
        d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z"
        fill={full ? "#ff2e55" : "rgba(255,255,255,0.08)"}
        stroke={full ? "#12071f" : "rgba(255,255,255,0.25)"}
        strokeWidth="1.6"
      />
      {full && <path d="M7 8.5c.8-1.3 2-1.6 3-1.2" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" fill="none" />}
    </svg>
  );
}

function EffectChip({ label, frac, color }: { label: string; frac: number; color: string }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="glass overflow-hidden rounded-xl px-2.5 py-1"
    >
      <div className="font-display text-[10px] tracking-wider sm:text-xs" style={{ color }}>
        {label}
      </div>
      <div className="mt-0.5 h-1 w-16 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full" style={{ width: `${frac * 100}%`, background: color }} />
      </div>
    </motion.div>
  );
}

export function Hud({
  hud,
  mode,
  onPause,
  canPause,
  bestWpm,
}: {
  hud: HudSnapshot;
  mode: ModeId;
  onPause: () => void;
  canPause: boolean;
  bestWpm: number;
}) {
  const beatingBest = bestWpm > 0 && hud.elapsed > 10000 && hud.wpm > bestWpm;
  const timeAttack = mode === "timeattack";
  const lowTime = timeAttack && hud.timeLeft <= 5000;
  const effects = [
    hud.slowmo > 0 && { key: "slowmo", label: "SLOW-MO", frac: hud.slowmo, color: "#6fe7ff" },
    hud.double > 0 && { key: "double", label: "2X SCORE", frac: hud.double, color: "#ffb340" },
    hud.gold > 0 && { key: "gold", label: "GOLD RUSH 3X", frac: hud.gold, color: "#ffd27a" },
    hud.surge > 0 && { key: "surge", label: "POWER SURGE", frac: hud.surge, color: "#ff2e55" },
  ].filter(Boolean) as { key: string; label: string; frac: number; color: string }[];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        {/* Left: health & level */}
        <div className="glass rounded-2xl px-3 py-2 sm:px-4">
          {timeAttack ? (
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">No hearts · hits cost 3s</div>
          ) : (
            <div className="flex items-center gap-0.5" role="img" aria-label={`${hud.health} of ${hud.maxHealth} hearts`}>
              {Array.from({ length: hud.maxHealth }, (_, i) => (
                <Heart key={i} full={i < hud.health} />
              ))}
              {hud.shield > 0 && (
                <span className="ml-1 rounded-md bg-lime/20 px-1.5 font-display text-xs text-lime" aria-label={`${hud.shield} shield`}>
                  🛡{hud.shield > 1 ? hud.shield : ""}
                </span>
              )}
            </div>
          )}
          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest sm:text-xs">
            <span className="rounded bg-neon/20 px-1.5 py-0.5 text-neon-soft">LVL {hud.level}</span>
            {mode === "boss" && (
              <span className="text-fog">
                Bosses {hud.bossesDefeated}/{hud.bossTotal}
              </span>
            )}
          </div>
        </div>

        {/* Center: score & combo */}
        <div className="flex flex-col items-center">
          <div className="glass flex items-center gap-2 rounded-2xl px-4 py-1.5 sm:px-6 sm:py-2">
            <span className="font-display text-xl tabular-nums text-ink sm:text-3xl" aria-label={`Score ${hud.score}`}>
              {hud.score.toLocaleString()}
            </span>
            <AnimatePresence mode="popLayout">
              {hud.multiplier > 1 && (
                <motion.span
                  key={hud.multiplier}
                  initial={{ scale: 1.8, rotate: -12, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="rounded-lg bg-gradient-to-b from-amber to-orange px-1.5 font-display text-sm text-[#1a0612] sm:text-base"
                >
                  x{hud.multiplier}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {hud.combo >= 2 && (
              <motion.div
                key="combo"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-1 font-display text-xs text-amber [text-shadow:0_0_12px_rgba(255,122,26,0.8)] sm:text-sm"
              >
                <motion.span key={hud.combo} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="inline-block">
                  {hud.combo}
                </motion.span>{" "}
                COMBO
              </motion.div>
            )}
          </AnimatePresence>
          {hud.bossName && (
            <div className="glass mt-2 w-[min(70vw,22rem)] rounded-xl px-3 py-1.5">
              <div className="flex justify-between font-display text-[10px] tracking-wider text-blood sm:text-xs">
                <span>{hud.bossName}</span>
                <span>
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="mt-1 flex gap-1">
                {Array.from({ length: hud.bossMaxHp }, (_, i) => (
                  <div key={i} className={`h-2 flex-1 rounded-full ${i < hud.bossHp ? "bg-blood shadow-[0_0_8px_rgba(255,46,85,0.8)]" : "bg-white/10"}`} />
                ))}
              </div>
            </div>
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            <AnimatePresence>
              {effects.map((e) => (
                <EffectChip key={e.key} label={e.label} frac={e.frac} color={e.color} />
              ))}
            </AnimatePresence>
          </div>
        </div>

        {/* Right: time, wpm, pause */}
        <div className="flex items-start gap-2">
          <div className="glass rounded-2xl px-3 py-2 text-right sm:px-4">
            <div
              className={`font-display tabular-nums ${lowTime ? "animate-pulse text-blood" : "text-ink"} text-lg sm:text-2xl`}
              aria-label={timeAttack ? "Time left" : "Time survived"}
            >
              {fmtClock(timeAttack ? hud.timeLeft + 999 : hud.elapsed)}
            </div>
            <div className="flex justify-end gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-fog sm:text-xs">
              <span className={beatingBest ? "text-lime" : ""} title={bestWpm ? `Your best: ${bestWpm} WPM` : undefined}>
                <span className={beatingBest ? "text-lime" : "text-ink"}>{hud.wpm}</span> wpm
                {bestWpm > 0 && (
                  <span className="hidden sm:inline">{beatingBest ? " ▲ new best" : ` / ${bestWpm}`}</span>
                )}
              </span>
              <span className="hidden sm:inline">
                <span className="text-ink">{hud.accuracy}</span>%
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onPause}
            disabled={!canPause}
            aria-label="Pause (Esc)"
            className="glass pointer-events-auto grid h-11 w-11 place-items-center rounded-2xl text-ink transition hover:text-white disabled:opacity-40 sm:h-12 sm:w-12"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1.2" />
              <rect x="14" y="5" width="4" height="14" rx="1.2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
