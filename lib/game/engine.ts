import { BOSSES, COMBO_LABELS, MONSTERS, POWERUPS, type BossDef } from "./monsters";
import { DIFFICULTIES, MODES } from "./modes";
import { contactX, enemyCenter, playerMuzzle, uHeight } from "./layout";
import type {
  Banner,
  Enemy,
  GameConfig,
  GameEvent,
  GameResult,
  GameState,
  HudSnapshot,
  MonsterKind,
  ParticleKind,
  PowerUpKind,
} from "./types";

type RegularKind = "zombie" | "chicken" | "corporate" | "demon";

const MAX_PARTICLES = 520;
const END_SEQUENCE_MS = 2400;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const ENTER_MS: Record<MonsterKind, number> = {
  zombie: 850,
  chicken: 650,
  corporate: 700,
  demon: 520,
  final: 1600,
  powerup: 1,
};
const DIE_MS: Record<MonsterKind, number> = {
  zombie: 700,
  chicken: 650,
  corporate: 900,
  demon: 600,
  final: 1400,
  powerup: 400,
};
const ATTACK_IMPACT_MS = 320;
const ATTACK_TOTAL_MS = 620;

export function comboMultiplier(combo: number): number {
  if (combo >= 35) return 5;
  if (combo >= 20) return 4;
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  return 1;
}

/**
 * Pure game simulation. No DOM access — the UI feeds it time and key presses
 * and reads `state` to render. Events are pushed to the listener for audio/UI.
 */
export class GameEngine {
  readonly config: GameConfig;
  state: GameState;
  aspect = 2.2;
  private listener: (e: GameEvent) => void;
  private nextId = 1;
  private bannerId = 1;
  private botTimer = 600;
  private lastTick = -1;
  private bossDef: BossDef | null = null;
  private particleMul: number;

  constructor(config: GameConfig, listener: (e: GameEvent) => void = () => {}) {
    this.config = config;
    this.listener = listener;
    this.particleMul = config.reducedMotion ? 0.35 : 1;
    const mode = MODES[config.mode];
    this.state = {
      phase: "playing",
      clock: 0,
      gameClock: 0,
      timeScale: 1,
      score: 0,
      health: mode.health,
      maxHealth: mode.health,
      shield: 0,
      combo: 0,
      maxCombo: 0,
      level: config.mode === "boss" ? 2 : 1,
      kills: 0,
      wordsCompleted: 0,
      charsCorrect: 0,
      mistakes: 0,
      forgiveMistakes: 0,
      enemies: [],
      particles: [],
      floaters: [],
      projectiles: [],
      targetId: null,
      spawnTimer: 900,
      powerUpTimer: rand(14000, 20000),
      eventTimer: rand(24000, 30000),
      effects: { slowmoUntil: 0, doubleUntil: 0, surgeUntil: 0, goldUntil: 0, hitstopUntil: 0 },
      shake: 0,
      flash: null,
      lastWrong: null,
      player: { hurtT: 0, typeT: 0, mood: "focus", moodT: 0 },
      timeLeft: config.duration * 1000,
      bossActive: false,
      bossQueueIndex: 0,
      bossesDefeated: 0,
      intermission: 1800,
      nextBossLevel: 5,
      endT: 0,
      victory: false,
      deathBy: null,
      scroll: 0,
    };
  }

  setListener(fn: (e: GameEvent) => void) {
    this.listener = fn;
  }

  setAspect(aspect: number) {
    if (Number.isFinite(aspect) && aspect > 0.3) this.aspect = aspect;
  }

  private emit(e: GameEvent) {
    this.listener(e);
  }

  // ───────────────────────────── Main update ─────────────────────────────

  update(rawDt: number) {
    const s = this.state;
    if (s.phase === "over") return;
    const dt = Math.min(rawDt, 50);
    s.clock += dt;

    // Time scale: hit-stop > dying slow-mo > slow-mo power-up
    let scale = 1;
    if (s.clock < s.effects.slowmoUntil) scale = 0.4;
    if (s.phase === "dying") scale = 0.35;
    if (s.clock < s.effects.hitstopUntil) scale = 0.08;
    s.timeScale = scale;
    const sdt = dt * scale;
    s.gameClock += sdt;
    s.scroll += sdt * (s.phase === "dying" ? 0 : 1);

    if (s.phase === "playing") {
      this.updateDirector(dt, sdt);
    } else {
      s.endT += dt;
      if (s.phase === "victory" && Math.random() < 0.18 * this.particleMul) {
        this.confettiBurst(rand(0.15, 0.85) * this.aspect, rand(0.1, 0.4), 14);
      }
      if (s.endT >= END_SEQUENCE_MS) {
        s.phase = "over";
        this.emit({ type: "end", victory: s.victory });
        return;
      }
    }

    this.updateEnemies(sdt);
    this.updateParticles(sdt / 1000);
    this.updateFloaters(dt);
    this.updateProjectiles(dt);

    const p = s.player;
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.typeT = Math.max(0, p.typeT - dt);
    p.moodT = Math.max(0, p.moodT - dt);
    if (p.moodT <= 0) p.mood = this.closestEnemyX() < 0.38 ? "scared" : "focus";
    s.shake = Math.max(0, s.shake - dt * 0.045);
    if (s.flash) {
      s.flash.t += dt;
      if (s.flash.t >= s.flash.dur) s.flash = null;
    }

    this.autoTarget();
    if (this.config.demo) this.runBot(dt);
  }

