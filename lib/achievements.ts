import type { GameResult } from "./game/types";

// Typing-speed ranks and achievements. The goal is to give players a clear
// "next target" so every run feels like progress toward a faster WPM.

export interface WpmTier {
  min: number;
  name: string;
  icon: string;
  blurb: string;
}

export const WPM_TIERS: WpmTier[] = [
  { min: 0, name: "Snail Mode", icon: "🐌", blurb: "Everyone starts somewhere. Usually here." },
  { min: 20, name: "Hunt & Peck", icon: "🐣", blurb: "You've found the keys. Now find them faster." },
  { min: 30, name: "Two-Finger Warrior", icon: "✌️", blurb: "Respectable. The chicken is still faster." },
  { min: 40, name: "Office Typist", icon: "💼", blurb: "Average human speed. Monsters are mildly concerned." },
  { min: 55, name: "Keyboard Ninja", icon: "🥷", blurb: "Faster than most people you know." },
  { min: 70, name: "Speed Demon", icon: "😈", blurb: "The Keyboard Demon wants your autograph." },
  { min: 90, name: "Lightning Fingers", icon: "⚡", blurb: "Top-tier typist. Keyboards fear you." },
  { min: 110, name: "Human Machine", icon: "🤖", blurb: "Are you sure you're not a bot?" },
  { min: 130, name: "Typing Deity", icon: "👑", blurb: "There is nothing left to teach you." },
];

export function tierFor(wpm: number): WpmTier {
  let t = WPM_TIERS[0];
  for (const tier of WPM_TIERS) if (wpm >= tier.min) t = tier;
  return t;
}

export function nextTier(wpm: number): WpmTier | null {
  return WPM_TIERS.find((t) => t.min > wpm) ?? null;
}

/** 0..1 progress from the current tier floor to the next tier. */
export function tierProgress(wpm: number): number {
  const cur = tierFor(wpm);
  const next = nextTier(wpm);
  if (!next) return 1;
  return Math.max(0, Math.min(1, (wpm - cur.min) / (next.min - cur.min)));
}

export interface AchievementContext {
  result: GameResult;
  prevBestWpm: number;
  games: number;
}

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  speed?: boolean; // typing-speed achievement (highlighted first)
  test: (c: AchievementContext) => boolean;
}

/** WPM only counts toward speed achievements when the run had real typing in it. */
const fairWpm = (r: GameResult) => (r.words >= 8 ? r.wpm : 0);

export const ACHIEVEMENTS: Achievement[] = [
  { id: "wpm30", name: "Warmed Up", desc: "Reach 30 WPM in a run", icon: "✌️", speed: true, test: ({ result }) => fairWpm(result) >= 30 },
  { id: "wpm45", name: "Office Ready", desc: "Reach 45 WPM in a run", icon: "💼", speed: true, test: ({ result }) => fairWpm(result) >= 45 },
  { id: "wpm60", name: "Ninja Fingers", desc: "Reach 60 WPM in a run", icon: "🥷", speed: true, test: ({ result }) => fairWpm(result) >= 60 },
  { id: "wpm80", name: "Speed Demon", desc: "Reach 80 WPM in a run", icon: "😈", speed: true, test: ({ result }) => fairWpm(result) >= 80 },
  { id: "wpm100", name: "Triple Digits", desc: "Reach 100 WPM in a run", icon: "⚡", speed: true, test: ({ result }) => fairWpm(result) >= 100 },
  { id: "wpm120", name: "Human Machine", desc: "Reach 120 WPM in a run", icon: "🤖", speed: true, test: ({ result }) => fairWpm(result) >= 120 },
  {
    id: "improver",
    name: "Getting Faster",
    desc: "Beat your best WPM by 5 or more",
    icon: "📈",
    speed: true,
    test: ({ result, prevBestWpm }) => prevBestWpm > 0 && fairWpm(result) >= prevBestWpm + 5,
  },
  { id: "sharp", name: "Sharpshooter", desc: "98%+ accuracy over 20+ words", icon: "🎯", speed: true, test: ({ result }) => result.accuracy >= 98 && result.words >= 20 },
  { id: "first", name: "First Blood", desc: "Defeat your first monster", icon: "🩸", test: ({ result }) => result.words >= 1 },
  { id: "combo25", name: "Combo Breaker", desc: "Hit a 25x combo", icon: "🔥", test: ({ result }) => result.maxCombo >= 25 },
  { id: "combo50", name: "Untouchable", desc: "Hit a 50x combo", icon: "💥", test: ({ result }) => result.maxCombo >= 50 },
  { id: "boss", name: "Boss Slayer", desc: "Defeat any boss", icon: "👑", test: ({ result }) => result.bossesDefeated >= 1 },
  { id: "final", name: "Game Saved", desc: "Win Boss Fight mode", icon: "🏆", test: ({ result }) => result.mode === "boss" && result.victory },
  {
    id: "survivor",
    name: "Survivor",
    desc: "Survive 3 minutes in Survival or Hardcore",
    icon: "🛡️",
    test: ({ result }) => (result.mode === "survival" || result.mode === "hardcore") && result.survivalMs >= 180000,
  },
  { id: "clock", name: "Clock Crusher", desc: "Type 30+ words in Time Attack", icon: "⏱️", test: ({ result }) => result.mode === "timeattack" && result.words >= 30 },
  { id: "hardcore", name: "Unhinged", desc: "Score 10,000 in Hardcore", icon: "🌶️", test: ({ result }) => result.mode === "hardcore" && result.score >= 10000 },
  { id: "dedicated", name: "Keyboard Addict", desc: "Play 10 runs", icon: "⌨️", test: ({ games }) => games >= 10 },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
