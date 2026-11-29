"use client";

import { MONSTERS, POWERUPS } from "@/lib/game/monsters";
import type { MonsterKind, PowerUpKind } from "@/lib/game/types";

export interface TypingView {
  word: string;
  typed: number;
  kind: MonsterKind | null;
  powerUp?: PowerUpKind;
  locked: boolean;
  wrong: boolean;
  wrongId: number;
  wrongChar: string;
  boss: boolean;
}

export const EMPTY_TYPING: TypingView = { word: "", typed: 0, kind: null, locked: false, wrong: false, wrongId: 0, wrongChar: "", boss: false };

export function TypingBar({ view, compact }: { view: TypingView; compact: boolean }) {
  const wrong = view.wrong;
  const name = view.kind
    ? view.kind === "powerup"
      ? `${POWERUPS[view.powerUp ?? "double"].label} power-up`
      : view.boss
        ? "BOSS"
        : MONSTERS[view.kind].name
    : null;
  const size = view.word.length > 28 ? "text-base sm:text-2xl" : view.word.length > 16 ? "text-xl sm:text-3xl" : "text-2xl sm:text-4xl";

  return (
    <div className={`relative z-20 border-t border-white/5 bg-night/90 px-3 backdrop-blur-xl ${compact ? "py-2" : "py-3 sm:py-4"}`}>
      <div className="mx-auto flex max-w-5xl items-center gap-3 sm:gap-6">
        <div className="hidden w-32 shrink-0 sm:block">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">{view.locked ? "Locked on" : "Target"}</div>
          <div className="truncate font-display text-sm text-orange">{name ?? "—"}</div>
        </div>

        <div
          key={wrong ? view.wrongId : "ok"}
          className={`flex min-h-[2.75rem] flex-1 items-center justify-center rounded-2xl border px-3 py-1.5 transition-colors sm:min-h-[3.75rem] ${
            wrong ? "animate-shake border-blood/70 bg-blood/10" : view.locked ? "border-orange/50 bg-orange/[0.06]" : "border-white/10 bg-black/30"
          }`}
          aria-live="polite"
          aria-label={view.word ? `Type: ${view.word}. ${view.typed} of ${view.word.length} letters typed.` : "No target"}
        >
          {view.word ? (
            <div className={`font-mono font-bold tracking-wide ${size} flex flex-wrap justify-center`}>
              {view.word.split("").map((ch, i) => {
                const typed = i < view.typed;
                const next = i === view.typed;
                return (
                  <span
                    key={i}
                    className={`relative ${
                      typed ? "text-orange [text-shadow:0_0_14px_rgba(255,122,26,0.7)]" : next ? (wrong ? "text-blood" : "text-white") : "text-mist/70"
                    }`}
                  >
                    {ch === " " ? <span className={typed ? "opacity-60" : "opacity-35"}>·</span> : ch}
                    {next && <span className="absolute inset-x-0 -bottom-1 h-[3px] animate-pulse rounded bg-amber" />}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="font-mono text-sm text-fog">Waiting for something to type at…</span>
          )}
        </div>

        <div className="hidden w-40 shrink-0 text-right font-mono text-[10px] leading-relaxed text-fog md:block">
          {wrong && view.wrongChar ? (
            <span className="text-blood">
              pressed &ldquo;{view.wrongChar === " " ? "space" : view.wrongChar}&rdquo;
            </span>
          ) : (
            <>
              <kbd className="text-mist">⌫</kbd> switch target
              <br />
              <kbd className="text-mist">Esc</kbd> pause
            </>
          )}
        </div>
      </div>
    </div>
  );
}