  private updateDirector(dt: number, sdt: number) {
    const s = this.state;
    const mode = this.config.mode;

    if (mode === "timeattack") {
      s.timeLeft -= dt;
      const secs = Math.ceil(s.timeLeft / 1000);
      if (secs <= 5 && secs >= 1 && secs !== this.lastTick) {
        this.lastTick = secs;
        this.emit({ type: "tick", secondsLeft: secs });
      }
      const newLevel = 1 + Math.floor(s.clock / 9000);
      if (newLevel > s.level) this.levelUp(newLevel);
      if (s.timeLeft <= 0) {
        s.timeLeft = 0;
        this.startVictory("TIME'S UP!", "Your fingers survived the clock.");
        return;
      }
    }

    if (mode === "boss") {
      if (!s.bossActive) {
        if (s.bossQueueIndex >= BOSSES.length) return;
        s.intermission -= dt;
        if (s.intermission <= 0) this.spawnBoss(BOSSES[s.bossQueueIndex], 0);
      }
    }

    // Regular spawns
    s.spawnTimer -= sdt;
    if (s.spawnTimer <= 0) {
      const alive = s.enemies.filter((e) => e.kind !== "powerup" && e.state !== "die" && !e.isBoss).length;
      if (alive < this.maxAlive()) this.spawnRegular();
      s.spawnTimer = this.spawnInterval() * rand(0.75, 1.25);
    }

    // Power-ups
    s.powerUpTimer -= dt;
    if (s.powerUpTimer <= 0) {
      s.powerUpTimer = rand(15000, 24000);
      if (!s.enemies.some((e) => e.kind === "powerup")) this.spawnPowerUp();
    }

    // Random events
    if (mode !== "boss" && !s.bossActive) {
      s.eventTimer -= dt;
      if (s.eventTimer <= 0) {
        s.eventTimer = rand(28000, 42000);
        this.randomEvent();
      }
    }
  }

  private maxAlive(): number {
    const s = this.state;
    const mode = this.config.mode;
    if (this.config.demo) return Math.min(3, 1 + Math.ceil(s.level / 2));
    if (mode === "boss") return s.bossActive ? 2 : 1;
    let n = Math.min(2 + Math.floor((s.level + 1) / 2), 6);
    if (mode === "timeattack") n = Math.min(3 + Math.floor(s.level / 2), 6);
    if (mode === "hardcore") n = Math.min(n + 1, 7);
    if (s.bossActive) n = Math.min(n, 2);
    return n;
  }

  private spawnInterval(): number {
    const s = this.state;
    const mode = MODES[this.config.mode];
    const diff = DIFFICULTIES[this.config.difficulty];
    let base = 2700 / (mode.spawnMul * diff.spawnMul);
    base *= Math.max(0.34, 1 - 0.06 * (s.level - 1));
    if (s.bossActive && this.config.mode !== "boss") base *= 2.2;
    if (s.bossActive && this.config.mode === "boss") base *= 1.6;
    return base;
  }

  private speedFor(baseSpeed: number, word: string): number {
    const s = this.state;
    const mode = MODES[this.config.mode];
    const diff = DIFFICULTIES[this.config.difficulty];
    const levelMul = Math.min(2.5, 1 + 0.075 * (s.level - 1));
    const lenMul = clamp(1.25 - 0.03 * word.length, 0.75, 1.15);
    const demoMul = this.config.demo ? 0.8 : 1;
    return baseSpeed * mode.speedMul * diff.speedMul * levelMul * lenMul * rand(0.9, 1.1) * demoMul;
  }

  private pickWord(kind: RegularKind): string {
    const s = this.state;
    const def = MONSTERS[kind];
    let lvl = s.level;
    if (this.config.mode === "hardcore") lvl += 3;
    if (this.config.difficulty === "easy") lvl -= 1;
    if (this.config.difficulty === "nightmare") lvl += 2;
    const r = Math.random();
    let tier: "easy" | "medium" | "hard";
    if (lvl <= 1) tier = r < 0.8 ? "easy" : "medium";
    else if (lvl <= 3) tier = r < 0.45 ? "easy" : r < 0.9 ? "medium" : "hard";
    else if (lvl <= 6) tier = r < 0.22 ? "easy" : r < 0.67 ? "medium" : "hard";
    else tier = r < 0.1 ? "easy" : r < 0.5 ? "medium" : "hard";

    const onScreen = new Set(s.enemies.filter((e) => e.state !== "die").map((e) => e.word));
    const firstLetters = new Set(s.enemies.filter((e) => e.state !== "die").map((e) => e.word[0]));
    let best = pick(def.words[tier]);
    for (let i = 0; i < 8; i++) {
      const w = pick(def.words[tier]);
      if (onScreen.has(w)) continue;
      best = w;
      if (!firstLetters.has(w[0])) break;
    }
    return best;
  }

  private chooseLane(spawnX: number): number {
    const s = this.state;
    const scores = [0, 1, 2].map((lane) => {
      let minDist = 2;
      for (const e of s.enemies) {
        if (e.lane !== lane || e.state === "die") continue;
        minDist = Math.min(minDist, Math.abs(e.x - spawnX));
      }
      return minDist + Math.random() * 0.05;
    });
    // Keep the middle lane mostly clear for bosses.
    if (s.bossActive) scores[1] -= 0.5;
    return scores.indexOf(Math.max(...scores));
  }

  private makeEnemy(partial: Partial<Enemy> & Pick<Enemy, "kind" | "word" | "x" | "lane" | "speed">): Enemy {
    return {
      id: this.nextId++,
      typed: 0,
      state: "enter",
      stateT: 0,
      age: 0,
      isBoss: false,
      scale: 1,
      hp: 1,
      maxHp: 1,
      phrases: [],
      hitFlash: 0,
      shakeT: 0,
      mutated: false,
      wordStart: null,
      wordMistakes: 0,
      seed: Math.random() * 1000,
      ...partial,
    };
  }

  private regularPool(): RegularKind[] {
    const lvl = this.config.mode === "timeattack" || this.config.mode === "boss" ? 99 : this.state.level;
    return (["zombie", "chicken", "corporate", "demon"] as RegularKind[]).filter(
      (k) => MONSTERS[k].unlockLevel <= lvl || (this.config.mode === "hardcore" && MONSTERS[k].unlockLevel <= lvl + 2),
    );
  }

