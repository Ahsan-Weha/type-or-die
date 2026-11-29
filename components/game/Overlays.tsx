"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { MonsterPortrait } from "@/components/MonsterPortrait";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { SettingsPanel } from "@/components/ui/SettingsModal";
import { DIFFICULTIES, MODE_ORDER, MODES } from "@/lib/game/modes";
import type { Banner, Difficulty, GameResult, HudSnapshot, ModeId } from "@/lib/game/types";
import { fmtClock } from "./Hud";
import { SpeedRank } from "@/components/ui/SpeedRank";
import { nextTier, type Achievement } from "@/lib/achievements";

export interface SpeedOutcome {
  prevBestWpm: number;
  bestWpm: number;
  newWpmRecord: boolean;
  avgWpm: number;
  counted: boolean;
  unlocked: Achievement[];
}

const overlay = "absolute inset-0 z-40 flex items-center justify-center overflow-y-auto bg-void/55 p-3 backdrop-blur-md sm:p-6";
const card = "glass-strong w-full rounded-3xl p-5 sm:p-8";

// ───────────────────────────── Pre-game menu ─────────────────────────────

export function PreGameMenu({
  mode,
  difficulty,
  duration,
  best,
  bestWpm,
  onMode,
  onDifficulty,
  onDuration,
  onStart,
}: {
  mode: ModeId;
  difficulty: Difficulty;
  duration: 30 | 60;
  best: GameResult | undefined;
  bestWpm: number;
  onMode: (m: ModeId) => void;
  onDifficulty: (d: Difficulty) => void;
  onDuration: (d: 30 | 60) => void;
  onStart: () => void;
}) {
  const m = MODES[mode];
  return (
    <motion.div className={overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className={`${card} max-w-3xl`}
        initial={{ y: 30, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        role="dialog"
        aria-modal="true"
        aria-label="Choose a game mode"
      >
        <div className="flex items-center justify-between gap-3">
          <Logo size="sm" />
          <Link href="/" className="rounded-xl px-3 py-2 text-sm font-semibold text-mist hover:bg-white/5 hover:text-white">
            ← Home
          </Link>
        </div>

        <h1 className="mt-5 font-display text-2xl text-ink sm:text-3xl">Choose your fate</h1>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Game mode">
          {MODE_ORDER.map((id, i) => {
            const active = id === mode;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onMode(id)}
                className={`group relative flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                  active ? "border-orange bg-orange/10 shadow-[0_0_0_1px_rgba(255,122,26,0.6),0_10px_30px_-12px_rgba(255,122,26,0.8)]" : "border-white/10 bg-white/[0.03] hover:border-white/25"
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {MODES[id].icon}
                </span>
                <span className="mt-1 font-display text-sm text-ink">{MODES[id].name}</span>
                <span className="text-[11px] text-fog">{MODES[id].short}</span>
                <span className="absolute right-2 top-2 font-mono text-[10px] text-fog">{i + 1}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="flex items-center gap-4">
            <MonsterPortrait kind={m.preview} label={`${m.name} monster`} pose="attack" className="h-24 w-24 shrink-0" />
            <div>
              <p className="text-sm leading-relaxed text-mist">{m.description}</p>
              <p className="mt-2 text-xs text-fog">
                Personal best: <span className="font-mono font-bold text-amber">{best ? best.score.toLocaleString() : "none yet"}</span>
              </p>
              {bestWpm > 0 ? (
                <p className="mt-1 text-xs text-fog">
                  Best speed: <span className="font-mono font-bold text-ink">{bestWpm} WPM</span>
                  {nextTier(bestWpm) ? (
                    <>
                      {" "}· next goal <span className="font-mono font-bold text-orange">{nextTier(bestWpm)!.min} WPM</span> ({nextTier(bestWpm)!.name})
                    </>
                  ) : null}
                </p>
              ) : (
                <p className="mt-1 text-xs text-fog">Finish a run to set your first WPM record.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap gap-4">
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-fog">Difficulty</div>
              <div className="flex rounded-xl border border-white/10 bg-black/30 p-1" role="radiogroup" aria-label="Difficulty">
                {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="radio"
                    aria-checked={difficulty === d}
                    onClick={() => onDifficulty(d)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold sm:text-sm ${difficulty === d ? "bg-orange text-[#1a0612]" : "text-mist hover:text-white"}`}
                  >
                    {DIFFICULTIES[d].name}
                  </button>
                ))}
              </div>
            </div>
            {mode === "timeattack" && (
              <div>
                <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-fog">Clock</div>
                <div className="flex rounded-xl border border-white/10 bg-black/30 p-1" role="radiogroup" aria-label="Time Attack length">
                  {([30, 60] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={duration === d}
                      onClick={() => onDuration(d)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold sm:text-sm ${duration === d ? "bg-ice text-[#06202a]" : "text-mist hover:text-white"}`}
                    >
                      {d}s
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Button size="lg" onClick={onStart} className="w-full sm:w-auto" autoFocus>
            ▶ START <span className="hidden font-mono text-xs opacity-70 sm:inline">ENTER</span>
          </Button>
        </div>
        <p className="mt-4 hidden text-center text-xs text-fog sm:block">
          Just type. The closest monster is auto-targeted · <kbd className="text-mist">⌫</kbd> switch target · <kbd className="text-mist">Esc</kbd> pause · <kbd className="text-mist">1-4</kbd> pick mode
        </p>
      </motion.div>
    </motion.div>
  );
}

// ───────────────────────────── Countdown ─────────────────────────────

export function Countdown({ value }: { value: number }) {
  const label = value > 0 ? String(value) : "TYPE!";
  return (
    <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={label}
          initial={{ scale: 2.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 18 }}
          className={`font-display ${value > 0 ? "text-[8rem] text-ink sm:text-[11rem]" : "text-logo text-7xl sm:text-9xl"} [text-shadow:0_0_40px_rgba(255,122,26,0.6)]`}
          aria-live="assertive"
        >
          {label}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ───────────────────────────── Banners ─────────────────────────────

const TONE: Record<Banner["tone"], string> = {
  orange: "border-orange/60 text-orange",
  neon: "border-neon/60 text-neon-soft",
  red: "border-blood/70 text-blood",
  lime: "border-lime/60 text-lime",
  ice: "border-ice/60 text-ice",
};

export function Banners({ banners }: { banners: Banner[] }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col-reverse items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {banners.map((b) => (
          <motion.div
            key={b.id}
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 26 }}
            className={`glass-strong flex items-center gap-3 rounded-2xl border-2 px-4 py-2 ${TONE[b.tone]}`}
          >
            <span className="text-2xl" aria-hidden="true">
              {b.icon}
            </span>
            <div>
              <div className="font-display text-base leading-tight sm:text-xl">{b.title}</div>
              <div className="text-xs font-semibold text-ink/80 sm:text-sm">{b.sub}</div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ───────────────────────────── Pause ─────────────────────────────

export function PauseMenu({
  hud,
  onResume,
  onRestart,
  onQuit,
}: {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}) {
  const [showSettings, setShowSettings] = useState(false);
  return (
    <motion.div className={overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className={`${card} max-w-md`}
        initial={{ scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-label="Paused"
      >
        {showSettings ? (
          <>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">Settings</h2>
              <Button size="sm" variant="secondary" onClick={() => setShowSettings(false)}>
                ← Back
              </Button>
            </div>
            <div className="max-h-[60dvh] overflow-y-auto pr-1">
              <SettingsPanel />
            </div>
          </>
        ) : (
          <>
            <h2 className="text-center font-display text-4xl text-ink">PAUSED</h2>
            <p className="mt-1 text-center text-sm text-mist">The monsters are politely waiting. For now.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[
                ["Score", hud.score.toLocaleString()],
                ["WPM", String(hud.wpm)],
                ["Accuracy", `${hud.accuracy}%`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/5 bg-black/25 py-2">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-fog">{k}</div>
                  <div className="font-display text-lg text-ink">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button size="lg" onClick={onResume} autoFocus>
                ▶ Resume <span className="font-mono text-xs opacity-60">ESC</span>
              </Button>
              <Button size="md" variant="secondary" onClick={onRestart}>
                ↻ Restart <span className="font-mono text-xs opacity-60">R</span>
              </Button>
              <Button size="md" variant="secondary" onClick={() => setShowSettings(true)}>
                ⚙ Settings
              </Button>
              <Button size="md" variant="ghost" onClick={onQuit}>
                Quit to menu <span className="font-mono text-xs opacity-60">Q</span>
              </Button>
            </div>
            <p className="mt-4 text-center text-xs text-fog">
              <kbd className="text-mist">M</kbd> mute
            </p>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

// ───────────────────────────── Results ─────────────────────────────

export function ResultsScreen({
  result,
  best,
  newBest,
  deathMessage,
  killerLine,
  onPlayAgain,
  onMenu,
  onShare,
  shareState,
  speed,
}: {
  speed: SpeedOutcome;
  result: GameResult;
  best: GameResult | null;
  newBest: boolean;
  deathMessage: string;
  killerLine: string;
  onPlayAgain: () => void;
  onMenu: () => void;
  onShare: () => void;
  shareState: "idle" | "copied" | "shared" | "error";
}) {
  const stats: [string, string, string?][] = [
    ["Best WPM", String(speed.bestWpm || result.wpm)],
    ["Accuracy", `${result.accuracy}%`],
    ["Words", String(result.words)],
    [result.mode === "timeattack" ? "Time" : "Survived", fmtClock(result.survivalMs)],
    ["Best combo", `${result.maxCombo}x`],
    [result.mode === "boss" ? "Bosses" : "Level", result.mode === "boss" ? `${result.bossesDefeated}/3` : String(result.level)],
  ];
  return (
    <motion.div className={overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className={`${card} relative max-w-2xl overflow-hidden`}
        initial={{ scale: 0.85, y: 40, rotate: -1 }}
        animate={{ scale: 1, y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="results-title"
      >
        <div
          className={`pointer-events-none absolute -top-32 left-1/2 h-64 w-[140%] -translate-x-1/2 rounded-full blur-3xl ${result.victory ? "bg-lime/20" : "bg-blood/25"}`}
          aria-hidden="true"
        />
        <div className="relative text-center">
          <div className="text-5xl" aria-hidden="true">
            {result.victory ? "🏆" : "💀"}
          </div>
          <h2 id="results-title" className={`mt-2 font-display text-4xl sm:text-6xl ${result.victory ? "text-lime [text-shadow:0_0_30px_rgba(141,255,107,0.5)]" : "text-logo"}`}>
            {result.victory ? "VICTORY!" : "YOU GOT EATEN"}
          </h2>
          <p className="mt-3 font-display text-base text-ink sm:text-xl">{deathMessage}</p>
          {killerLine && <p className="mt-1 text-sm text-mist">{killerLine}</p>}
        </div>

        <div className="relative mt-6 flex flex-col items-center">
          <div className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-fog">Final score</div>
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.25, type: "spring", stiffness: 300, damping: 14 }}
            className="font-display text-6xl tabular-nums text-amber [text-shadow:0_0_30px_rgba(255,179,64,0.5)] sm:text-7xl"
          >
            {result.score.toLocaleString()}
          </motion.div>
          {newBest ? (
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: -3 }}
              transition={{ delay: 0.5, type: "spring", stiffness: 400, damping: 12 }}
              className="mt-2 rounded-full bg-gradient-to-r from-orange to-blood px-4 py-1 font-display text-sm text-white shadow-[0_8px_30px_-6px_rgba(255,46,85,0.8)]"
            >
              ★ NEW PERSONAL BEST ★
            </motion.div>
          ) : (
            <div className="mt-2 text-sm text-fog">
              Personal best: <span className="font-mono font-bold text-ink">{best ? best.score.toLocaleString() : "—"}</span>
            </div>
          )}
        </div>

        <SpeedPanel result={result} speed={speed} />

        <div className="relative mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {stats.map(([k, v], i) => (
            <motion.div
              key={k}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + i * 0.05 }}
              className="rounded-2xl border border-white/5 bg-black/25 px-2 py-3 text-center"
            >
              <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-fog">{k}</div>
              <div className="mt-1 font-display text-lg text-ink sm:text-xl">{v}</div>
            </motion.div>
          ))}
        </div>

        <div className="relative mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Button size="lg" onClick={onPlayAgain} autoFocus>
            ↻ PLAY AGAIN <span className="hidden font-mono text-xs opacity-70 sm:inline">ENTER</span>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={(e) => {
              // mouse clicks give focus back to the page so Enter still means "play again"
              if (e.detail > 0) e.currentTarget.blur();
              onShare();
            }}
          >
            {shareState === "copied" ? "✓ Copied!" : shareState === "shared" ? "✓ Shared!" : shareState === "error" ? "Couldn't share" : "↗ SHARE SCORE"}
          </Button>
        </div>
        <div className="relative mt-3 flex justify-center gap-2">
          <Button size="sm" variant="ghost" onClick={onMenu}>
            Change mode
          </Button>
          <Link href="/" className="inline-flex h-9 items-center rounded-2xl px-3.5 font-display text-xs tracking-wide text-mist hover:bg-white/5 hover:text-white">
            Home
          </Link>
        </div>
        <p className="relative mt-3 text-center text-[11px] text-fog">
          {MODES[result.mode].name} · {DIFFICULTIES[result.difficulty].name}
          {result.mode === "timeattack" ? ` · ${result.duration}s` : ""}
        </p>
      </motion.div>
    </motion.div>
  );
}

function SpeedPanel({ result, speed }: { result: GameResult; speed: SpeedOutcome }) {
  const gapToBest = speed.prevBestWpm - result.wpm;
  const vsAvg = speed.avgWpm ? result.wpm - speed.avgWpm : 0;
  const next = nextTier(speed.bestWpm || result.wpm);
  let headline: React.ReactNode;
  if (!speed.counted) {
    headline = <>Type at least 8 words in a run for it to count toward your speed record.</>;
  } else if (speed.newWpmRecord) {
    headline =
      speed.prevBestWpm > 0 ? (
        <>
          <span className="font-bold text-lime">New WPM record!</span> +{result.wpm - speed.prevBestWpm} over your old best of {speed.prevBestWpm}.
        </>
      ) : (
        <>
          <span className="font-bold text-lime">First speed record set.</span> Now beat it.
        </>
      );
  } else if (gapToBest === 0) {
    headline = <>You matched your best WPM. One more clean run and it&apos;s yours.</>;
  } else {
    headline = (
      <>
        <span className="font-bold text-ink">{gapToBest} WPM</span> away from your best of {speed.prevBestWpm}.
        {next && gapToBest <= 5 ? " So close." : ""}
      </>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="relative mt-6 grid gap-4 rounded-2xl border border-orange/25 bg-gradient-to-br from-orange/[0.08] to-transparent p-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6"
    >
      <div className="text-center sm:text-left">
        <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">Typing speed</div>
        <div className="flex items-baseline justify-center gap-1.5 sm:justify-start">
          <span className="font-display text-5xl tabular-nums text-ink">{result.wpm}</span>
          <span className="font-display text-lg text-mist">WPM</span>
        </div>
        {speed.avgWpm > 0 && speed.counted && (
          <div className={`text-xs font-semibold ${vsAvg >= 0 ? "text-lime" : "text-blood"}`}>
            {vsAvg >= 0 ? "▲" : "▼"} {Math.abs(vsAvg)} vs your recent average ({speed.avgWpm})
          </div>
        )}
      </div>
      <div>
        <p className="mb-3 text-sm text-mist">{headline}</p>
        <SpeedRank wpm={speed.bestWpm || result.wpm} compact />
      </div>
      {speed.unlocked.length > 0 && (
        <div className="sm:col-span-2">
          <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-amber">Achievements unlocked</div>
          <div className="flex flex-wrap gap-2">
            {speed.unlocked.map((a, i) => (
              <motion.span
                key={a.id}
                initial={{ scale: 0, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.6 + i * 0.12, type: "spring", stiffness: 400, damping: 15 }}
                className="flex items-center gap-2 rounded-xl border border-amber/40 bg-amber/10 px-3 py-1.5"
                title={a.desc}
              >
                <span aria-hidden="true">{a.icon}</span>
                <span className="font-display text-xs text-ink">{a.name}</span>
              </motion.span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
