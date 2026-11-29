"use client";

import { AnimatePresence } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { audio } from "@/lib/audio";
import { tierFor } from "@/lib/achievements";
import { GameEngine } from "@/lib/game/engine";
import { DEATH_MESSAGES, KILLER_LINES, VICTORY_MESSAGES } from "@/lib/game/monsters";
import { isModeId, MODES } from "@/lib/game/modes";
import { Renderer } from "@/lib/game/renderer";
import type { Banner, Difficulty, GameEvent, GameResult, HudSnapshot, ModeId } from "@/lib/game/types";
import { getRecords, prefersReducedMotion, saveResult, updateSettings, useRecords, useSettings } from "@/lib/storage";
import { Hud } from "./Hud";
import { Banners, Countdown, PauseMenu, PreGameMenu, ResultsScreen, type SpeedOutcome } from "./Overlays";
import { EMPTY_TYPING, TypingBar, type TypingView } from "./TypingBar";
import { VirtualKeyboard } from "./VirtualKeyboard";

type UiPhase = "menu" | "countdown" | "playing" | "paused" | "results";

interface ResultState {
  result: GameResult;
  newBest: boolean;
  best: GameResult | null;
  deathMessage: string;
  killerLine: string;
  speed: SpeedOutcome;
}

const EMPTY_HUD: HudSnapshot = {
  score: 0,
  health: 5,
  maxHealth: 5,
  shield: 0,
  combo: 0,
  multiplier: 1,
  level: 1,
  wpm: 0,
  accuracy: 100,
  elapsed: 0,
  timeLeft: 60000,
  slowmo: 0,
  double: 0,
  surge: 0,
  gold: 0,
  bossHp: 0,
  bossMaxHp: 0,
  bossName: null,
  bossesDefeated: 0,
  bossTotal: 3,
};

const LEVEL_LINES = [
  "Monsters are getting braver.",
  "They brought friends.",
  "Words are getting longer. Sorry.",
  "Your keyboard is sweating.",
  "Things are about to get spicy.",
  "Nobody said this would be fair.",
];

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