  spawnRegular(forceKind?: RegularKind, opts: { x?: number; easy?: boolean } = {}) {
    const s = this.state;
    let kind = forceKind;
    if (!kind) {
      const pool = this.regularPool();
      const total = pool.reduce((a, k) => a + MONSTERS[k].weight, 0);
      let r = Math.random() * total;
      kind = pool[0];
      for (const k of pool) {
        r -= MONSTERS[k].weight;
        if (r <= 0) {
          kind = k;
          break;
        }
      }
    }
    const def = MONSTERS[kind];
    const word = opts.easy ? pick(def.words.easy) : this.pickWord(kind);
    let x = opts.x ?? (kind === "corporate" ? 1.12 : rand(0.9, 0.96));
    if (kind === "corporate" && opts.x !== undefined) x = opts.x + 0.18;
    const lane = this.chooseLane(Math.min(x, 0.95));
    const e = this.makeEnemy({ kind, word, x, lane, speed: this.speedFor(def.speed, word) });
    const bubbles = s.enemies.filter((m) => m.bubble).length;
    if (bubbles < 2 && Math.random() < 0.5) e.bubble = { text: pick(def.enter), t: 0, dur: 2300 };
    s.enemies.push(e);
    this.emit({ type: "spawn", kind, boss: false });
    if (kind === "zombie") this.burst("dirt", e, 14, ["#5b3a29", "#7a5236", "#3b2418"], 0.5);
  }

  spawnBoss(def: BossDef, extraHp: number) {
    const s = this.state;
    this.bossDef = def;
    const hp = def.hp + extraHp;
    const phrases = [...def.phrases].sort(() => Math.random() - 0.5).slice(0, hp);
    while (phrases.length < hp) phrases.push(pick(def.phrases));
    const mode = MODES[this.config.mode];
    const diff = DIFFICULTIES[this.config.difficulty];
    const e = this.makeEnemy({
      kind: def.kind,
      word: phrases[0],
      x: 1.08,
      lane: 1,
      speed: def.speed * Math.sqrt(mode.speedMul * diff.speedMul),
      isBoss: true,
      scale: def.scale,
      hp,
      maxHp: hp,
      phrases,
    });
    e.bubble = { text: pick(MONSTERS[def.kind].enter), t: 0, dur: 2800 };
    s.enemies.push(e);
    s.bossActive = true;
    s.shake = Math.max(s.shake, 14);
    this.emit({ type: "spawn", kind: def.kind, boss: true });
    this.pushBanner({ title: "BOSS INCOMING", sub: def.name, tone: "red", icon: "⚠️" });
  }

  spawnPowerUp(kind?: PowerUpKind) {
    const s = this.state;
    const k = kind ?? pick(["freeze", "nuke", "heal", "shield", "double"] as PowerUpKind[]);
    const def = POWERUPS[k];
    const firstLetters = new Set(s.enemies.map((e) => e.word[0]));
    let word = pick(def.words);
    for (let i = 0; i < 6 && firstLetters.has(word[0]); i++) word = pick(def.words);
    const e = this.makeEnemy({ kind: "powerup", word, x: 1.05, lane: -1, speed: 0.085, powerUp: k });
    e.state = "walk";
    s.enemies.push(e);
    this.emit({ type: "spawn", kind: "powerup", boss: false });
  }

  private randomEvent() {
    const s = this.state;
    const events = ["stampede", "surge", "matrix", "pizza", "monday", "cat", "gold", "friday", "intern"] as const;
    const ev = pick(events);
    switch (ev) {
      case "stampede":
        this.pushBanner({ title: "CHICKEN STAMPEDE", sub: "Bawk-pocalypse now.", tone: "orange", icon: "🐔" });
        [0.92, 1.0, 1.08].forEach((x) => this.spawnRegular("chicken", { x, easy: true }));
        break;
      case "surge":
        this.pushBanner({ title: "POWER SURGE", sub: "Everything is faster. Including your panic.", tone: "red", icon: "⚡" });
        s.effects.surgeUntil = s.clock + 7000;
        break;
      case "matrix":
        this.pushBanner({ title: "MATRIX MODE", sub: "Whoa. Free slow-motion.", tone: "ice", icon: "🕶️" });
        s.effects.slowmoUntil = s.clock + 5000;
        break;
      case "pizza":
        this.pushBanner({ title: "PIZZA DELIVERY", sub: "Type it before it gets cold.", tone: "lime", icon: "🍕" });
        this.spawnPowerUp("heal");
        break;
      case "monday":
        this.pushBanner({ title: "IT'S MONDAY", sub: "Meetings. Meetings everywhere.", tone: "neon", icon: "📅" });
        [0.94, 1.04].forEach((x) => this.spawnRegular("corporate", { x, easy: true }));
        break;
      case "cat":
        this.pushBanner({ title: "CAT ON KEYBOARD", sub: "Your next 3 typos are forgiven.", tone: "neon", icon: "🐈" });
        s.forgiveMistakes = 3;
        break;
      case "friday":
        this.pushBanner({ title: "FRIDAY DEPLOY", sub: "Someone pushed to prod at 4:59 PM. Bugs incoming.", tone: "red", icon: "🐛" });
        [0.92, 1.02].forEach((x) => this.spawnRegular("demon", { x }));
        s.effects.surgeUntil = s.clock + 5000;
        break;
      case "intern":
        this.pushBanner({ title: "FREE INTERNSHIP", sub: "Great opportunity! Unpaid. Typing pays 3x for 8s.", tone: "orange", icon: "🧑‍💻" });
        s.effects.goldUntil = s.clock + 8000;
        this.spawnRegular("corporate", { x: 0.96 });
        break;
      case "gold":
        this.pushBanner({ title: "GOLD RUSH", sub: "Every word is worth 3x for 8 seconds.", tone: "orange", icon: "💰" });
        s.effects.goldUntil = s.clock + 8000;
        break;
    }
  }

