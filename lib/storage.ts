"use client";

import { useSyncExternalStore } from "react";
import type { Difficulty, GameResult, ModeId } from "./game/types";
import { isModeId } from "./game/modes";
import { ACHIEVEMENTS, type Achievement } from "./achievements";

// All persistence is local (localStorage). Every read is validated so that
// corrupted, missing or old data never breaks the game.

export interface Settings {
  sound: boolean;
  music: boolean;
  volume: number; // 0..1
  difficulty: Difficulty;
  reducedMotion: "system" | "on" | "off";
  screenShake: boolean;
  keyboard: "auto" | "always" | "never";
  duration: 30 | 60;
  playerName: string;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  mode: ModeId;
  wpm: number;
  date: number;
  cpu?: boolean;
}

export interface RunSummary {
  wpm: number;
  accuracy: number;
  score: number;
  words: number;
  mode: ModeId;
  date: number;
}

export interface Records {
  best: Partial<Record<ModeId, GameResult>>;
  leaderboard: LeaderboardEntry[];
  totals: { games: number; words: number; playMs: number; bestWpm: number };
  /** Most recent runs, oldest first (max 40). Drives the WPM progress chart. */
  history: RunSummary[];
  /** Unlocked achievement id -> unlock timestamp. */
  achievements: Record<string, number>;
}

export interface SaveOutcome {
  newBest: boolean;
  previous: GameResult | null;
  prevBestWpm: number;
  newWpmRecord: boolean;
  avgWpm: number;
  unlocked: Achievement[];
}

const SETTINGS_KEY = "tod:settings:v1";
const RECORDS_KEY = "tod:records:v1";

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  music: true,
  volume: 0.7,
  difficulty: "normal",
  reducedMotion: "system",
  screenShake: true,
  keyboard: "auto",
  duration: 60,
  playerName: "YOU",
};

const EMPTY_RECORDS: Records = {
  best: {},
  leaderboard: [],
  totals: { games: 0, words: 0, playMs: 0, bestWpm: 0 },
  history: [],
  achievements: {},
};

export const CPU_RIVALS: LeaderboardEntry[] = [
  { name: "QWERTY_QUEEN", score: 128000, mode: "survival", wpm: 104, date: 0, cpu: true },
  { name: "SirTypesALot", score: 64200, mode: "hardcore", wpm: 88, date: 0, cpu: true },
  { name: "nugget_slayer", score: 31500, mode: "survival", wpm: 67, date: 0, cpu: true },
  { name: "CapsLockCarl", score: 12800, mode: "boss", wpm: 55, date: 0, cpu: true },
  { name: "two_finger_tom", score: 4100, mode: "timeattack", wpm: 31, date: 0, cpu: true },
];

function safeGet(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked (private mode) — the game still works */
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);

function parseSettings(raw: unknown): Settings {
  if (!isObj(raw)) return { ...DEFAULT_SETTINGS };
  const d = DEFAULT_SETTINGS;
  return {
    sound: typeof raw.sound === "boolean" ? raw.sound : d.sound,
    music: typeof raw.music === "boolean" ? raw.music : d.music,
    volume: Math.max(0, Math.min(1, num(raw.volume, d.volume))),
    difficulty: raw.difficulty === "easy" || raw.difficulty === "nightmare" || raw.difficulty === "normal" ? raw.difficulty : d.difficulty,
    reducedMotion: raw.reducedMotion === "on" || raw.reducedMotion === "off" || raw.reducedMotion === "system" ? raw.reducedMotion : d.reducedMotion,
    screenShake: typeof raw.screenShake === "boolean" ? raw.screenShake : d.screenShake,
    keyboard: raw.keyboard === "always" || raw.keyboard === "never" || raw.keyboard === "auto" ? raw.keyboard : d.keyboard,
    duration: raw.duration === 30 ? 30 : 60,
    playerName: typeof raw.playerName === "string" ? raw.playerName.replace(/[^\w\- ]/g, "").slice(0, 16) : d.playerName,
  };
}

function parseResult(v: unknown): GameResult | null {
  if (!isObj(v) || !isModeId(v.mode)) return null;
  return {
    mode: v.mode,
    difficulty: v.difficulty === "easy" || v.difficulty === "nightmare" ? v.difficulty : "normal",
    duration: num(v.duration, 60),
    score: num(v.score, 0),
    wpm: num(v.wpm, 0),
    accuracy: num(v.accuracy, 0),
    words: num(v.words, 0),
    survivalMs: num(v.survivalMs, 0),
    maxCombo: num(v.maxCombo, 0),
    level: num(v.level, 1),
    victory: v.victory === true,
    deathBy: typeof v.deathBy === "string" ? (v.deathBy as GameResult["deathBy"]) : null,
    bossesDefeated: num(v.bossesDefeated, 0),
    date: num(v.date, 0),
  };
}

