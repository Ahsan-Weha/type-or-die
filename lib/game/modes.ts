import type { Difficulty, ModeId } from "./types";

export interface ModeDef {
  id: ModeId;
  name: string;
  short: string;
  description: string;
  icon: string;
  health: number;
  speedMul: number;
  spawnMul: number; // >1 = faster spawning
  scoreMul: number;
  stats: { label: string; value: string }[];
  preview: "zombie" | "chicken" | "corporate" | "demon" | "final";
  accent: "orange" | "neon" | "red" | "ice";
}

export const MODES: Record<ModeId, ModeDef> = {
  survival: {
    id: "survival",
    name: "Survival",
    short: "Endless waves",
    description: "Endless waves that get faster, meaner and wordier. A boss crashes the party every 5 levels.",
    icon: "💀",
    health: 5,
    speedMul: 1,
    spawnMul: 1,
    scoreMul: 1,
    stats: [
      { label: "Hearts", value: "5" },
      { label: "Speed", value: "Ramps up" },
      { label: "Reward", value: "x1" },
    ],
    preview: "zombie",
    accent: "orange",
  },
  timeattack: {
    id: "timeattack",
    name: "Time Attack",
    short: "30 or 60 seconds",
    description: "No hearts, no mercy, just the clock. Type as many words as you can before time runs out.",
    icon: "⏱️",
    health: 999,
    speedMul: 1.1,
    spawnMul: 1.6,
    scoreMul: 1,
    stats: [
      { label: "Hearts", value: "∞" },
      { label: "Clock", value: "30s / 60s" },
      { label: "Hits", value: "-3s" },
    ],
    preview: "chicken",
    accent: "ice",
  },
  boss: {
    id: "boss",
    name: "Boss Fight",
    short: "3 giant bosses",
    description: "Beat the Corporate Overlord, the Demon King of Typos and MEGA GLITCH with long, nasty phrases.",
    icon: "👑",
    health: 6,
    speedMul: 1,
    spawnMul: 0.55,
    scoreMul: 1.5,
    stats: [
      { label: "Hearts", value: "6" },
      { label: "Bosses", value: "3" },
      { label: "Reward", value: "x1.5" },
    ],
    preview: "final",
    accent: "neon",
  },
  hardcore: {
    id: "hardcore",
    name: "Hardcore",
    short: "For the unhinged",
    description: "Three hearts. Faster monsters. Bigger words. Double the points. Zero excuses.",
    icon: "🔥",
    health: 3,
    speedMul: 1.4,
    spawnMul: 1.3,
    scoreMul: 2,
    stats: [
      { label: "Hearts", value: "3" },
      { label: "Speed", value: "x1.4" },
      { label: "Reward", value: "x2" },
    ],
    preview: "demon",
    accent: "red",
  },
};

export const MODE_ORDER: ModeId[] = ["survival", "timeattack", "boss", "hardcore"];

export const DIFFICULTIES: Record<Difficulty, { name: string; speedMul: number; spawnMul: number; scoreMul: number; desc: string }> = {
  easy: { name: "Chill", speedMul: 0.72, spawnMul: 0.8, scoreMul: 0.75, desc: "Monsters had a big lunch" },
  normal: { name: "Normal", speedMul: 1, spawnMul: 1, scoreMul: 1, desc: "The way it was meant to be" },
  nightmare: { name: "Nightmare", speedMul: 1.3, spawnMul: 1.25, scoreMul: 1.5, desc: "Monsters had espresso" },
};

export function isModeId(v: unknown): v is ModeId {
  return v === "survival" || v === "timeattack" || v === "boss" || v === "hardcore";
}