  private pushBanner(b: Omit<Banner, "id">) {
    if (this.config.demo) return;
    this.emit({ type: "banner", banner: { ...b, id: this.bannerId++ } });
  }

  private levelUp(level: number) {
    const s = this.state;
    s.level = level;
    if (this.config.demo) {
      s.level = Math.min(level, 6);
      return;
    }
    this.emit({ type: "levelUp", level });
    if ((this.config.mode === "survival" || this.config.mode === "hardcore") && level >= s.nextBossLevel && !s.bossActive) {
      const idx = Math.floor(s.nextBossLevel / 5 - 1) % BOSSES.length;
      const extra = Math.floor((s.nextBossLevel - 5) / 15);
      s.nextBossLevel += 5;
      this.spawnBoss(BOSSES[idx], extra);
    }
  }

  // ───────────────────────────── Enemies ─────────────────────────────

  private updateEnemies(sdt: number) {
    const s = this.state;
    const surge = s.clock < s.effects.surgeUntil ? 1.35 : 1;
    const remove: number[] = [];

    for (const e of s.enemies) {
      e.age += sdt;
      e.stateT += sdt;
      e.hitFlash = Math.max(0, e.hitFlash - sdt);
      e.shakeT = Math.max(0, e.shakeT - sdt);
      if (e.bubble) {
        e.bubble.t += sdt;
        if (e.bubble.t >= e.bubble.dur) e.bubble = undefined;
      }

      if (e.kind === "powerup") {
        e.bobY = Math.sin(e.age / 380 + e.seed) * 0.03;
        if (e.state === "die") {
          if (e.stateT >= DIE_MS.powerup) remove.push(e.id);
          continue;
        }
        e.x -= (e.speed * sdt) / 1000;
        if (e.x < -0.08) remove.push(e.id);
        continue;
      }

      switch (e.state) {
        case "enter": {
          if (e.kind === "corporate") {
            // Slides in on an office chair
            e.x = Math.max(0.94, e.x - (0.3 * sdt) / 1000);
          } else if (e.kind === "final" || e.isBoss) {
            e.x -= (0.06 * sdt) / 1000;
            if (Math.random() < 0.15) s.shake = Math.max(s.shake, 5);
          }
          if (e.stateT >= (e.isBoss ? ENTER_MS.final : ENTER_MS[e.kind])) {
            e.state = "walk";
            e.stateT = 0;
          }
          break;
        }
        case "walk": {
          e.x -= (e.speed * surge * sdt) / 1000;
          if (e.kind === "demon" && !e.isBoss && !e.mutated && e.typed === 0 && e.x < 0.58) {
            this.mutateDemon(e);
          }
          if (e.x <= contactX(e, this.aspect)) {
            e.state = "attack";
            e.stateT = 0;
            e.bubble = { text: pick(MONSTERS[e.kind as RegularKind | "final"].attack), t: 0, dur: 1100 };
            if (s.targetId === e.id && !e.isBoss) {
              s.targetId = null;
            }
            if (!e.isBoss) e.typed = 0;
          }
          break;
        }
        case "attack": {
          const impactAt = ATTACK_IMPACT_MS;
          if (e.stateT >= impactAt && e.stateT - sdt < impactAt) this.applyHit(e);
          if (e.stateT >= ATTACK_TOTAL_MS) {
            if (e.isBoss) {
              e.state = "walk";
              e.stateT = 0;
              e.x = Math.min(0.9, e.x + 0.32);
              e.typed = 0;
              e.wordStart = null;
            } else if (s.phase === "dying" && s.deathBy === e.kind) {
              e.stateT = ATTACK_IMPACT_MS + 1; // keep chomping on the corpse
            } else {
              remove.push(e.id);
              this.burst("smoke", e, 12, ["#4a3a66", "#2d2245", "#6b5a8e"], 0.5);
            }
          }
          break;
        }
        case "die": {
          if (e.stateT >= (e.isBoss ? DIE_MS.final : DIE_MS[e.kind])) remove.push(e.id);
          if (e.isBoss && Math.random() < 0.3 * this.particleMul) {
            const c = enemyCenter(e, this.aspect);
            this.addParticle("spark", c.x * this.aspect + rand(-0.15, 0.15), c.y + rand(-0.2, 0.2), rand(-0.4, 0.4), rand(-0.4, 0.1), {
              color: pick(["#ff7a1a", "#ffb340", "#ff2e55", "#ffffff"]),
              life: 0.6,
              size: rand(0.008, 0.016),
            });
          }
          break;
        }
      }
    }

    if (remove.length) {
      s.enemies = s.enemies.filter((e) => !remove.includes(e.id));
      if (s.targetId !== null && remove.includes(s.targetId)) s.targetId = null;
    }
  }

  private mutateDemon(e: Enemy) {
    const def = MONSTERS.demon;
    const all = [...def.words.easy, ...def.words.medium, ...def.words.hard].filter((w) => w !== e.word);
    e.word = pick(all);
    e.mutated = true;
    e.hitFlash = 200;
    e.bubble = { text: "autocorrected", t: 0, dur: 1300 };
    this.burst("pixel", e, 16, ["#b452ff", "#ff7a1a", "#6fe7ff"], 0.6);
    const c = enemyCenter(e, this.aspect);
    this.floater("AUTOCORRECTED!", c.x, c.y - 0.12, "#d4a3ff", 0.9);
  }

