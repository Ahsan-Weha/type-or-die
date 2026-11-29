// Core type definitions shared by the engine, renderer and UI.

export type ModeId = "survival" | "timeattack" | "boss" | "hardcore";
export type Difficulty = "easy" | "normal" | "nightmare";
export type MonsterKind = "zombie" | "chicken" | "corporate" | "demon" | "final" | "powerup";
export type PowerUpKind = "freeze" | "nuke" | "heal" | "shield" | "double";
export type EnemyState = "enter" | "walk" | "attack" | "die";
export type GamePhase = "playing" | "dying" | "victory" | "over";

export interface Bubble {
  text: string;
  t: number; // ms elapsed
  dur: number; // ms
}

export interface Enemy {
  id: number;
  kind: MonsterKind;
  word: string;
  typed: number;
  /** Horizontal position as a fraction of the arena width (0 = left edge, 1 = right edge). */
  x: number;
  /** Depth lane (0 = back, 2 = front). Power-ups use -1 (sky). */
  lane: number;
  /** Fraction of the arena per second. */
  speed: number;
  state: EnemyState;
  stateT: number; // ms in current state
  age: number; // ms alive
  isBoss: boolean;
  scale: number;
  hp: number;
  maxHp: number;
  phrases: string[];
  powerUp?: PowerUpKind;
  bubble?: Bubble;
  hitFlash: number; // ms remaining
  shakeT: number; // ms remaining (wrong key)
  mutated: boolean;
  wordStart: number | null; // game clock when first char of current word was typed
  wordMistakes: number;
  seed: number; // random per-enemy for animation variety
  killedByCrit?: boolean;
  bobY?: number; // flying offset for power-ups
}

export type ParticleKind =
  | "spark"
  | "smoke"
  | "feather"
  | "pixel"
  | "paper"
  | "keycap"
  | "confetti"
  | "nugget"
  | "ring"
  | "dirt"
  | "heart";

export interface Particle {
  kind: ParticleKind;
  /** Pixel-independent coordinates: x as arena fraction, y as arena-height fraction. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  vr: number;
  color: string;
  gravity: number;
  char?: string;
}

export interface Floater {
  text: string;
  x: number;
  y: number;
  t: number;
  dur: number;
  color: string;
  size: number; // relative size multiplier
}

export interface Projectile {
  char: string;
  fromX: number;
  fromY: number;
  targetId: number;
  t: number;
  dur: number;
  color: string;
}

export interface Effects {
  slowmoUntil: number;
  doubleUntil: number;
  surgeUntil: number;
  goldUntil: number;
  hitstopUntil: number;
}

export interface Banner {
  id: number;
  title: string;
  sub: string;
  tone: "orange" | "neon" | "red" | "lime" | "ice";
  icon: string;
}

export interface GameConfig {
  mode: ModeId;
  difficulty: Difficulty;
  /** Time attack length in seconds. */
  duration: 30 | 60;
  demo?: boolean;
  reducedMotion?: boolean;
}

export interface PlayerState {
  hurtT: number;
  typeT: number;
  mood: "focus" | "happy" | "scared" | "oops";
  moodT: number;
}

export interface GameState {
  phase: GamePhase;
  clock: number; // real ms since start (excludes pause)
  gameClock: number; // scaled time (slow-mo aware)
  timeScale: number;
  score: number;
  health: number;
  maxHealth: number;
  shield: number;
  combo: number;
  maxCombo: number;
  level: number;
  kills: number;
  wordsCompleted: number;
  charsCorrect: number;
  mistakes: number;
  forgiveMistakes: number;
  enemies: Enemy[];
  particles: Particle[];
  floaters: Floater[];
  projectiles: Projectile[];
  targetId: number | null;
  spawnTimer: number;
  powerUpTimer: number;
  eventTimer: number;
  effects: Effects;
  shake: number;
  flash: { color: string; t: number; dur: number } | null;
  lastWrong: { ch: string; t: number } | null;
  player: PlayerState;
  timeLeft: number; // ms, time attack only
  bossActive: boolean;
  bossQueueIndex: number; // boss mode progression
  bossesDefeated: number;
  intermission: number; // ms remaining before next boss in boss mode
  nextBossLevel: number;
  endT: number; // ms into dying/victory sequence
  victory: boolean;
  deathBy: MonsterKind | null;
  scroll: number; // background scroll accumulator
}

export type GameEvent =
  | { type: "type"; char: string; combo: number }
  | { type: "mistake"; char: string }
  | { type: "kill"; kind: MonsterKind; crit: boolean; points: number; combo: number }
  | { type: "hit"; kind: MonsterKind; damage: number; health: number }
  | { type: "shieldBlock" }
  | { type: "levelUp"; level: number }
  | { type: "powerup"; kind: PowerUpKind }
  | { type: "banner"; banner: Banner }
  | { type: "spawn"; kind: MonsterKind; boss: boolean }
  | { type: "bossHit"; hp: number; maxHp: number }
  | { type: "bossDefeat"; name: string }
  | { type: "combo"; combo: number; label: string }
  | { type: "tick"; secondsLeft: number }
  | { type: "dying" }
  | { type: "victoryStart" }
  | { type: "end"; victory: boolean };

export interface HudSnapshot {
  score: number;
  health: number;
  maxHealth: number;
  shield: number;
  combo: number;
  multiplier: number;
  level: number;
  wpm: number;
  accuracy: number;
  elapsed: number;
  timeLeft: number;
  slowmo: number; // 0..1 remaining fraction
  double: number;
  surge: number;
  gold: number;
  bossHp: number;
  bossMaxHp: number;
  bossName: string | null;
  bossesDefeated: number;
  bossTotal: number;
}

export interface GameResult {
  mode: ModeId;
  difficulty: Difficulty;
  duration: number;
  score: number;
  wpm: number;
  accuracy: number;
  words: number;
  survivalMs: number;
  maxCombo: number;
  level: number;
  victory: boolean;
  deathBy: MonsterKind | null;
  bossesDefeated: number;
  date: number;
}