function parseRecords(raw: unknown): Records {
  if (!isObj(raw)) return structuredClone(EMPTY_RECORDS);
  const best: Records["best"] = {};
  if (isObj(raw.best)) {
    for (const [k, v] of Object.entries(raw.best)) {
      const r = parseResult(v);
      if (r && isModeId(k)) best[k] = r;
    }
  }
  const leaderboard: LeaderboardEntry[] = Array.isArray(raw.leaderboard)
    ? raw.leaderboard
        .filter(isObj)
        .filter((e) => isModeId(e.mode) && typeof e.name === "string")
        .map((e) => ({
          name: String(e.name).slice(0, 16),
          score: num(e.score, 0),
          mode: e.mode as ModeId,
          wpm: num(e.wpm, 0),
          date: num(e.date, 0),
        }))
        .slice(0, 20)
    : [];
  const t = isObj(raw.totals) ? raw.totals : {};
  const history: RunSummary[] = Array.isArray(raw.history)
    ? raw.history
        .filter(isObj)
        .filter((h) => isModeId(h.mode))
        .map((h) => ({
          wpm: num(h.wpm, 0),
          accuracy: num(h.accuracy, 0),
          score: num(h.score, 0),
          words: num(h.words, 0),
          mode: h.mode as ModeId,
          date: num(h.date, 0),
        }))
        .slice(-40)
    : [];
  const achievements: Record<string, number> = {};
  if (isObj(raw.achievements)) {
    for (const [k, v] of Object.entries(raw.achievements)) if (typeof v === "number") achievements[k] = v;
  }
  return {
    best,
    history,
    achievements,
    leaderboard,
    totals: {
      games: num(t.games, 0),
      words: num(t.words, 0),
      playMs: num(t.playMs, 0),
      bestWpm: num(t.bestWpm, 0),
    },
  };
}

// ───────────────────────────── Tiny external stores ─────────────────────────────

type Listener = () => void;

function createStore<T>(key: string, parse: (raw: unknown) => T, fallback: T) {
  let cache: T | null = null;
  const listeners = new Set<Listener>();
  const get = (): T => {
    if (cache === null) cache = parse(safeGet(key));
    return cache;
  };
  const set = (next: T) => {
    cache = next;
    safeSet(key, next);
    listeners.forEach((l) => l());
  };
  const subscribe = (l: Listener) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        l();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };
  return { get, set, subscribe, server: () => fallback };
}

const settingsStore = createStore(SETTINGS_KEY, parseSettings, DEFAULT_SETTINGS);
const recordsStore = createStore(RECORDS_KEY, parseRecords, EMPTY_RECORDS);

export function getSettings(): Settings {
  return settingsStore.get();
}

export function updateSettings(patch: Partial<Settings>) {
  settingsStore.set(parseSettings({ ...settingsStore.get(), ...patch }));
}

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.server);
}

export function getRecords(): Records {
  return recordsStore.get();
}

export function useRecords(): Records {
  return useSyncExternalStore(recordsStore.subscribe, recordsStore.get, recordsStore.server);
}

/** Saves a finished run. Returns whether it beat the previous best for that mode. */
export function saveResult(r: GameResult, name: string): SaveOutcome {
  const rec = structuredClone(recordsStore.get());
  const previous = rec.best[r.mode] ?? null;
  const newBest = !previous || r.score > previous.score;
  const prevBestWpm = rec.totals.bestWpm;
  // Only runs with real typing count toward speed records
  const countsForSpeed = r.words >= 8;
  const newWpmRecord = countsForSpeed && r.wpm > prevBestWpm;
  const avgBefore = averageWpm(rec);
  if (newBest && r.score > 0) rec.best[r.mode] = r;
  rec.totals.games += 1;
  rec.totals.words += r.words;
  rec.totals.playMs += r.survivalMs;
  if (countsForSpeed) rec.totals.bestWpm = Math.max(rec.totals.bestWpm, r.wpm);
  if (r.words > 0) {
    rec.history.push({ wpm: r.wpm, accuracy: r.accuracy, score: r.score, words: r.words, mode: r.mode, date: r.date });
    rec.history = rec.history.slice(-40);
  }
  const unlocked: Achievement[] = [];
  for (const a of ACHIEVEMENTS) {
    if (rec.achievements[a.id]) continue;
    if (a.test({ result: r, prevBestWpm, games: rec.totals.games })) {
      rec.achievements[a.id] = r.date;
      unlocked.push(a);
    }
  }
  if (r.score > 0) {
    rec.leaderboard.push({ name: name || "YOU", score: r.score, mode: r.mode, wpm: r.wpm, date: r.date });
    rec.leaderboard.sort((a, b) => b.score - a.score);
    rec.leaderboard = rec.leaderboard.slice(0, 20);
  }
  recordsStore.set(rec);
  return { newBest: newBest && r.score > 0, previous, prevBestWpm, newWpmRecord, avgWpm: avgBefore, unlocked };
}

export function resetRecords() {
  recordsStore.set(structuredClone(EMPTY_RECORDS));
}

export function leaderboardWithRivals(rec: Records, limit = 10): LeaderboardEntry[] {
  return [...rec.leaderboard, ...CPU_RIVALS].sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Resolves the effective reduced-motion preference. */
export function prefersReducedMotion(s: Settings): boolean {
  if (s.reducedMotion === "on") return true;
  if (s.reducedMotion === "off") return false;
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** Average WPM of the last n runs (0 if none). */
export function averageWpm(rec: Records, n = 10): number {
  const runs = rec.history.slice(-n);
  if (!runs.length) return 0;
  return Math.round(runs.reduce((a, h) => a + h.wpm, 0) / runs.length);
}