  private applyHit(e: Enemy) {
    const s = this.state;
    if (s.phase !== "playing") return;
    const def = MONSTERS[e.kind as RegularKind | "final"];
    const damage = e.isBoss ? 2 : def.damage;
    s.shake = Math.max(s.shake, e.isBoss ? 22 : 12);
    if (this.config.demo) {
      s.player.hurtT = 400;
      return;
    }
    if (s.shield > 0) {
      s.shield -= 1;
      this.emit({ type: "shieldBlock" });
      this.floater("BLOCKED!", 0.14, 0.5, "#8dff6b", 1.2);
      this.burst("spark", e, 18, ["#8dff6b", "#d6ffc9"], 0.8);
      return;
    }
    s.combo = 0;
    s.player.hurtT = 650;
    s.player.mood = "scared";
    s.player.moodT = 800;
    s.flash = { color: "rgba(255,46,85,0.35)", t: 0, dur: 380 };
    if (this.config.mode === "timeattack") {
      s.timeLeft = Math.max(0, s.timeLeft - 3000);
      s.score = Math.max(0, s.score - 50);
      this.floater("-3s", 0.14, 0.45, "#ff2e55", 1.4);
      this.emit({ type: "hit", kind: e.kind, damage: 0, health: s.health });
      return;
    }
    s.health = Math.max(0, s.health - damage);
    this.floater(`-${damage} ♥`, 0.14, 0.45, "#ff2e55", 1.3);
    this.emit({ type: "hit", kind: e.kind, damage, health: s.health });
    if (s.health <= 0) this.startDying(e.kind);
  }

  private startDying(kind: MonsterKind) {
    const s = this.state;
    s.phase = "dying";
    s.endT = 0;
    s.deathBy = kind;
    s.targetId = null;
    s.player.hurtT = 99999;
    s.flash = { color: "rgba(255,46,85,0.55)", t: 0, dur: 900 };
    s.shake = 26;
    this.emit({ type: "dying" });
  }

  private startVictory(title: string, sub: string) {
    const s = this.state;
    if (s.phase !== "playing") return;
    s.phase = "victory";
    s.victory = true;
    s.endT = 0;
    s.targetId = null;
    for (const e of s.enemies) {
      if (e.state !== "die") {
        e.state = "die";
        e.stateT = 0;
        this.killParticles(e, false);
      }
    }
    s.flash = { color: "rgba(255,179,64,0.35)", t: 0, dur: 600 };
    this.pushBanner({ title, sub, tone: "lime", icon: "🏆" });
    this.emit({ type: "victoryStart" });
  }

  // ───────────────────────────── Typing ─────────────────────────────

  getTarget(): Enemy | null {
    const s = this.state;
    if (s.targetId === null) return null;
    return s.enemies.find((e) => e.id === s.targetId) ?? null;
  }

  private targetable(e: Enemy): boolean {
    return e.state !== "die" && e.state !== "attack";
  }

  private findStarting(ch: string, exclude?: number): Enemy | null {
    let best: Enemy | null = null;
    for (const e of this.state.enemies) {
      if (e.id === exclude || !this.targetable(e) || e.typed !== 0) continue;
      if (e.word[0] !== ch) continue;
      // Prefer the most dangerous (closest) monster; power-ups rank last.
      const score = e.kind === "powerup" ? e.x + 1 : e.x;
      const bestScore = best ? (best.kind === "powerup" ? best.x + 1 : best.x) : Infinity;
      if (score < bestScore) best = e;
    }
    return best;
  }

  private closestEnemyX(): number {
    let x = 9;
    for (const e of this.state.enemies) {
      if (e.kind !== "powerup" && e.state !== "die") x = Math.min(x, e.x);
    }
    return x;
  }

  private autoTarget() {
    const s = this.state;
    const cur = this.getTarget();
    if (cur && (!this.targetable(cur) || (s.phase !== "playing"))) s.targetId = null;
    if (s.phase !== "playing") return;
    const t = this.getTarget();
    if (t && t.typed > 0) return;
    // Auto-target the closest real monster
    let best: Enemy | null = null;
    for (const e of s.enemies) {
      if (e.kind === "powerup" || !this.targetable(e)) continue;
      if (!best || e.x < best.x) best = e;
    }
    if (t && t.kind === "powerup" && best === null) return;
    s.targetId = best ? best.id : t?.id ?? null;
  }

  /** Feed a single typed character into the game. */
  typeChar(raw: string) {
    const s = this.state;
    if (s.phase !== "playing" || raw.length !== 1) return;
    const ch = raw.toLowerCase();
    let target = this.getTarget();
    if (target && !this.targetable(target)) target = null;

    if (target && target.typed === 0 && target.word[0] !== ch) {
      const alt = this.findStarting(ch, target.id);
      if (alt) target = alt;
    }
    if (!target) target = this.findStarting(ch);

    if (!target || target.word[target.typed] !== ch) {
      this.mistake(ch, target);
      return;
    }

    s.targetId = target.id;
    if (target.typed === 0) {
      target.wordStart = s.clock;
      target.wordMistakes = 0;
    }
    target.typed += 1;
    s.charsCorrect += 1;
    s.player.typeT = 110;
    this.fireProjectile(ch, target);
    this.emit({ type: "type", char: ch, combo: s.combo });

    if (target.typed >= target.word.length) this.completeWord(target);
  }

  /** Backspace: drop the current lock-on (progress on that word is lost). */
  releaseTarget() {
    const t = this.getTarget();
    if (t && t.typed > 0) {
      t.typed = 0;
      t.wordStart = null;
    }
    this.state.targetId = null;
  }

  private mistake(ch: string, target: Enemy | null) {
    const s = this.state;
    const anyTargetable = s.enemies.some((e) => this.targetable(e));
    if (!anyTargetable) return;
    if (s.forgiveMistakes > 0) {
      s.forgiveMistakes -= 1;
      this.floater("FORGIVEN", 0.16, 0.55, "#d4a3ff", 0.8);
      return;
    }
    s.mistakes += 1;
    if (s.combo >= 5) this.floater("COMBO LOST", 0.16, 0.55, "#ff2e55", 0.85);
    s.combo = 0;
    s.lastWrong = { ch, t: s.clock };
    s.player.mood = "oops";
    s.player.moodT = 450;
    if (target) {
      target.shakeT = 260;
      target.wordMistakes += 1;
    }
    this.emit({ type: "mistake", char: ch });
  }

