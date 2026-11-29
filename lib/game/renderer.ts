import { drawMonster, drawPlayer, drawPowerUp, drawShadow, OUTLINE } from "./art";
import {
  enemyCenter,
  enemyDepth,
  enemyFeetY,
  enemyTopY,
  PLAYER_FEET_Y,
  PLAYER_X,
  uPixels,
} from "./layout";
import { POWERUPS } from "./monsters";
import type { Enemy, GameState, Particle } from "./types";

export interface RenderOptions {
  reducedMotion: boolean;
  screenShake: boolean;
}

const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
const DISPLAY = '"Bungee", Impact, sans-serif';
const SANS = '"Space Grotesk", system-ui, sans-serif';

interface Star {
  x: number;
  y: number;
  r: number;
  tw: number;
}

/** Draws the whole arena from a GameState. Holds cached background layers. */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private W = 1;
  private H = 1;
  private dpr = 1;
  private sky: HTMLCanvasElement | null = null;
  private skylineFar: HTMLCanvasElement | null = null;
  private skylineNear: HTMLCanvasElement | null = null;
  private stars: Star[] = [];
  opts: RenderOptions;

  constructor(private canvas: HTMLCanvasElement, opts: RenderOptions) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D not supported");
    this.ctx = ctx;
    this.opts = opts;
  }

  get aspect() {
    return this.W / this.H;
  }

  resize(cssW: number, cssH: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(1, Math.floor(cssW));
    this.H = Math.max(1, Math.floor(cssH));
    this.dpr = dpr;
    this.canvas.width = Math.floor(this.W * dpr);
    this.canvas.height = Math.floor(this.H * dpr);
    this.buildBackground();
  }

  // ───────────────────────────── Background ─────────────────────────────

  private horizon() {
    return this.H * 0.6;
  }

  private buildBackground() {
    const { W, H } = this;
    const hz = this.horizon();
    const mk = (w: number, h: number) => {
      const c = document.createElement("canvas");
      c.width = Math.ceil(w * this.dpr);
      c.height = Math.ceil(h * this.dpr);
      const x = c.getContext("2d")!;
      x.scale(this.dpr, this.dpr);
      return [c, x] as const;
    };

    // Sky + moon
    const [sky, s] = mk(W, H);
    const g = s.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, "#07030f");
    g.addColorStop(0.55, "#170a2b");
    g.addColorStop(1, "#3b1152");
    s.fillStyle = g;
    s.fillRect(0, 0, W, H);
    const hg = s.createRadialGradient(W * 0.55, hz, 0, W * 0.55, hz, W * 0.6);
    hg.addColorStop(0, "rgba(255,90,60,0.35)");
    hg.addColorStop(1, "rgba(255,90,60,0)");
    s.fillStyle = hg;
    s.fillRect(0, 0, W, hz + 2);
    const mr = H * 0.1;
    const mx = W * 0.8;
    const my = H * 0.2;
    const halo = s.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.2);
    halo.addColorStop(0, "rgba(180,82,255,0.35)");
    halo.addColorStop(1, "rgba(180,82,255,0)");
    s.fillStyle = halo;
    s.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    const mg = s.createLinearGradient(mx, my - mr, mx, my + mr);
    mg.addColorStop(0, "#ffe2b0");
    mg.addColorStop(1, "#ff8a4a");
    s.fillStyle = mg;
    s.beginPath();
    s.arc(mx, my, mr, 0, Math.PI * 2);
    s.fill();
    // moon stripes (synthwave sun-moon)
    s.fillStyle = "#1f0c36";
    for (let i = 0; i < 4; i++) {
      const yy = my + mr * (0.15 + i * 0.22);
      s.fillRect(mx - mr, yy, mr * 2, mr * (0.04 + i * 0.025));
    }
    s.fillStyle = "rgba(160,60,40,0.35)";
    s.beginPath();
    s.arc(mx - mr * 0.35, my - mr * 0.3, mr * 0.18, 0, Math.PI * 2);
    s.arc(mx + mr * 0.3, my - mr * 0.45, mr * 0.1, 0, Math.PI * 2);
    s.fill();
    this.sky = sky;

    this.stars = Array.from({ length: Math.round((W * hz) / 5000) }, () => ({
      x: Math.random() * W,
      y: Math.random() * hz * 0.9,
      r: Math.random() * 1.3 + 0.3,
      tw: Math.random() * Math.PI * 2,
    }));

    // Skylines (tileable: drawn across exactly W)
    const city = (color: string, minH: number, maxH: number, windows: boolean) => {
      const [c, x] = mk(W, hz);
      x.fillStyle = color;
      let px = 0;
      while (px < W) {
        const bw = Math.max(18, W * (0.025 + Math.random() * 0.045));
        const bh = hz * (minH + Math.random() * (maxH - minH));
        const w = Math.min(bw, W - px);
        x.fillRect(px, hz - bh, w, bh);
        if (Math.random() < 0.25) x.fillRect(px + w * 0.4, hz - bh - hz * 0.05, Math.max(2, w * 0.08), hz * 0.05);
        if (windows) {
          for (let wy = hz - bh + 6; wy < hz - 4; wy += 7) {
            for (let wx = px + 4; wx < px + w - 4; wx += 6) {
              if (Math.random() < 0.12) {
                x.fillStyle = Math.random() < 0.6 ? "rgba(255,122,26,0.75)" : "rgba(180,82,255,0.75)";
                x.fillRect(wx, wy, 2, 3);
              }
            }
          }
          x.fillStyle = color;
        }
        px += w + Math.random() * 4;
      }
      return c;
    };
    this.skylineFar = city("#24103d", 0.12, 0.3, false);
    this.skylineNear = city("#150a26", 0.08, 0.22, true);
  }

  private drawBackground(state: GameState, time: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const hz = this.horizon();
    const still = this.opts.reducedMotion;
    if (this.sky) ctx.drawImage(this.sky, 0, 0, W, H);

    // twinkling stars
    ctx.fillStyle = "#ffffff";
    for (const st of this.stars) {
      const a = still ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0012 + st.tw));
      ctx.globalAlpha = a;
      ctx.fillRect(st.x, st.y, st.r, st.r);
    }
    ctx.globalAlpha = 1;

    const scroll = still ? 0 : state.scroll;
    const tile = (img: HTMLCanvasElement | null, speed: number) => {
      if (!img) return;
      const off = ((scroll * speed) % W + W) % W;
      ctx.drawImage(img, off - W, 0, W, hz);
      ctx.drawImage(img, off, 0, W, hz);
    };
    tile(this.skylineFar, 0.004);
    tile(this.skylineNear, 0.012);

    // floor
    const fg = ctx.createLinearGradient(0, hz, 0, H);
    fg.addColorStop(0, "#2a0f45");
    fg.addColorStop(0.35, "#160926");
    fg.addColorStop(1, "#08040f");
    ctx.fillStyle = fg;
    ctx.fillRect(0, hz, W, H - hz);

    // perspective grid
    const vpX = W * 0.62;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hz, W, H - hz);
    ctx.clip();
    ctx.strokeStyle = "rgba(180,82,255,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -14; i <= 14; i++) {
      const bx = vpX + i * W * 0.11;
      ctx.moveTo(vpX + (bx - vpX) * 0.02, hz);
      ctx.lineTo(vpX + (bx - vpX) * 2.4, H);
    }
    ctx.stroke();
    const phase = still ? 0 : ((scroll * 0.0009) % 1 + 1) % 1;
    for (let i = 0; i < 12; i++) {
      const k = (i + phase) / 12;
      const y = hz + Math.pow(k, 2.2) * (H - hz);
      ctx.strokeStyle = `rgba(180,82,255,${0.08 + k * 0.32})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();

    // glowing horizon line
    const lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, "rgba(255,122,26,0)");
    lg.addColorStop(0.5, "rgba(255,122,26,0.9)");
    lg.addColorStop(1, "rgba(255,46,85,0.2)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, hz - 1, W, 2);

    // danger glow near the player
    const closest = state.enemies.reduce((m, e) => (e.kind !== "powerup" && e.state !== "die" ? Math.min(m, e.x) : m), 9);
    if (closest < 0.45) {
      const k = Math.min(1, (0.45 - closest) / 0.25);
      const pulse = still ? 1 : 0.75 + Math.sin(time * 0.012) * 0.25;
      const dg = ctx.createRadialGradient(PLAYER_X * W, PLAYER_FEET_Y * H, 0, PLAYER_X * W, PLAYER_FEET_Y * H, H * 0.45);
      dg.addColorStop(0, `rgba(255,46,85,${0.28 * k * pulse})`);
      dg.addColorStop(1, "rgba(255,46,85,0)");
      ctx.fillStyle = dg;
      ctx.fillRect(0, hz, W, H - hz);
    }
  }

  // ───────────────────────────── Frame ─────────────────────────────

  render(state: GameState, time: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const u = uPixels(W, H);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    ctx.save();
    if (this.opts.screenShake && !this.opts.reducedMotion && state.shake > 0.3) {
      const m = Math.min(state.shake, 30) * (H / 600);
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    this.drawBackground(state, time);

    // Characters, back to front
    type Drawable = { y: number; draw: () => void };
    const list: Drawable[] = [];
    for (const e of state.enemies) {
      if (e.kind === "powerup") continue;
      list.push({ y: enemyFeetY(e) + (e.isBoss ? 0.001 : 0), draw: () => this.drawEnemy(e, u) });
    }
    list.push({ y: PLAYER_FEET_Y, draw: () => this.drawPlayerChar(state, u, time) });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw();

    // Power-ups (sky)
    for (const e of state.enemies) {
      if (e.kind !== "powerup") continue;
      const c = enemyCenter(e, this.aspect);
      ctx.save();
      ctx.translate(c.x * W, c.y * H);
      if (e.state === "die") {
        const k = Math.min(1, e.stateT / 400);
        ctx.globalAlpha = 1 - k;
        ctx.scale(1 + k, 1 + k);
      }
      drawPowerUp(ctx, e.powerUp ?? "double", u, e.age, POWERUPS[e.powerUp ?? "double"].color);
      ctx.restore();
    }

    this.drawProjectiles(state, u);
    this.drawParticles(state.particles, u);

    // Labels & bubbles on top of everything
    const labelY = this.layoutLabels(state, u);
    // non-targets first so the target label is always on top
    for (const e of state.enemies) if (this.showLabel(state, e) && e.id !== state.targetId) this.drawLabel(state, e, u, time, labelY.get(e.id));
    const tgt = state.enemies.find((e) => e.id === state.targetId && this.showLabel(state, e));
    if (tgt) this.drawLabel(state, tgt, u, time, labelY.get(tgt.id));
    for (const e of state.enemies) if (e.bubble && e.state !== "die") this.drawBubble(e, u);
    this.drawFloaters(state, u);
    ctx.restore();

    this.drawScreenEffects(state, time);
  }

  private drawEnemy(e: Enemy, u: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const depth = enemyDepth(e);
    const x = e.x * W;
    const y = enemyFeetY(e) * H;
    const scale = depth * e.scale;
    ctx.save();
    ctx.translate(x, y);
    if (e.state !== "die" || e.stateT < 200) {
      drawShadow(ctx, u * scale, e.kind === "final" ? 16 : 8, e.kind === "demon" ? 0.25 : 0.45);
    }
    if (e.shakeT > 0) ctx.translate(Math.sin(e.shakeT * 0.25) * 1.2 * u, 0);
    drawMonster(ctx, e.kind, u * scale, {
      t: e.age,
      state: e.state,
      stateT: e.stateT,
      boss: e.isBoss,
      seed: e.seed,
      hit: e.hitFlash,
      crit: e.killedByCrit,
    });
    ctx.restore();
  }

  private drawPlayerChar(state: GameState, u: number, time: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    ctx.save();
    ctx.translate(PLAYER_X * W, PLAYER_FEET_Y * H);
    drawShadow(ctx, u, 8);
    // shield bubble
    if (state.shield > 0) {
      const r = 15 * u;
      const g = ctx.createRadialGradient(0, -12 * u, r * 0.6, 0, -12 * u, r);
      g.addColorStop(0, "rgba(141,255,107,0)");
      g.addColorStop(1, `rgba(141,255,107,${0.25 + Math.sin(time * 0.006) * 0.08})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -12 * u, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(141,255,107,0.6)";
      ctx.lineWidth = 0.4 * u;
      ctx.stroke();
    }
    drawPlayer(ctx, u, {
      t: time,
      hurtT: state.player.hurtT,
      typeT: state.player.typeT,
      mood: state.player.mood,
      dead: state.phase === "dying" || (state.phase === "over" && !state.victory),
      deadT: state.phase === "dying" ? state.endT : 3000,
      win: state.victory,
      running: true,
    });
    ctx.restore();
  }

  private drawProjectiles(state: GameState, u: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    ctx.save();
    ctx.font = `800 ${Math.max(12, 2.6 * u)}px ${MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of state.projectiles) {
      const target = state.enemies.find((e) => e.id === p.targetId);
      const tc = target ? enemyCenter(target, this.aspect) : { x: p.fromX + 0.3, y: p.fromY };
      const k = Math.min(1, p.t / p.dur);
      const ease = 1 - Math.pow(1 - k, 2);
      const x = (p.fromX + (tc.x - p.fromX) * ease) * W;
      const y = (p.fromY + (tc.y - p.fromY) * ease) * H - Math.sin(k * Math.PI) * 4 * u;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 3 * u);
      g.addColorStop(0, "rgba(255,170,60,0.8)");
      g.addColorStop(1, "rgba(255,120,30,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 3 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff6e6";
      ctx.fillText(p.char, x, y);
    }
    ctx.restore();
  }

  private drawParticles(ps: Particle[], u: number) {
    const ctx = this.ctx;
    const H = this.H;
    for (const p of ps) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      const x = p.x * H;
      const y = p.y * H;
      const s = p.size * H;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(x, y);
      switch (p.kind) {
        case "spark":
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, s * (0.5 + a * 0.6), 0, Math.PI * 2);
          ctx.fill();
          break;
        case "ring": {
          const k = 1 - a;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, 1.2 * u * a);
          ctx.beginPath();
          ctx.arc(0, 0, s * (1 + k * 4), 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case "smoke":
          ctx.globalAlpha = a * 0.5;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, s * (1.4 - a * 0.4), 0, Math.PI * 2);
          ctx.fill();
          break;
        case "feather":
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s, s * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(18,7,31,0.4)";
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(-s, 0);
          ctx.lineTo(s, 0);
          ctx.stroke();
          break;
        case "paper":
          ctx.rotate(p.rot);
          ctx.scale(Math.cos(p.rot * 2), 1);
          ctx.fillStyle = p.color;
          ctx.fillRect(-s * 0.6, -s * 0.8, s * 1.2, s * 1.6);
          ctx.fillStyle = "rgba(18,7,31,0.35)";
          for (let i = 0; i < 3; i++) ctx.fillRect(-s * 0.4, -s * 0.5 + i * s * 0.4, s * 0.8, s * 0.08);
          break;
        case "keycap":
          ctx.rotate(p.rot);
          ctx.fillStyle = OUTLINE;
          ctx.beginPath();
          ctx.roundRect(-s / 2 - 1, -s / 2 - 1, s + 2, s + 2, s * 0.25);
          ctx.fill();
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.2);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 ${s * 0.6}px ${MONO}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.char ?? "?", 0, 0);
          break;
        case "nugget":
          ctx.rotate(p.rot);
          ctx.fillStyle = OUTLINE;
          ctx.beginPath();
          ctx.ellipse(0, 0, s * 1.1, s * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, s, s * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#c27a1f";
          ctx.fillRect(-s * 0.3, -s * 0.2, s * 0.2, s * 0.2);
          ctx.fillRect(s * 0.2, s * 0.1, s * 0.2, s * 0.2);
          break;
        case "heart":
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.6);
          ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.6, -s * 1.2, 0, -s * 0.4);
          ctx.bezierCurveTo(s * 0.6, -s * 1.2, s * 1.4, -s * 0.2, 0, s * 0.6);
          ctx.fill();
          break;
        case "confetti":
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.rot * 1.7));
          ctx.fillStyle = p.color;
          ctx.fillRect(-s, -s * 0.45, s * 2, s * 0.9);
          break;
        default:
          ctx.fillStyle = p.color;
          ctx.fillRect(-s / 2, -s / 2, s, s);
      }
      ctx.restore();
    }
  }

  private wrap(word: string, maxChars: number): string[] {
    if (word.length <= maxChars) return [word];
    // break at the space closest to the middle (keeping the space at line end)
    let best = -1;
    for (let i = 0; i < word.length; i++) {
      if (word[i] === " " && (best < 0 || Math.abs(i - word.length / 2) < Math.abs(best - word.length / 2))) best = i;
    }
    if (best < 0) return [word];
    return [word.slice(0, best + 1), word.slice(best + 1)];
  }

  /** Measures a label pill and its natural position above the monster. */
  private measureLabel(e: Enemy, u: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const fontPx = Math.round(Math.max(13, (e.isBoss ? 3.1 : 2.75) * u));
    ctx.font = `700 ${fontPx}px ${MONO}`;
    const cw = ctx.measureText("M").width;
    const maxChars = Math.max(8, Math.floor((W * 0.8) / cw));
    const lines = this.wrap(e.word, maxChars);
    const longest = Math.max(...lines.map((l) => l.length));
    const padX = fontPx * 0.6;
    const lineH = fontPx * 1.3;
    const pw = longest * cw + padX * 2;
    const ph = lines.length * lineH + fontPx * 0.45;
    const top = enemyTopY(e, this.aspect) * H;
    let cx = e.x * W;
    cx = Math.max(pw / 2 + 6, Math.min(W - pw / 2 - 6, cx));
    let y = top - ph - 1.4 * u;
    // keep clear of the HUD strip at the top of the arena
    y = Math.max(H * 0.14, y);
    return { fontPx, cw, lines, lineH, pw, ph, cx, y, top };
  }

  private showLabel(state: GameState, e: Enemy) {
    if (e.state === "die" || e.state === "attack") return false;
    return state.phase === "playing";
  }

  /** Places labels so they never overlap: the target first, then closest monsters. */
  private layoutLabels(state: GameState, u: number): Map<number, number> {
    const out = new Map<number, number>();
    const items = state.enemies
      .filter((e) => this.showLabel(state, e))
      .map((e) => ({ e, m: this.measureLabel(e, u) }))
      .sort((a, b) => {
        if (a.e.id === state.targetId) return -1;
        if (b.e.id === state.targetId) return 1;
        if (a.e.isBoss !== b.e.isBoss) return a.e.isBoss ? -1 : 1;
        return a.e.x - b.e.x;
      });
    const placed: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const gap = 4;
    for (const { e, m } of items) {
      let y = m.y;
      const x0 = m.cx - m.pw / 2;
      const x1 = m.cx + m.pw / 2;
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.find((r) => x0 < r.x1 + gap && x1 > r.x0 - gap && y < r.y1 + gap && y + m.ph > r.y0 - gap);
        if (!hit) break;
        y = hit.y0 - m.ph - gap - 2;
      }
      if (y < this.H * 0.12) y = m.y; // no room above: accept the overlap rather than leave the screen
      placed.push({ x0, x1, y0: y, y1: y + m.ph });
      out.set(e.id, y);
    }
    return out;
  }

  private drawLabel(state: GameState, e: Enemy, u: number, time: number, forcedY?: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    const isTarget = state.targetId === e.id;
    const { fontPx, cw, lines, lineH, pw, ph, cx, y: naturalY, top } = this.measureLabel(e, u);
    ctx.font = `700 ${fontPx}px ${MONO}`;
    const y = forcedY ?? naturalY;
    const wrongRecent = isTarget && state.lastWrong && state.clock - state.lastWrong.t < 260;
    let shake = 0;
    if (e.shakeT > 0) shake = Math.sin(e.shakeT * 0.3) * 4;
    const x0 = cx - pw / 2 + shake;
    const entering = e.state === "enter" ? Math.min(1, e.stateT / 300) : 1;

    ctx.save();
    ctx.globalAlpha = entering;
    // pill
    if (isTarget) {
      ctx.shadowColor = wrongRecent ? "rgba(255,46,85,0.9)" : "rgba(255,122,26,0.85)";
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.roundRect(x0, y, pw, ph, Math.min(ph / 2, fontPx * 0.7));
    ctx.fillStyle = isTarget ? "rgba(24,10,40,0.94)" : e.kind === "powerup" ? "rgba(40,24,10,0.85)" : "rgba(14,8,25,0.78)";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = isTarget ? 2 : 1;
    ctx.strokeStyle = wrongRecent
      ? "#ff2e55"
      : isTarget
        ? "#ff7a1a"
        : e.kind === "powerup"
          ? POWERUPS[e.powerUp ?? "double"].color
          : e.isBoss
            ? "rgba(255,46,85,0.7)"
            : "rgba(212,163,255,0.28)";
    ctx.stroke();

    // leader line when the label was pushed up to avoid another label
    if (y < naturalY - 2) {
      ctx.strokeStyle = isTarget ? "rgba(255,122,26,0.7)" : "rgba(212,163,255,0.3)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(Math.max(x0 + 10, Math.min(x0 + pw - 10, e.x * W)), y + ph + 6);
      ctx.lineTo(e.x * W, top - u);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // pointer triangle
    const triX = Math.max(x0 + 10, Math.min(x0 + pw - 10, e.x * W));
    ctx.beginPath();
    ctx.moveTo(triX - 5, y + ph);
    ctx.lineTo(triX + 5, y + ph);
    ctx.lineTo(triX, y + ph + 6);
    ctx.closePath();
    ctx.fillStyle = isTarget ? "#ff7a1a" : "rgba(212,163,255,0.35)";
    ctx.fill();

    // text with per-character highlighting
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    let idx = 0;
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const ly = y + fontPx * 0.25 + lineH * li + lineH / 2;
      let lx = cx - (line.length * cw) / 2 + shake;
      for (let i = 0; i < line.length; i++, idx++) {
        const ch = line[i];
        const typed = idx < e.typed;
        const next = idx === e.typed && isTarget;
        if (typed) ctx.fillStyle = "#ff8a2a";
        else if (next && wrongRecent) ctx.fillStyle = "#ff2e55";
        else if (isTarget) ctx.fillStyle = "#ffffff";
        else ctx.fillStyle = e.kind === "powerup" ? "#ffe2b0" : "#cbbde6";
        ctx.fillText(ch === " " ? "·" : ch, lx, ly);
        if (next) {
          const blink = Math.floor(time / 380) % 2 === 0 || this.opts.reducedMotion;
          if (blink) ctx.fillRect(lx, ly + fontPx * 0.55, cw - 1, 2);
        }
        lx += cw;
      }
    }

    ctx.restore();

    // target reticle around the monster
    if (isTarget) {
      const c = enemyCenter(e, this.aspect);
      const r = (e.kind === "powerup" ? 6 : 9 * e.scale * enemyDepth(e)) * u;
      const rot = this.opts.reducedMotion ? 0 : time * 0.003;
      ctx.save();
      ctx.translate(c.x * W, c.y * H);
      ctx.rotate(rot);
      ctx.strokeStyle = wrongRecent ? "rgba(255,46,85,0.9)" : "rgba(255,122,26,0.75)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, r, i * (Math.PI / 2) + 0.25, i * (Math.PI / 2) + Math.PI / 2 - 0.25);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawBubble(e: Enemy, u: number) {
    const b = e.bubble;
    if (!b) return;
    const ctx = this.ctx;
    const { W, H } = this;
    const k = b.t / b.dur;
    const pop = this.opts.reducedMotion ? 1 : Math.min(1, b.t / 140);
    const alpha = k > 0.85 ? (1 - k) / 0.15 : 1;
    const fontPx = Math.round(Math.max(11, 2.1 * u));
    ctx.save();
    ctx.font = `700 ${fontPx}px ${SANS}`;
    const text = b.text.toUpperCase();
    const tw = ctx.measureText(text).width;
    const bw = tw + fontPx * 1.2;
    const bh = fontPx * 1.9;
    const c = enemyCenter(e, this.aspect);
    let x = c.x * W + 4 * u * e.scale;
    let y = enemyTopY(e, this.aspect) * H - bh - 9 * u;
    x = Math.max(6, Math.min(W - bw - 6, x));
    y = Math.max(4, y);
    ctx.globalAlpha = alpha;
    ctx.translate(x + bw / 2, y + bh / 2);
    ctx.scale(pop, pop);
    ctx.translate(-bw / 2, -bh / 2);
    ctx.beginPath();
    ctx.roundRect(0, 0, bw, bh, bh / 2);
    ctx.moveTo(bw * 0.25, bh - 1);
    ctx.lineTo(bw * 0.18, bh + 7);
    ctx.lineTo(bw * 0.38, bh - 1);
    const attack = e.state === "attack";
    ctx.fillStyle = attack ? "#ff2e55" : "#fff6ea";
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = attack ? "#ffffff" : "#1d0a2e";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, bw / 2, bh / 2 + 1);
    ctx.restore();
  }

  private drawFloaters(state: GameState, u: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of state.floaters) {
      const k = f.t / f.dur;
      const pop = this.opts.reducedMotion ? 1 : k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : 1.2 - Math.min(0.2, (k - 0.12) * 0.5);
      const alpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      const size = Math.max(12, 2.4 * u * f.size);
      const quote = f.text.startsWith('"');
      ctx.font = quote ? `italic 700 ${size * 0.9}px ${SANS}` : `${size}px ${DISPLAY}`;
      const x = Math.max(60, Math.min(W - 60, f.x * W));
      const y = f.y * H - k * 7 * u;
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ctx.lineWidth = Math.max(3, size * 0.18);
      ctx.strokeStyle = "rgba(10,4,20,0.9)";
      ctx.lineJoin = "round";
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawScreenEffects(state: GameState, time: number) {
    const ctx = this.ctx;
    const { W, H } = this;
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(4,1,10,0.6)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    if (state.clock < state.effects.slowmoUntil && state.phase === "playing") {
      ctx.fillStyle = "rgba(111,231,255,0.09)";
      ctx.fillRect(0, 0, W, H);
      if (!this.opts.reducedMotion) {
        ctx.fillStyle = "rgba(111,231,255,0.05)";
        for (let y = (time * 0.05) % 4; y < H; y += 4) ctx.fillRect(0, y, W, 1);
      }
    }
    if (state.clock < state.effects.goldUntil || state.clock < state.effects.doubleUntil) {
      ctx.strokeStyle = `rgba(255,179,64,${0.35 + Math.sin(time * 0.01) * 0.15})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    }
    if (state.clock < state.effects.surgeUntil) {
      ctx.strokeStyle = `rgba(255,46,85,${0.3 + Math.sin(time * 0.02) * 0.2})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
    }

    // low health pulse
    if (state.health === 1 && state.maxHealth < 100 && state.phase === "playing") {
      const a = this.opts.reducedMotion ? 0.25 : 0.18 + Math.sin(time * 0.008) * 0.12;
      const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      rg.addColorStop(0, "rgba(255,46,85,0)");
      rg.addColorStop(1, `rgba(255,46,85,${a})`);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }

    if (state.phase === "dying" || (state.phase === "over" && !state.victory)) {
      const k = Math.min(1, state.endT / 2000);
      ctx.fillStyle = `rgba(40,0,15,${k * 0.45})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (state.flash && !this.opts.reducedMotion) {
      const a = 1 - state.flash.t / state.flash.dur;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = state.flash.color;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }
}