export function GameScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const settings = useSettings();
  const records = useRecords();
  const reduced = prefersReducedMotion(settings);

  const paramMode = params.get("mode");
  const [mode, setModeState] = useState<ModeId>(isModeId(paramMode) ? paramMode : "survival");
  const [phase, setPhaseState] = useState<UiPhase>("menu");
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState<HudSnapshot>(EMPTY_HUD);
  const [typing, setTyping] = useState<TypingView>(EMPTY_TYPING);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [result, setResult] = useState<ResultState | null>(null);
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared" | "error">("idle");
  const [ending, setEnding] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [systemKb, setSystemKb] = useState(false);

  const phaseRef = useRef<UiPhase>("menu");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wrongIdRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const setPhase = useCallback((p: UiPhase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  };

  // ───────────────────────────── Engine events ─────────────────────────────

  const finishGame = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const r = eng.result();
    const prevBest = getRecords().best[r.mode] ?? null;
    const outcome = saveResult(r, settings.playerName.trim() || "YOU");
    const { newBest } = outcome;
    const speed: SpeedOutcome = {
      prevBestWpm: outcome.prevBestWpm,
      bestWpm: getRecords().totals.bestWpm,
      newWpmRecord: outcome.newWpmRecord,
      avgWpm: outcome.avgWpm,
      counted: r.words >= 8,
      unlocked: outcome.unlocked,
    };
    if (outcome.newWpmRecord || outcome.unlocked.length) later(() => audio.play("levelup"), 900);
    let deathMessage: string;
    let killerLine = "";
    if (r.victory) {
      deathMessage = pick(VICTORY_MESSAGES);
      killerLine =
        r.mode === "timeattack"
          ? `${r.words} words in ${r.duration} seconds. The clock fears you.`
          : r.mode === "boss"
            ? "All three bosses deleted. Nobody is safe from your fingers."
            : "";
    } else {
      deathMessage = pick(DEATH_MESSAGES);
      if (r.deathBy && r.deathBy !== "powerup") killerLine = pick(KILLER_LINES[r.deathBy]);
    }
    setResult({ result: r, newBest, best: newBest ? r : prevBest, deathMessage, killerLine, speed });
    setShareState("idle");
    setPhase("results");
    audio.stopMusic();
  }, [settings.playerName, setPhase]);

  const finishRef = useRef(finishGame);
  finishRef.current = finishGame;

  const pushBanner = useCallback((b: Banner) => {
    setBanners((prev) => [...prev.slice(-1), b]);
    timersRef.current.push(
      setTimeout(() => setBanners((prev) => prev.filter((x) => x.id !== b.id)), 2400),
    );
  }, []);

  const onEvent = useCallback(
    (e: GameEvent) => {
      const vibrate = (ms: number) => {
        if (typeof navigator !== "undefined" && navigator.vibrate && window.matchMedia("(pointer: coarse)").matches) navigator.vibrate(ms);
      };
      switch (e.type) {
        case "type":
          audio.play("type", e.combo);
          break;
        case "mistake":
          audio.play("mistake");
          vibrate(25);
          break;
        case "kill":
          audio.play(e.crit ? "crit" : "kill");
          break;
        case "hit":
          audio.play("hit");
          vibrate(90);
          break;
        case "shieldBlock":
          audio.play("shield");
          break;
        case "levelUp":
          audio.play("levelup");
          audio.setIntensity(e.level);
          pushBanner({ id: -e.level, title: `LEVEL ${e.level}`, sub: pick(LEVEL_LINES), tone: "neon", icon: "⬆️" });
          break;
        case "powerup":
          audio.play("powerup");
          break;
        case "banner":
          if (e.banner.title !== "BOSS INCOMING") audio.play("banner");
          pushBanner(e.banner);
          break;
        case "spawn":
          if (e.boss) audio.play("boss");
          else if (e.kind === "chicken" && Math.random() < 0.35) audio.play("bawk");
          else if (e.kind === "zombie" && Math.random() < 0.25) audio.play("groan");
          break;
        case "bossHit":
          audio.play("bossHit");
          break;
        case "bossDefeat":
          audio.play("bossDefeat");
          break;
        case "combo":
          audio.play("combo");
          break;
        case "tick":
          audio.play("tick");
          break;
        case "dying":
          setEnding(true);
          audio.stopMusic();
          audio.play("gameover");
          break;
        case "victoryStart":
          setEnding(true);
          audio.stopMusic();
          audio.play("victory");
          break;
        case "end":
          finishRef.current();
          break;
      }
    },
    [pushBanner],
  );

  // ───────────────────────────── Actions ─────────────────────────────

  const startGame = useCallback(() => {
    clearTimers();
    audio.unlock();
    const eng = new GameEngine(
      { mode, difficulty: settings.difficulty, duration: settings.duration, reducedMotion: reduced },
      onEvent,
    );
    if (rendererRef.current) eng.setAspect(rendererRef.current.aspect);
    engineRef.current = eng;
    audio.setIntensity(1);
    setResult(null);
    setBanners([]);
    setEnding(false);
    setTyping(EMPTY_TYPING);
    setHud(eng.snapshot());
    setCount(3);
    setPhase("countdown");
    audio.play("countdown");
    later(() => {
      setCount(2);
      audio.play("countdown");
    }, 650);
    later(() => {
      setCount(1);
      audio.play("countdown");
    }, 1300);
    later(() => {
      setCount(0);
      audio.play("go");
    }, 1950);
    later(() => {
      if (phaseRef.current !== "countdown") return;
      setPhase("playing");
      audio.startMusic();
      if (systemKb) inputRef.current?.focus();
    }, 2400);
  }, [mode, settings.difficulty, settings.duration, reduced, onEvent, setPhase, systemKb]);

  const pause = useCallback(() => {
    const eng = engineRef.current;
    if (phaseRef.current !== "playing" || !eng || eng.state.phase !== "playing") return;
    setPhase("paused");
    audio.stopMusic();
    audio.play("pause");
  }, [setPhase]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    setPhase("playing");
    audio.startMusic();
    if (systemKb) inputRef.current?.focus();
  }, [setPhase, systemKb]);

  const quitToMenu = useCallback(() => {
    clearTimers();
    engineRef.current = null;
    audio.stopMusic();
    setEnding(false);
    setBanners([]);
    setPhase("menu");
  }, [setPhase]);

  const selectMode = useCallback(
    (m: ModeId) => {
      setModeState(m);
      router.replace(`/play?mode=${m}`, { scroll: false });
    },
    [router],
  );

  const share = useCallback(async () => {
    if (!result) return;
    const r = result.result;
    const rank = tierFor(Math.max(r.wpm, getRecords().totals.bestWpm));
    const text = `💀 TYPE OR DIE: ${rank.icon} ${rank.name} rank. I scored ${r.score.toLocaleString()} in ${MODES[r.mode].name} mode (${r.wpm} WPM, ${r.accuracy}% accuracy, ${r.maxCombo}x combo). Can you survive?`;
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "TYPE OR DIE 💀", text, url });
        setShareState("shared");
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareState("copied");
      }
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareState("copied");
      } catch {
        setShareState("error");
      }
    }
    later(() => setShareState("idle"), 2600);
  }, [result]);

  const typeChar = useCallback((ch: string) => {
    if (phaseRef.current !== "playing") return;
    engineRef.current?.typeChar(ch);
  }, []);

  const releaseTarget = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    engineRef.current?.releaseTarget();
  }, []);

  // Latest actions for the global key handler
  const actions = useRef({ startGame, pause, resume, quitToMenu, selectMode, typeChar, releaseTarget });
  actions.current = { startGame, pause, resume, quitToMenu, selectMode, typeChar, releaseTarget };

  // ───────────────────────────── Effects ─────────────────────────────

  // Lock the page so nothing scrolls while on the game screen
  useEffect(() => {
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow, html.style.overscrollBehavior];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
    return () => {
      html.style.overflow = prev[0];
      document.body.style.overflow = prev[1];
      html.style.overscrollBehavior = prev[2];
      clearTimers();
      audio.stopMusic();
    };
  }, []);

  // Auto-start when arriving with ?start=1
  useEffect(() => {
    if (params.get("start") === "1") {
      const t = setTimeout(() => actions.current.startGame(), 60);
      router.replace(`/play?mode=${isModeId(paramMode) ? paramMode : "survival"}`, { scroll: false });
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render loop (runs for the whole lifetime of the screen)
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let renderer: Renderer;
    try {
      renderer = new Renderer(canvas, { reducedMotion: reduced, screenShake: settings.screenShake });
    } catch {
      return;
    }
    rendererRef.current = renderer;
    const demo = new GameEngine({ mode: "survival", difficulty: "normal", duration: 60, demo: true, reducedMotion: reduced });

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      renderer.resize(r.width, r.height);
      demo.setAspect(renderer.aspect);
      engineRef.current?.setAspect(renderer.aspect);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    for (let i = 0; i < 40; i++) demo.update(33);
    if (process.env.NODE_ENV !== "production") {
      // Dev-only hook for automated play-testing
      (window as unknown as { __TOD?: unknown }).__TOD = { engine: () => engineRef.current, phase: () => phaseRef.current };
    }

    let raf = 0;
    let last = performance.now();
    let renderTime = 0;
    let lastKey = "";
    let lastWrongT = -1;

    const loop = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const ph = phaseRef.current;
      const eng = engineRef.current;
      if (ph === "menu" || !eng) {
        demo.update(dt);
        renderTime += dt;
        renderer.render(demo.state, renderTime);
      } else {
        if (ph === "playing" || ph === "results") eng.update(dt);
        if (ph !== "paused") renderTime += dt;
        renderer.render(eng.state, renderTime);
        if (ph === "playing") {
          const s = eng.state;
          const t = eng.getTarget();
          const wrong = !!s.lastWrong && s.clock - s.lastWrong.t < 300;
          if (s.lastWrong && s.lastWrong.t !== lastWrongT) {
            lastWrongT = s.lastWrong.t;
            wrongIdRef.current += 1;
          }
          const key = `${t?.id ?? "-"}:${t?.word ?? ""}:${t?.typed ?? 0}:${wrong}:${wrongIdRef.current}`;
          if (key !== lastKey) {
            lastKey = key;
            setTyping({
              word: t?.word ?? "",
              typed: t?.typed ?? 0,
              kind: t?.kind ?? null,
              powerUp: t?.powerUp,
              locked: !!t && t.typed > 0,
              wrong,
              wrongId: wrongIdRef.current,
              wrongChar: s.lastWrong?.ch ?? "",
              boss: !!t?.isBoss,
            });
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const hudTimer = setInterval(() => {
      const eng = engineRef.current;
      if (eng && phaseRef.current === "playing") setHud(eng.snapshot());
    }, 100);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(hudTimer);
      ro.disconnect();
      rendererRef.current = null;
    };
    // The renderer is created once; option changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (rendererRef.current) rendererRef.current.opts = { reducedMotion: reduced, screenShake: settings.screenShake };
  }, [reduced, settings.screenShake]);

  // Auto-pause when the tab is hidden or the window loses focus
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) actions.current.pause();
    };
    const onBlur = () => actions.current.pause();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // Global keyboard handling
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isGameInput = target?.dataset?.gameInput === "true";
      const tag = target?.tagName;
      if (!isGameInput && (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT")) return;
      const onControl = tag === "BUTTON" || tag === "A";
      const a = actions.current;
      const ph = phaseRef.current;
      const key = e.key;

      switch (ph) {
        case "playing": {
          if (key === "Escape") {
            e.preventDefault();
            a.pause();
          } else if (key === "Backspace") {
            e.preventDefault();
            a.releaseTarget();
          } else if (key === "Tab" || key === "Enter") {
            e.preventDefault();
          } else if (key.length === 1) {
            e.preventDefault();
            if (!isGameInput) a.typeChar(key);
          }
          break;
        }
        case "paused": {
          if (key === "Escape") {
            e.preventDefault();
            a.resume();
          } else if (key === "Enter" && !onControl) {
            e.preventDefault();
            a.resume();
          } else if (key.toLowerCase() === "r") {
            a.startGame();
          } else if (key.toLowerCase() === "q") {
            a.quitToMenu();
          } else if (key.toLowerCase() === "m") {
            const s = settingsRef.current;
            const on = s.sound || s.music;
            updateSettings({ sound: !on, music: !on });
          } else if (key === " ") {
            if (!onControl) e.preventDefault();
          }
          break;
        }
        case "menu": {
          if (key === "Enter" && !onControl) {
            e.preventDefault();
            a.startGame();
          } else if (["1", "2", "3", "4"].includes(key)) {
            const order: ModeId[] = ["survival", "timeattack", "boss", "hardcore"];
            a.selectMode(order[Number(key) - 1]);
          }
          break;
        }
        case "results": {
          if (key === "Enter" && !onControl) {
            e.preventDefault();
            a.startGame();
          } else if (key === "Escape") {
            a.quitToMenu();
          }
          break;
        }
        case "countdown": {
          if (key === "Escape") a.quitToMenu();
          else if (key.length === 1 || key === "Backspace") e.preventDefault();
          break;
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ───────────────────────────── View ─────────────────────────────

  const showVk = (settings.keyboard === "always" || (settings.keyboard === "auto" && isTouch)) && !systemKb;
  const inPlay = phase === "playing" || phase === "countdown";
  const canPause = phase === "playing" && !ending;

  const setDifficulty = (d: Difficulty) => updateSettings({ difficulty: d });
  const setDuration = (d: 30 | 60) => updateSettings({ duration: d });
  const nextChar = typing.word ? typing.word[typing.typed] ?? null : null;

  return (
    <div className="fixed inset-0 flex select-none flex-col overflow-hidden bg-void" style={{ height: "100dvh", overscrollBehavior: "none" }}>
      <div ref={wrapRef} className="relative min-h-0 flex-1 touch-none overflow-hidden" onPointerDown={() => systemKb && inputRef.current?.focus()}>
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        {(inPlay || phase === "paused") && <Hud hud={hud} mode={mode} onPause={pause} canPause={canPause} bestWpm={records.totals.bestWpm} />}
        <Banners banners={phase === "playing" ? banners : []} />

        <AnimatePresence>
          {phase === "menu" && (
            <PreGameMenu
              key="menu"
              mode={mode}
              difficulty={settings.difficulty}
              duration={settings.duration}
              best={records.best[mode]}
              bestWpm={records.totals.bestWpm}
              onMode={selectMode}
              onDifficulty={setDifficulty}
              onDuration={setDuration}
              onStart={startGame}
            />
          )}
        </AnimatePresence>
        {phase === "countdown" && <Countdown value={count} />}
        <AnimatePresence>
          {phase === "paused" && <PauseMenu key="pause" hud={hud} onResume={resume} onRestart={startGame} onQuit={quitToMenu} />}
        </AnimatePresence>
        <AnimatePresence>
          {phase === "results" && result && (
            <ResultsScreen
              key="results"
              result={result.result}
              best={result.best}
              newBest={result.newBest}
              deathMessage={result.deathMessage}
              killerLine={result.killerLine}
              onPlayAgain={startGame}
              onMenu={quitToMenu}
              onShare={share}
              shareState={shareState}
              speed={result.speed}
            />
          )}
        </AnimatePresence>

        {isTouch && inPlay && (
          <button
            type="button"
            onClick={() => {
              setSystemKb((v) => !v);
              setTimeout(() => inputRef.current?.focus(), 30);
            }}
            className="glass absolute bottom-2 right-2 z-30 rounded-xl px-3 py-1.5 font-mono text-[11px] font-bold text-mist"
          >
            {systemKb ? "Game keyboard" : "System keyboard"}
          </button>
        )}
      </div>

      {(inPlay || phase === "paused") && <TypingBar view={typing} compact={showVk} />}

      {systemKb && inPlay && (
        <input
          ref={inputRef}
          data-game-input="true"
          aria-label="Type here"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          inputMode="text"
          className="mx-3 mb-2 h-11 rounded-xl border border-orange/50 bg-black/40 px-3 font-mono text-ink outline-none"
          placeholder="Tap here and type…"
          onInput={(e) => {
            const el = e.currentTarget;
            const v = el.value;
            el.value = "";
            for (const ch of v) typeChar(ch);
          }}
        />
      )}

      {showVk && inPlay && <VirtualKeyboard onKey={typeChar} onBackspace={releaseTarget} highlight={nextChar} />}
    </div>
  );
}