  private fireProjectile(ch: string, target: Enemy) {
    const m = playerMuzzle(this.aspect);
    const s = this.state;
    if (s.projectiles.length > 30) s.projectiles.shift();
    s.projectiles.push({
      char: ch === " " ? "•" : ch,
      fromX: m.x,
      fromY: m.y,
      targetId: target.id,
      t: 0,
      dur: 140,
      color: target.kind === "powerup" ? "#ffb340" : "#ff9a3d",
    });
  }

  private completeWord(e: Enemy) {
    const s = this.state;
    const mode = MODES[this.config.mode];
    const diff = DIFFICULTIES[this.config.difficulty];
    const len = e.word.length;
    const elapsed = Math.max(1, s.clock - (e.wordStart ?? s.clock - 1000));
    const cps = len / (elapsed / 1000);
    const crit = e.wordMistakes === 0 && len >= 4 && (cps >= 6.5 || Math.random() < 0.07);

    s.combo += 1;
    s.maxCombo = Math.max(s.maxCombo, s.combo);
    s.wordsCompleted += 1;
    s.targetId = null;

    const mult = comboMultiplier(s.combo);
    const base = e.kind === "powerup" ? 8 : e.isBoss ? 22 : 10 * MONSTERS[e.kind as RegularKind].value;
    let points = len * base * mult * mode.scoreMul * diff.scoreMul;
    if (s.clock < s.effects.doubleUntil) points *= 2;
    if (s.clock < s.effects.goldUntil) points *= 3;
    if (crit) points *= 2;
    points = Math.round(points);
    s.score += points;

    const c = enemyCenter(e, this.aspect);
    this.floater(`+${points}`, c.x, c.y - 0.06, crit ? "#ffb340" : "#ffffff", crit ? 1.5 : 1.05);
    if (crit) {
      this.floater("CRITICAL!", c.x, c.y - 0.16, "#ff7a1a", 1.6);
      s.effects.hitstopUntil = s.clock + 90;
      s.shake = Math.max(s.shake, 9);
    }
    s.player.mood = "happy";
    s.player.moodT = 600;

    for (const [n, label] of COMBO_LABELS) {
      if (s.combo === n) {
        this.emit({ type: "combo", combo: n, label });
        this.floater(`${n} COMBO · ${label}`, 0.3, 0.32, "#d4a3ff", 1.3);
      }
    }

    if (e.kind === "powerup") {
      e.state = "die";
      e.stateT = 0;
      this.applyPowerUp(e.powerUp ?? "double", e);
      this.emit({ type: "kill", kind: e.kind, crit, points, combo: s.combo });
      return;
    }

    if (e.isBoss) {
      e.hp -= 1;
      if (e.hp > 0) {
        e.word = e.phrases[e.maxHp - e.hp] ?? pick(e.phrases);
        e.typed = 0;
        e.wordStart = null;
        e.wordMistakes = 0;
        e.hitFlash = 260;
        e.x = Math.min(0.9, e.x + 0.07);
        e.bubble = { text: pick(["OUCH", "IS THAT ALL", "YOU WILL PAY FOR THAT", "MY FACE", "LUCKY SHOT"]), t: 0, dur: 1400 };
        s.shake = Math.max(s.shake, 16);
        this.burst("spark", e, 30, ["#ff7a1a", "#ffb340", "#ffffff"], 1.1);
        this.burst("ring", e, 1, ["#ff7a1a"], 0);
        this.emit({ type: "bossHit", hp: e.hp, maxHp: e.maxHp });
        this.emit({ type: "kill", kind: e.kind, crit, points, combo: s.combo });
        return;
      }
      this.killEnemy(e, crit);
      this.onBossDefeated(e);
      this.emit({ type: "kill", kind: e.kind, crit, points, combo: s.combo });
      return;
    }

    this.killEnemy(e, crit);
    s.kills += 1;
    this.emit({ type: "kill", kind: e.kind, crit, points, combo: s.combo });

    if ((this.config.mode === "survival" || this.config.mode === "hardcore") || this.config.demo) {
      const lvl = 1 + Math.floor(s.kills / 7);
      if (lvl > s.level) this.levelUp(lvl);
    }
  }

  private onBossDefeated(e: Enemy) {
    const s = this.state;
    s.bossActive = false;
    s.bossesDefeated += 1;
    s.kills += 1;
    s.health = Math.min(s.maxHealth, s.health + 1);
    s.flash = { color: "rgba(255,255,255,0.55)", t: 0, dur: 500 };
    s.shake = 30;
    s.effects.hitstopUntil = s.clock + 260;
    const name = this.bossDef?.name ?? MONSTERS[e.kind as RegularKind | "final"].name;
    this.emit({ type: "bossDefeat", name });
    for (let i = 0; i < 4; i++) this.confettiBurst(rand(0.3, 0.9) * this.aspect, rand(0.15, 0.45), 26);
    if (this.config.mode === "boss") {
      s.bossQueueIndex += 1;
      s.level += 2;
      if (s.bossQueueIndex >= BOSSES.length) {
        this.startVictory("ALL BOSSES DEFEATED", "You are the final boss now.");
      } else {
        s.intermission = 3800;
        this.pushBanner({ title: "BOSS DEFEATED", sub: `${name} has been deleted. +1 heart`, tone: "lime", icon: "🏆" });
      }
    } else {
      this.pushBanner({ title: "BOSS DEFEATED", sub: `${name} has been deleted. +1 heart`, tone: "lime", icon: "🏆" });
    }
  }

  private killEnemy(e: Enemy, crit: boolean) {
    e.state = "die";
    e.stateT = 0;
    e.killedByCrit = crit;
    this.killParticles(e, crit);
    const s = this.state;
    s.shake = Math.max(s.shake, e.isBoss ? 30 : 5);
    if (Math.random() < 0.3 && !e.isBoss) {
      const def = MONSTERS[e.kind as RegularKind];
      const c = enemyCenter(e, this.aspect);
      this.floater(`"${pick(def.defeat)}"`, c.x, c.y - 0.22, def.color, 0.7);
    }
  }

  private killParticles(e: Enemy, crit: boolean) {
    const m = crit ? 1.6 : 1;
    switch (e.kind) {
      case "zombie":
        this.burst("pixel", e, 26 * m, ["#8dff6b", "#5fbf4a", "#3d6b33", "#b452ff"], 0.9);
        break;
      case "chicken":
        this.burst("feather", e, 22 * m, ["#ffffff", "#f3ecff", "#ffe2c6"], 0.7);
        this.burst("nugget", e, 2, ["#e3a33a"], 0.8);
        break;
      case "corporate":
        this.burst("paper", e, 18 * m, ["#ffffff", "#e8e4f5", "#ffd27a"], 0.9);
        break;
      case "demon":
        this.burst("keycap", e, 14 * m, ["#b452ff", "#ff7a1a", "#3a2161"], 1);
        break;
      case "final":
        this.burst("spark", e, 60, ["#ff2e55", "#ff7a1a", "#ffb340", "#ffffff"], 1.6);
        this.burst("pixel", e, 40, ["#ff2e55", "#b452ff", "#6fe7ff"], 1.3);
        break;
      case "powerup":
        this.burst("spark", e, 24, [POWERUPS[e.powerUp ?? "double"].color, "#ffffff"], 0.9);
        break;
    }
    if (e.isBoss && e.kind !== "final") this.burst("spark", e, 50, ["#ff7a1a", "#ffb340", "#ffffff"], 1.5);
    this.burst("spark", e, 10 * m, ["#ff9a3d", "#ffd27a"], 0.9);
    this.burst("ring", e, 1, [crit ? "#ffb340" : "#ff7a1a"], 0);
  }

  private applyPowerUp(kind: PowerUpKind, e: Enemy) {
    const s = this.state;
    this.killParticles(e, false);
    this.emit({ type: "powerup", kind });
    const label = POWERUPS[kind].label;
    this.floater(label, e.x, 0.3, POWERUPS[kind].color, 1.4);
    switch (kind) {
      case "freeze":
        s.effects.slowmoUntil = s.clock + 6000;
        break;
      case "double":
        s.effects.doubleUntil = s.clock + 10000;
        break;
      case "shield":
        s.shield = Math.min(3, s.shield + 1);
        break;
      case "heal":
        if (this.config.mode === "timeattack") {
          s.timeLeft += 3000;
          this.floater("+3s", 0.14, 0.4, "#8dff6b", 1.3);
        } else {
          s.health = Math.min(s.maxHealth, s.health + 1);
          this.burst("heart", e, 8, ["#ff2e55", "#ff7a9a"], 0.6);
        }
        break;
      case "nuke": {
        s.flash = { color: "rgba(255,200,120,0.6)", t: 0, dur: 550 };
        s.shake = 26;
        let bonus = 0;
        for (const m of s.enemies) {
          if (m.state === "die" || m.isBoss || m.kind === "powerup") continue;
          bonus += m.word.length * 5;
          s.kills += 1;
          this.killEnemy(m, false);
        }
        if (bonus) {
          s.score += bonus;
          this.floater(`NUKE +${bonus}`, 0.5, 0.4, "#ff7a1a", 1.5);
        }
        break;
      }
    }
  }

  // ───────────────────────────── Effects ─────────────────────────────

  private addParticle(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    o: { color: string; life: number; size: number; gravity?: number; vr?: number; char?: string },
  ) {
    const s = this.state;
    if (s.particles.length >= MAX_PARTICLES) s.particles.shift();
    s.particles.push({
      kind,
      x,
      y,
      vx,
      vy,
      life: o.life,
      maxLife: o.life,
      size: o.size,
      rot: Math.random() * Math.PI * 2,
      vr: o.vr ?? rand(-6, 6),
      color: o.color,
      gravity: o.gravity ?? 0.9,
      char: o.char,
    });
  }

  /** Spawn particles from an enemy's center. Coordinates are in arena-height units. */
  private burst(kind: ParticleKind, e: Enemy, count: number, colors: string[], power: number) {
    const c = enemyCenter(e, this.aspect);
    const cx = c.x * this.aspect;
    const cy = c.y;
    const u = uHeight(this.aspect);
    const n = kind === "ring" || kind === "nugget" ? count : Math.max(1, Math.round(count * this.particleMul));
    const keys = "qwertyasdfzxcv<>/;".split("");
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.15, 0.6) * power;
      const color = pick(colors);
      switch (kind) {
        case "ring":
          this.addParticle("ring", cx, cy, 0, 0, { color, life: 0.45, size: 4 * u * e.scale, gravity: 0, vr: 0 });
          break;
        case "feather":
          this.addParticle("feather", cx + rand(-3, 3) * u, cy, Math.cos(a) * sp * 0.6, -Math.abs(Math.sin(a)) * sp - 0.1, {
            color,
            life: rand(0.9, 1.5),
            size: rand(1.2, 2.2) * u,
            gravity: 0.18,
          });
          break;
        case "nugget":
          this.addParticle("nugget", cx, cy, rand(-0.25, 0.25), rand(-0.7, -0.45), { color, life: 1.2, size: 2 * u, gravity: 1.6 });
          break;
        case "paper":
          this.addParticle("paper", cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 0.25, {
            color,
            life: rand(0.9, 1.4),
            size: rand(1.6, 2.6) * u,
            gravity: 0.35,
          });
          break;
        case "keycap":
          this.addParticle("keycap", cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 0.3, {
            color,
            life: rand(0.8, 1.2),
            size: rand(2, 3) * u,
            gravity: 1.2,
            char: pick(keys),
          });
          break;
        case "pixel":
          this.addParticle("pixel", cx + rand(-4, 4) * u, cy + rand(-6, 6) * u, Math.cos(a) * sp * 0.8, Math.sin(a) * sp * 0.8 - 0.1, {
            color,
            life: rand(0.5, 0.95),
            size: rand(0.8, 1.6) * u,
            gravity: 0.6,
            vr: 0,
          });
          break;
        case "dirt":
          this.addParticle("dirt", cx + rand(-5, 5) * u, cy + 8 * u, rand(-0.15, 0.15), rand(-0.45, -0.15), {
            color,
            life: rand(0.5, 0.9),
            size: rand(0.6, 1.3) * u,
            gravity: 1.4,
          });
          break;
        case "smoke":
          this.addParticle("smoke", cx + rand(-3, 3) * u, cy + rand(-3, 3) * u, Math.cos(a) * sp * 0.2, -rand(0.05, 0.15), {
            color,
            life: rand(0.6, 1),
            size: rand(2.5, 4.5) * u,
            gravity: -0.05,
          });
          break;
        case "heart":
          this.addParticle("heart", cx + rand(-3, 3) * u, cy, rand(-0.1, 0.1), -rand(0.2, 0.4), { color, life: 1.1, size: 2 * u, gravity: -0.05, vr: 0 });
          break;
        default:
          this.addParticle("spark", cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, { color, life: rand(0.3, 0.7), size: rand(0.5, 1.1) * u, gravity: 0.4 });
      }
    }
  }

  private confettiBurst(x: number, y: number, count: number) {
    const colors = ["#ff7a1a", "#b452ff", "#ff2e55", "#8dff6b", "#6fe7ff", "#ffb340"];
    const u = uHeight(this.aspect);
    const n = Math.round(count * this.particleMul);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.2, 0.6);
      this.addParticle("confetti", x, y, Math.cos(a) * sp, Math.sin(a) * sp - 0.3, {
        color: pick(colors),
        life: rand(1.2, 2),
        size: rand(0.8, 1.4) * u,
        gravity: 0.5,
        vr: rand(-10, 10),
      });
    }
  }

  private floater(text: string, x: number, y: number, color: string, size: number) {
    const s = this.state;
    if (s.floaters.length > 14) s.floaters.shift();
    s.floaters.push({ text, x, y, t: 0, dur: 1100, color, size });
  }

  private updateParticles(dts: number) {
    const s = this.state;
    for (const p of s.particles) {
      p.life -= dts;
      p.vy += p.gravity * dts;
      if (p.kind === "feather") p.vx += Math.sin(p.life * 6) * 0.02;
      p.x += p.vx * dts;
      p.y += p.vy * dts;
      p.rot += p.vr * dts;
      if (p.kind !== "smoke" && p.kind !== "ring" && p.kind !== "heart" && p.y > 0.95) {
        p.y = 0.95;
        p.vy *= -0.35;
        p.vx *= 0.7;
      }
    }
    s.particles = s.particles.filter((p) => p.life > 0);
  }

  private updateFloaters(dt: number) {
    const s = this.state;
    for (const f of s.floaters) f.t += dt;
    s.floaters = s.floaters.filter((f) => f.t < f.dur);
  }

  private updateProjectiles(dt: number) {
    const s = this.state;
    for (const p of s.projectiles) p.t += dt;
    s.projectiles = s.projectiles.filter((p) => p.t < p.dur);
  }

  // ───────────────────────────── Demo bot ─────────────────────────────

  private runBot(dt: number) {
    this.botTimer -= dt;
    if (this.botTimer > 0) return;
    this.botTimer = rand(105, 190);
    const t = this.getTarget();
    if (!t) return;
    // Only start typing once the monster is properly on screen.
    if (t.typed === 0 && t.x > 0.82) return;
    const ch = Math.random() < 0.03 ? pick("zqxj".split("")) : t.word[t.typed];
    this.typeChar(ch);
  }

  // ───────────────────────────── Read-outs ─────────────────────────────

  /** Milliseconds of actual play (excludes the death / victory sequence). */
  activeMs(): number {
    const s = this.state;
    return s.phase === "playing" ? s.clock : Math.max(0, s.clock - s.endT);
  }

  wpm(): number {
    const s = this.state;
    const minutes = Math.max(this.activeMs(), 4000) / 60000;
    return Math.round(s.charsCorrect / 5 / minutes);
  }

  accuracy(): number {
    const s = this.state;
    const total = s.charsCorrect + s.mistakes;
    return total === 0 ? 100 : Math.round((s.charsCorrect / total) * 1000) / 10;
  }

  snapshot(): HudSnapshot {
    const s = this.state;
    const boss = s.enemies.find((e) => e.isBoss && e.state !== "die");
    const frac = (until: number, dur: number) => clamp((until - s.clock) / dur, 0, 1);
    return {
      score: s.score,
      health: s.health,
      maxHealth: s.maxHealth,
      shield: s.shield,
      combo: s.combo,
      multiplier: comboMultiplier(s.combo),
      level: s.level,
      wpm: this.wpm(),
      accuracy: this.accuracy(),
      elapsed: this.activeMs(),
      timeLeft: s.timeLeft,
      slowmo: frac(s.effects.slowmoUntil, 6000),
      double: frac(s.effects.doubleUntil, 10000),
      surge: frac(s.effects.surgeUntil, 7000),
      gold: frac(s.effects.goldUntil, 8000),
      bossHp: boss?.hp ?? 0,
      bossMaxHp: boss?.maxHp ?? 0,
      bossName: boss ? this.bossDef?.title ?? "BOSS" : null,
      bossesDefeated: s.bossesDefeated,
      bossTotal: BOSSES.length,
    };
  }

  result(): GameResult {
    const s = this.state;
    return {
      mode: this.config.mode,
      difficulty: this.config.difficulty,
      duration: this.config.duration,
      score: s.score,
      wpm: this.wpm(),
      accuracy: this.accuracy(),
      words: s.wordsCompleted,
      survivalMs: Math.round(this.activeMs()),
      maxCombo: s.maxCombo,
      level: s.level,
      victory: s.victory,
      deathBy: s.deathBy,
      bossesDefeated: s.bossesDefeated,
      date: Date.now(),
    };
  }
}
