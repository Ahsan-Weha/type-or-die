// Original cartoon characters drawn procedurally with Canvas 2D.
// Every draw function renders with the origin at the character's feet,
// measured in "u" units (pixels per unit is passed in). Monsters face left.

import type { EnemyState, MonsterKind, PowerUpKind } from "./types";

export const OUTLINE = "#12071f";
const TAU = Math.PI * 2;

type Ctx = CanvasRenderingContext2D;

function circle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.01, r), 0, TAU);
}
function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fs(ctx: Ctx, fill: string | CanvasGradient, lw: number) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
}
function limb(ctx: Ctx, pts: [number, number][], w: number, color: string, lw: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = w + lw * 2;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function leg(hx: number, hy: number, len: number, a: number, bend: number): [number, number][] {
  const kx = hx + Math.sin(a) * len;
  const ky = hy + Math.cos(a) * len;
  const a2 = a - bend;
  return [
    [hx, hy],
    [kx, ky],
    [kx + Math.sin(a2) * len, ky + Math.cos(a2) * len],
  ];
}

export function drawShadow(ctx: Ctx, u: number, w: number, alpha = 0.45) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * u);
  g.addColorStop(0, `rgba(5,2,10,${alpha})`);
  g.addColorStop(1, "rgba(5,2,10,0)");
  ctx.fillStyle = g;
  ellipse(ctx, 0, 0, w * u, w * u * 0.28);
  ctx.fill();
}

// ───────────────────────────── Player ─────────────────────────────

export interface PlayerPose {
  t: number;
  hurtT: number;
  typeT: number;
  mood: "focus" | "happy" | "scared" | "oops";
  dead: boolean;
  deadT: number;
  win: boolean;
  running?: boolean;
}

export function drawPlayer(ctx: Ctx, u: number, p: PlayerPose) {
  const lw = 0.65 * u;
  const t = p.t;
  ctx.save();
  if (p.hurtT > 0 && !p.dead && Math.floor(t / 70) % 2 === 0) ctx.globalAlpha *= 0.45;

  if (p.dead) {
    const k = Math.min(1, p.deadT / 420);
    ctx.translate(-k * 4 * u, 0);
    ctx.rotate(-k * Math.PI * 0.47);
  }

  const run = p.dead ? 0 : t * (p.running ? 0.017 : 0.012);
  let bob = p.dead ? 0 : Math.abs(Math.sin(run)) * 1.1 * u;
  if (p.win) bob = Math.abs(Math.sin(t * 0.008)) * 6 * u;
  ctx.translate(0, -bob);

  const hipY = -8.2 * u;
  // Legs: nervous backpedal
  const legColor = ["#24163d", "#33205a"];
  for (let i = 0; i < 2; i++) {
    const ph = run + i * Math.PI;
    const a = p.dead ? 0.3 - i * 0.6 : Math.sin(ph) * 0.62;
    const bend = p.dead ? 0.2 : Math.max(0, Math.sin(ph + 1.2)) * 0.9;
    const pts = leg((i === 0 ? -1.2 : 1.2) * u, hipY, 3.9 * u, a, -bend);
    limb(ctx, pts, 2.3 * u, legColor[i], lw);
    const f = pts[2];
    ellipse(ctx, f[0] + 1 * u, f[1] + 0.3 * u, 2 * u, 1.15 * u);
    fs(ctx, i === 0 ? "#d9d2ea" : "#ffffff", lw);
    rr(ctx, f[0] - 0.4 * u, f[1] + 0.6 * u, 3.2 * u, 0.6 * u, 0.3 * u);
    fs(ctx, "#ff2e55", 0);
  }

  // Hood behind head
  circle(ctx, -1.6 * u, -19.5 * u, 5.6 * u);
  fs(ctx, "#c4520c", lw);

  // Torso (hoodie)
  rr(ctx, -4.6 * u, -16.2 * u, 9.2 * u, 9.4 * u, 3.2 * u);
  const hg = ctx.createLinearGradient(0, -16 * u, 0, -7 * u);
  hg.addColorStop(0, "#ff8f33");
  hg.addColorStop(1, "#e2560c");
  fs(ctx, hg, lw);
  // pocket + strings
  rr(ctx, -2.6 * u, -11.6 * u, 5.4 * u, 2.6 * u, 1 * u);
  ctx.strokeStyle = "rgba(18,7,31,0.45)";
  ctx.lineWidth = 0.45 * u;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1.2 * u, -15.6 * u);
  ctx.lineTo(1.0 * u, -13 * u);
  ctx.moveTo(2.6 * u, -15.6 * u);
  ctx.lineTo(2.8 * u, -13.2 * u);
  ctx.strokeStyle = "#fff1e0";
  ctx.lineWidth = 0.4 * u;
  ctx.stroke();

  // Head
  const hx = 0.8 * u;
  const hy = -21.6 * u;
  circle(ctx, hx - 5.2 * u, hy + 0.6 * u, 1.4 * u); // ear
  fs(ctx, "#f2b583", lw);
  circle(ctx, hx, hy, 6 * u);
  fs(ctx, "#ffcf9e", lw);
  // Hair
  ctx.beginPath();
  ctx.moveTo(hx - 6 * u, hy + 0.5 * u);
  ctx.quadraticCurveTo(hx - 6.8 * u, hy - 6.5 * u, hx - 1 * u, hy - 6.6 * u);
  ctx.lineTo(hx - 0.4 * u, hy - 9.4 * u);
  ctx.lineTo(hx + 1.8 * u, hy - 6.4 * u);
  ctx.lineTo(hx + 3.6 * u, hy - 8.6 * u);
  ctx.lineTo(hx + 4.2 * u, hy - 5.2 * u);
  ctx.quadraticCurveTo(hx + 6.4 * u, hy - 4.4 * u, hx + 5.6 * u, hy - 1.8 * u);
  ctx.quadraticCurveTo(hx + 2 * u, hy - 4 * u, hx - 2.4 * u, hy - 3 * u);
  ctx.quadraticCurveTo(hx - 3.8 * u, hy - 1.4 * u, hx - 6 * u, hy + 0.5 * u);
  ctx.closePath();
  fs(ctx, "#2b1840", lw);
  // shine
  ctx.beginPath();
  ctx.moveTo(hx - 3.6 * u, hy - 5 * u);
  ctx.quadraticCurveTo(hx - 1.5 * u, hy - 6 * u, hx + 0.5 * u, hy - 5.6 * u);
  ctx.strokeStyle = "rgba(180,82,255,0.7)";
  ctx.lineWidth = 0.5 * u;
  ctx.stroke();

  // Face
  const mood = p.dead ? "dead" : p.mood;
  const e1 = { x: hx + 1.6 * u, y: hy - 0.2 * u };
  const e2 = { x: hx + 4.4 * u, y: hy - 0.4 * u };
  ctx.lineCap = "round";
  if (mood === "dead") {
    for (const e of [e1, e2]) {
      ctx.beginPath();
      ctx.moveTo(e.x - 0.9 * u, e.y - 0.9 * u);
      ctx.lineTo(e.x + 0.9 * u, e.y + 0.9 * u);
      ctx.moveTo(e.x + 0.9 * u, e.y - 0.9 * u);
      ctx.lineTo(e.x - 0.9 * u, e.y + 0.9 * u);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.55 * u;
      ctx.stroke();
    }
  } else if (mood === "happy") {
    for (const e of [e1, e2]) {
      ctx.beginPath();
      ctx.arc(e.x, e.y + 0.4 * u, 1 * u, Math.PI * 1.1, Math.PI * 1.9);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.55 * u;
      ctx.stroke();
    }
  } else if (mood === "oops") {
    for (const e of [e1, e2]) {
      ctx.beginPath();
      ctx.moveTo(e.x - 0.9 * u, e.y - 0.5 * u);
      ctx.lineTo(e.x + 0.6 * u, e.y);
      ctx.lineTo(e.x - 0.9 * u, e.y + 0.5 * u);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.5 * u;
      ctx.stroke();
    }
  } else {
    const big = mood === "scared" ? 1.25 : 1;
    const blink = Math.sin(t * 0.0021) > 0.985;
    for (const [i, e] of [e1, e2].entries()) {
      const r = (i === 0 ? 1.55 : 1.35) * u * big;
      if (blink) {
        ctx.beginPath();
        ctx.moveTo(e.x - r, e.y);
        ctx.lineTo(e.x + r, e.y);
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 0.45 * u;
        ctx.stroke();
        continue;
      }
      ellipse(ctx, e.x, e.y, r * 0.9, r);
      fs(ctx, "#ffffff", 0.4 * u);
      const pr = (mood === "scared" ? 0.45 : 0.7) * u;
      circle(ctx, e.x + 0.45 * u, e.y + 0.1 * u, pr);
      fs(ctx, OUTLINE, 0);
      circle(ctx, e.x + 0.65 * u, e.y - 0.25 * u, pr * 0.35);
      fs(ctx, "#ffffff", 0);
    }
    // brows
    ctx.beginPath();
    const browLift = mood === "scared" ? -0.8 * u : 0;
    ctx.moveTo(e1.x - 1.2 * u, e1.y - 2.2 * u + browLift);
    ctx.lineTo(e1.x + 1 * u, e1.y - (mood === "focus" ? 1.7 : 2.6) * u + browLift);
    ctx.moveTo(e2.x - 0.8 * u, e2.y - (mood === "focus" ? 1.7 : 2.6) * u + browLift);
    ctx.lineTo(e2.x + 1.1 * u, e2.y - 2.2 * u + browLift);
    ctx.strokeStyle = "#2b1840";
    ctx.lineWidth = 0.55 * u;
    ctx.stroke();
  }
  // blush
  ctx.globalAlpha *= 0.5;
  ellipse(ctx, hx + 0.6 * u, hy + 2.3 * u, 1 * u, 0.6 * u);
  fs(ctx, "#ff7a9a", 0);
  ctx.globalAlpha /= 0.5;

  // Mouth
  const mx = hx + 3.4 * u;
  const my = hy + 3.1 * u;
  ctx.lineWidth = 0.5 * u;
  ctx.strokeStyle = OUTLINE;
  if (mood === "scared" || mood === "dead") {
    ellipse(ctx, mx, my + 0.2 * u, 1 * u, 1.3 * u);
    fs(ctx, "#5a1030", 0.45 * u);
  } else if (mood === "happy") {
    ctx.beginPath();
    ctx.moveTo(mx - 1.8 * u, my - 0.4 * u);
    ctx.quadraticCurveTo(mx, my + 2.6 * u, mx + 1.8 * u, my - 0.6 * u);
    ctx.closePath();
    fs(ctx, "#5a1030", 0.45 * u);
  } else if (mood === "oops") {
    ctx.beginPath();
    ctx.moveTo(mx - 1.5 * u, my);
    ctx.quadraticCurveTo(mx - 0.75 * u, my - 0.8 * u, mx, my);
    ctx.quadraticCurveTo(mx + 0.75 * u, my + 0.8 * u, mx + 1.5 * u, my);
    ctx.stroke();
  } else {
    // concentration tongue
    ctx.beginPath();
    ctx.moveTo(mx - 1.4 * u, my);
    ctx.lineTo(mx + 1.2 * u, my - 0.2 * u);
    ctx.stroke();
    ellipse(ctx, mx + 1.1 * u, my + 0.5 * u, 0.7 * u, 0.6 * u);
    fs(ctx, "#ff6b8a", 0.35 * u);
  }

  // Sweat drop
  if (mood === "scared" || p.hurtT > 0) {
    const sy = ((t * 0.01) % 4) * u;
    ctx.beginPath();
    ctx.moveTo(hx - 3.5 * u, hy - 5 * u + sy);
    ctx.quadraticCurveTo(hx - 2.3 * u, hy - 2.8 * u + sy, hx - 3.5 * u, hy - 2.4 * u + sy);
    ctx.quadraticCurveTo(hx - 4.7 * u, hy - 2.8 * u + sy, hx - 3.5 * u, hy - 5 * u + sy);
    fs(ctx, "#8fe9ff", 0.3 * u);
  }

  // Arms + keyboard
  const typing = p.typeT > 0;
  let kx = 6.6 * u;
  let ky = -11.8 * u + (typing ? Math.sin(t * 0.09) * 0.5 * u : 0);
  if (p.win) {
    kx = 1 * u;
    ky = -31 * u;
  }
  if (p.dead) {
    kx = 8 * u;
    ky = -4 * u;
  }
  limb(ctx, [[-1.5 * u, -14.5 * u], [kx - 3.5 * u, ky + 1 * u]], 1.7 * u, "#e2560c", lw);
  // glow under keyboard when typing
  if (typing) {
    const g = ctx.createRadialGradient(kx, ky, 0, kx, ky, 9 * u);
    g.addColorStop(0, "rgba(255,140,40,0.55)");
    g.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = g;
    circle(ctx, kx, ky, 9 * u);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(p.win ? 0 : -0.12);
  rr(ctx, -5.2 * u, -1.7 * u, 10.4 * u, 3.4 * u, 0.9 * u);
  fs(ctx, "#1d1030", lw);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 7; c++) {
      const lit = typing && (c * 7 + r * 3 + Math.floor(t / 60)) % 5 === 0;
      ctx.fillStyle = lit ? "#ffb340" : r === 1 && c > 1 && c < 5 ? "#3a2161" : "#4a2a7a";
      ctx.fillRect(-4.5 * u + c * 1.32 * u, -1.1 * u + r * 1.25 * u, 1.05 * u, 0.95 * u);
    }
  }
  ctx.restore();
  limb(ctx, [[2.2 * u, -14.2 * u], [kx + 1.5 * u, ky + 0.8 * u]], 1.7 * u, "#ff8f33", lw);
  circle(ctx, kx + 1.5 * u, ky + 0.8 * u, 1.1 * u);
  fs(ctx, "#ffcf9e", 0.5 * u);
  circle(ctx, kx - 3.5 * u, ky + 1 * u, 1.1 * u);
  fs(ctx, "#ffcf9e", 0.5 * u);

  ctx.restore();

  // Ghost leaving the body
  if (p.dead && p.deadT > 500) {
    const k = Math.min(1, (p.deadT - 500) / 1400);
    ctx.save();
    ctx.globalAlpha *= 0.75 * (1 - k * 0.6);
    ctx.translate(-6 * u + Math.sin(p.deadT * 0.006) * 2 * u, -8 * u - k * 26 * u);
    ctx.beginPath();
    ctx.moveTo(-4 * u, 4 * u);
    ctx.quadraticCurveTo(-4.5 * u, -6 * u, 0, -6.5 * u);
    ctx.quadraticCurveTo(4.5 * u, -6 * u, 4 * u, 4 * u);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo((3 - i * 2) * u, 2.4 * u, (2 - i * 2) * u, 4 * u);
    }
    ctx.closePath();
    fs(ctx, "rgba(240,236,255,0.9)", 0.4 * u);
    circle(ctx, -1.4 * u, -2.4 * u, 0.7 * u);
    fs(ctx, OUTLINE, 0);
    circle(ctx, 1.4 * u, -2.4 * u, 0.7 * u);
    fs(ctx, OUTLINE, 0);
    ellipse(ctx, 0, 0, 0.8 * u, 1 * u);
    fs(ctx, OUTLINE, 0);
    ctx.restore();
  }
}

// ───────────────────────────── Monsters ─────────────────────────────

export interface MonsterPose {
  t: number; // age in ms
  state: EnemyState;
  stateT: number;
  boss: boolean;
  seed: number;
  hit: number; // hit flash ms remaining
  crit?: boolean;
}

function drawZombie(ctx: Ctx, u: number, p: MonsterPose) {
  const lw = 0.65 * u;
  const t = p.t + p.seed * 10;
  const walk = t * 0.006;
  const attack = p.state === "attack" ? Math.sin(Math.min(1, p.stateT / 320) * Math.PI) : 0;
  const hipY = -9 * u;

  // legs (shamble)
  for (let i = 0; i < 2; i++) {
    const ph = walk + i * Math.PI;
    const pts = leg((i === 0 ? 1.5 : -1) * u, hipY, 4.4 * u, Math.sin(ph) * 0.35, Math.max(0, Math.sin(ph)) * 0.4);
    limb(ctx, pts, 2.6 * u, i === 0 ? "#2a1e40" : "#3a2a55", lw);
    const f = pts[2];
    ellipse(ctx, f[0] - 0.8 * u, f[1] + 0.2 * u, 1.9 * u, 1 * u);
    fs(ctx, "#6f9a5e", lw);
  }

  ctx.save();
  ctx.translate(-attack * 3 * u, 0);
  ctx.rotate(-0.12 - attack * 0.12);
  // back arm
  const armBob = Math.sin(walk * 1.3) * 0.7 * u;
  limb(ctx, [[-0.5 * u, -17 * u], [-8.5 * u - attack * 2 * u, -17.5 * u + armBob]], 2 * u, "#6f9a5e", lw);
  // torso (torn shirt)
  ctx.beginPath();
  ctx.moveTo(-4.6 * u, -19.5 * u);
  ctx.lineTo(4.4 * u, -19 * u);
  ctx.lineTo(4.8 * u, -9.4 * u);
  ctx.lineTo(3 * u, -8.2 * u);
  ctx.lineTo(1.6 * u, -9.4 * u);
  ctx.lineTo(0 * u, -8 * u);
  ctx.lineTo(-1.6 * u, -9.3 * u);
  ctx.lineTo(-3 * u, -8.1 * u);
  ctx.lineTo(-4.6 * u, -9.4 * u);
  ctx.closePath();
  fs(ctx, "#5a4a7a", lw);
  // rip showing skin
  ellipse(ctx, 1.6 * u, -14 * u, 1.2 * u, 1.8 * u, 0.4);
  fs(ctx, "#8fc77a", 0.4 * u);
  // head
  const hx = -2.2 * u;
  const hy = -23.5 * u + Math.sin(walk * 2) * 0.4 * u;
  circle(ctx, hx, hy, 5.6 * u);
  fs(ctx, "#8fc77a", lw);
  // stitches + scar
  ctx.beginPath();
  ctx.moveTo(hx + 1 * u, hy - 5 * u);
  ctx.lineTo(hx + 3.5 * u, hy - 2.5 * u);
  for (let i = 0; i < 3; i++) {
    const sx = hx + (1.5 + i * 0.8) * u;
    const sy = hy - (4.4 - i * 0.8) * u;
    ctx.moveTo(sx - 0.5 * u, sy - 0.5 * u);
    ctx.lineTo(sx + 0.5 * u, sy + 0.5 * u);
  }
  ctx.strokeStyle = "#2d4a26";
  ctx.lineWidth = 0.35 * u;
  ctx.stroke();
  // eyes: one big, one small
  ellipse(ctx, hx - 2.4 * u, hy - 0.6 * u, 1.9 * u, 2.1 * u);
  fs(ctx, "#fff9c4", 0.45 * u);
  circle(ctx, hx - 3 * u, hy - 0.3 * u, 0.6 * u);
  fs(ctx, OUTLINE, 0);
  circle(ctx, hx + 0.6 * u, hy - 0.8 * u, 0.9 * u);
  fs(ctx, "#fff9c4", 0.4 * u);
  circle(ctx, hx + 0.4 * u, hy - 0.7 * u, 0.35 * u);
  fs(ctx, OUTLINE, 0);
  // mouth
  const open = 0.5 + attack * 1.6;
  ellipse(ctx, hx - 2 * u, hy + 3 * u, 2 * u, open * u);
  fs(ctx, "#2b0f1d", 0.4 * u);
  ctx.fillStyle = "#fff9c4";
  ctx.fillRect(hx - 3 * u, hy + 3 * u - open * u, 0.8 * u, 0.7 * u);
  ctx.fillRect(hx - 1.4 * u, hy + 3 * u - open * u, 0.8 * u, 0.7 * u);
  // drool
  const d = (t * 0.002) % 1;
  ellipse(ctx, hx - 3.2 * u, hy + 4 * u + d * 2 * u, 0.4 * u, (0.6 + d) * u);
  fs(ctx, "rgba(160,255,140,0.8)", 0);
  // router hat
  rr(ctx, hx - 3.6 * u, hy - 7.6 * u, 6.4 * u, 2.4 * u, 0.6 * u);
  fs(ctx, "#1d1030", lw);
  ctx.beginPath();
  ctx.moveTo(hx - 2.6 * u, hy - 7.4 * u);
  ctx.lineTo(hx - 3.6 * u, hy - 11 * u);
  ctx.moveTo(hx + 1.8 * u, hy - 7.4 * u);
  ctx.lineTo(hx + 2.8 * u, hy - 11 * u);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.7 * u;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const on = Math.floor(t / 180 + i) % 3 !== 0;
    circle(ctx, hx - 2 * u + i * 1.6 * u, hy - 6.4 * u, 0.35 * u);
    fs(ctx, on ? "#8dff6b" : "#244a1f", 0);
  }
  // wifi arcs (flickering, one is crossed out)
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = 0.25 + 0.75 * ((Math.sin(t * 0.006 - i) + 1) / 2);
    ctx.beginPath();
    ctx.arc(hx - 0.4 * u, hy - 9 * u, (1.6 + i * 1.5) * u, Math.PI * 1.25, Math.PI * 1.75);
    ctx.strokeStyle = `rgba(141,255,107,${a})`;
    ctx.lineWidth = 0.6 * u;
    ctx.stroke();
  }
  // front arm
  limb(ctx, [[1.5 * u, -17.5 * u], [-7.5 * u - attack * 3 * u, -16 * u - armBob]], 2 * u, "#8fc77a", lw);
  circle(ctx, -7.5 * u - attack * 3 * u, -16 * u - armBob, 1.3 * u);
  fs(ctx, "#8fc77a", lw);
  ctx.restore();
}

function drawChicken(ctx: Ctx, u: number, p: MonsterPose) {
  const lw = 0.6 * u;
  const t = p.t + p.seed * 10;
  const run = t * 0.026;
  const peck = p.state === "attack" ? Math.abs(Math.sin(p.stateT * 0.03)) : 0;
  const bounce = Math.abs(Math.sin(run)) * 0.9 * u;

  for (let i = 0; i < 2; i++) {
    const ph = run + i * Math.PI;
    const pts = leg((i === 0 ? -1 : 1.4) * u, -5.6 * u, 2.9 * u, Math.sin(ph) * 0.8, -0.3);
    limb(ctx, pts, 0.8 * u, "#ff9a1a", lw * 0.6);
    const f = pts[2];
    ctx.beginPath();
    ctx.moveTo(f[0], f[1]);
    ctx.lineTo(f[0] - 1.6 * u, f[1] + 0.2 * u);
    ctx.moveTo(f[0], f[1]);
    ctx.lineTo(f[0] - 1.2 * u, f[1] + 0.9 * u);
    ctx.moveTo(f[0], f[1]);
    ctx.lineTo(f[0] + 0.8 * u, f[1] + 0.5 * u);
    ctx.strokeStyle = "#ff9a1a";
    ctx.lineWidth = 0.55 * u;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, -bounce);
  // tail feathers
  for (let i = 0; i < 3; i++) {
    ellipse(ctx, 6 * u, -10 * u - i * 1.4 * u, 2.6 * u, 1 * u, -0.6 - i * 0.35 + Math.sin(t * 0.02 + i) * 0.1);
    fs(ctx, i === 1 ? "#f0e8ff" : "#ffffff", lw);
  }
  // body
  ellipse(ctx, 0.6 * u, -9 * u, 6.8 * u, 5.4 * u, 0.1);
  fs(ctx, "#ffffff", lw);
  ellipse(ctx, 1.6 * u, -7.2 * u, 4.4 * u, 2.6 * u, 0.1);
  fs(ctx, "#efe6ff", 0);
  // wing flap
  const flap = Math.sin(t * (p.state === "enter" ? 0.06 : 0.03)) * 0.6;
  ellipse(ctx, 1.8 * u, -9.6 * u, 3.4 * u, 2 * u, 0.3 + flap);
  fs(ctx, "#ece2fb", lw);

  // head (pecks forward)
  ctx.save();
  ctx.translate(-peck * 2.4 * u, peck * 1.6 * u);
  const hx = -4.2 * u;
  const hy = -13.6 * u;
  // comb
  for (let i = 0; i < 3; i++) {
    circle(ctx, hx - 1.4 * u + i * 1.5 * u, hy - 3.8 * u + Math.abs(i - 1) * 0.5 * u, 1.2 * u);
    fs(ctx, "#ff2e55", lw * 0.8);
  }
  circle(ctx, hx, hy, 3.9 * u);
  fs(ctx, "#ffffff", lw);
  // rambo headband
  ctx.beginPath();
  ctx.moveTo(hx - 3.7 * u, hy - 1.4 * u);
  ctx.quadraticCurveTo(hx, hy - 2.6 * u, hx + 3.8 * u, hy - 1 * u);
  ctx.strokeStyle = "#ff2e55";
  ctx.lineWidth = 1.1 * u;
  ctx.stroke();
  const wave = Math.sin(t * 0.03) * 0.8 * u;
  ctx.beginPath();
  ctx.moveTo(hx + 3.6 * u, hy - 1 * u);
  ctx.quadraticCurveTo(hx + 6 * u, hy - 1 * u + wave, hx + 7.4 * u, hy + 0.4 * u - wave);
  ctx.moveTo(hx + 3.6 * u, hy - 0.8 * u);
  ctx.quadraticCurveTo(hx + 5.6 * u, hy + 0.6 * u - wave, hx + 6.6 * u, hy + 2 * u + wave);
  ctx.lineWidth = 0.7 * u;
  ctx.stroke();
  // angry eye + brow
  circle(ctx, hx - 1.4 * u, hy - 0.2 * u, 1.1 * u);
  fs(ctx, "#ffffff", 0.35 * u);
  circle(ctx, hx - 1.7 * u, hy - 0.1 * u, 0.55 * u);
  fs(ctx, OUTLINE, 0);
  ctx.beginPath();
  ctx.moveTo(hx - 3 * u, hy - 2.3 * u);
  ctx.lineTo(hx + 0.2 * u, hy - 1 * u);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.7 * u;
  ctx.stroke();
  // beak (opens)
  const open = 0.3 + peck * 0.7 + (Math.sin(t * 0.012) > 0.7 ? 0.4 : 0);
  ctx.beginPath();
  ctx.moveTo(hx - 3.2 * u, hy + 0.2 * u);
  ctx.lineTo(hx - 6.4 * u, hy + 1 * u - open * 0.5 * u);
  ctx.lineTo(hx - 3 * u, hy + 1.6 * u);
  ctx.closePath();
  fs(ctx, "#ffb340", 0.45 * u);
  ctx.beginPath();
  ctx.moveTo(hx - 3 * u, hy + 1.6 * u);
  ctx.lineTo(hx - 5.6 * u, hy + 1.6 * u + open * 0.6 * u);
  ctx.lineTo(hx - 2.6 * u, hy + 2.6 * u);
  ctx.closePath();
  fs(ctx, "#ff9a1a", 0.45 * u);
  // wattle
  ellipse(ctx, hx - 2.8 * u, hy + 3.3 * u, 0.8 * u, 1.3 * u);
  fs(ctx, "#ff2e55", 0.4 * u);
  ctx.restore();
  ctx.restore();
}

function drawCorporate(ctx: Ctx, u: number, p: MonsterPose) {
  const lw = 0.65 * u;
  const t = p.t + p.seed * 10;
  const walk = t * 0.007;
  const entering = p.state === "enter";
  const attack = p.state === "attack" ? Math.sin(Math.min(1, p.stateT / 320) * Math.PI) : 0;
  const hipY = -10.5 * u;

  if (entering) {
    // office chair
    ctx.beginPath();
    ctx.moveTo(0, -4 * u);
    ctx.lineTo(0, -1.4 * u);
    ctx.strokeStyle = "#1d1030";
    ctx.lineWidth = 1 * u;
    ctx.stroke();
    for (const wx of [-3, 0, 3]) {
      circle(ctx, wx * u, -0.8 * u, 0.9 * u);
      fs(ctx, "#1d1030", 0.3 * u);
    }
    rr(ctx, -4.5 * u, -6 * u, 9 * u, 2 * u, 0.8 * u);
    fs(ctx, "#2b1840", lw);
    rr(ctx, 3.2 * u, -17 * u, 2.2 * u, 12 * u, 1 * u);
    fs(ctx, "#2b1840", lw);
    // speed lines
    ctx.strokeStyle = "rgba(243,236,255,0.5)";
    ctx.lineWidth = 0.4 * u;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(7 * u, (-6 - i * 4) * u);
      ctx.lineTo((12 + i * 2) * u, (-6 - i * 4) * u);
      ctx.stroke();
    }
  }

  const legSwing = entering ? 0 : 0.3;
  for (let i = 0; i < 2; i++) {
    const ph = walk + i * Math.PI;
    const a = entering ? -1.2 : Math.sin(ph) * legSwing;
    const pts = entering
      ? leg((i === 0 ? -1.2 : 1.2) * u, -6.5 * u, 4 * u, a, -1.2)
      : leg((i === 0 ? -1.2 : 1.2) * u, hipY, 5 * u, a, 0);
    limb(ctx, pts, 2.4 * u, i === 0 ? "#2f3452" : "#3b4166", lw);
    const f = pts[2];
    ellipse(ctx, f[0] - 1 * u, f[1] + 0.2 * u, 2.1 * u, 0.95 * u);
    fs(ctx, "#140a22", lw);
  }

  ctx.save();
  if (entering) ctx.translate(0, 4 * u);
  // briefcase arm (back)
  const swing = attack * 1.8;
  ctx.save();
  ctx.translate(2.5 * u, -19 * u);
  ctx.rotate(0.2 - swing);
  limb(ctx, [[0, 0], [0, 7 * u]], 1.9 * u, "#3b4166", lw);
  rr(ctx, -3 * u, 6.6 * u, 6 * u, 4.4 * u, 0.8 * u);
  fs(ctx, "#6b3a1f", lw);
  rr(ctx, -1 * u, 5.8 * u, 2 * u, 1 * u, 0.4 * u);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.4 * u;
  ctx.stroke();
  ctx.restore();

  // suit body
  ctx.beginPath();
  ctx.moveTo(-4.4 * u, -21 * u);
  ctx.lineTo(4.4 * u, -21 * u);
  ctx.lineTo(5 * u, -10 * u);
  ctx.lineTo(-5 * u, -10 * u);
  ctx.closePath();
  fs(ctx, "#4b5275", lw);
  // shirt + tie
  ctx.beginPath();
  ctx.moveTo(-2.2 * u, -21 * u);
  ctx.lineTo(0, -16 * u);
  ctx.lineTo(2.2 * u, -21 * u);
  ctx.closePath();
  fs(ctx, "#f3ecff", 0.4 * u);
  ctx.beginPath();
  ctx.moveTo(-0.6 * u, -20.6 * u);
  ctx.lineTo(0.6 * u, -20.6 * u);
  ctx.lineTo(0.9 * u, -14.4 * u + Math.sin(walk) * 0.3 * u);
  ctx.lineTo(0, -13.4 * u);
  ctx.lineTo(-0.9 * u, -14.4 * u);
  ctx.closePath();
  fs(ctx, "#ff2e55", 0.35 * u);
  // name badge
  rr(ctx, -4 * u, -18.6 * u, 2.8 * u, 1.6 * u, 0.3 * u);
  fs(ctx, "#ffb340", 0.3 * u);

  // head
  const hx = -0.6 * u;
  const hy = -25.6 * u;
  rr(ctx, hx - 4.4 * u, hy - 4.6 * u, 8.8 * u, 9 * u, 2.6 * u);
  fs(ctx, "#e8b89a", lw);
  // slick hair
  ctx.beginPath();
  ctx.moveTo(hx - 4.6 * u, hy - 0.5 * u);
  ctx.quadraticCurveTo(hx - 5 * u, hy - 6.2 * u, hx + 0.5 * u, hy - 5.8 * u);
  ctx.quadraticCurveTo(hx + 5.2 * u, hy - 5.6 * u, hx + 4.6 * u, hy - 1 * u);
  ctx.quadraticCurveTo(hx + 2 * u, hy - 4.2 * u, hx - 2 * u, hy - 3.4 * u);
  ctx.quadraticCurveTo(hx - 3.6 * u, hy - 2.6 * u, hx - 4.6 * u, hy - 0.5 * u);
  ctx.closePath();
  fs(ctx, "#1a1226", lw);
  ctx.beginPath();
  ctx.moveTo(hx - 2 * u, hy - 4.8 * u);
  ctx.quadraticCurveTo(hx + 1 * u, hy - 5.6 * u, hx + 3 * u, hy - 4 * u);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 0.45 * u;
  ctx.stroke();
  // smug eyes (half-lidded)
  for (const ex of [hx - 2.6 * u, hx + 0.4 * u]) {
    ellipse(ctx, ex, hy - 0.4 * u, 1.1 * u, 0.9 * u);
    fs(ctx, "#ffffff", 0.35 * u);
    circle(ctx, ex - 0.4 * u, hy - 0.2 * u, 0.45 * u);
    fs(ctx, OUTLINE, 0);
    ctx.fillStyle = "#e8b89a";
    ctx.fillRect(ex - 1.3 * u, hy - 1.5 * u, 2.6 * u, 0.9 * u);
    ctx.beginPath();
    ctx.moveTo(ex - 1.3 * u, hy - 0.6 * u);
    ctx.lineTo(ex + 1.3 * u, hy - 0.6 * u);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.4 * u;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ex - 1.3 * u, hy - 2.2 * u);
    ctx.lineTo(ex + 1.1 * u, hy - (ex < hx ? 1.6 : 2.4) * u);
    ctx.lineWidth = 0.55 * u;
    ctx.stroke();
  }
  // smirk / yelling
  if (attack > 0.2 || Math.sin(t * 0.01) > 0.6) {
    ellipse(ctx, hx - 1.4 * u, hy + 2.6 * u, 1.6 * u, 0.9 * u + attack * 0.8 * u);
    fs(ctx, "#5a1030", 0.4 * u);
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 3 * u, hy + 2.4 * u);
    ctx.quadraticCurveTo(hx - 0.6 * u, hy + 3.4 * u, hx + 1.2 * u, hy + 1.8 * u);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.5 * u;
    ctx.stroke();
  }
  // earpiece
  circle(ctx, hx + 4.2 * u, hy + 0.2 * u, 0.7 * u);
  fs(ctx, "#1d1030", 0.3 * u);

  // coffee arm (front)
  const cx = -6 * u - attack * 2 * u;
  const cy = -16.4 * u;
  limb(ctx, [[-2.4 * u, -19.6 * u], [cx + 1 * u, cy + 0.6 * u]], 1.9 * u, "#4b5275", lw);
  rr(ctx, cx - 1.6 * u, cy - 2.2 * u, 3 * u, 3.4 * u, 0.5 * u);
  fs(ctx, "#ffffff", lw * 0.8);
  ctx.fillStyle = "#ff2e55";
  ctx.fillRect(cx - 1.2 * u, cy - 1.2 * u, 2.2 * u, 0.7 * u);
  // steam
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 0.35 * u;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    const sx = cx - 0.6 * u + i * 1.2 * u;
    ctx.moveTo(sx, cy - 2.6 * u);
    ctx.quadraticCurveTo(sx + Math.sin(t * 0.005 + i) * u, cy - 3.8 * u, sx, cy - 5 * u);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDemon(ctx: Ctx, u: number, p: MonsterPose) {
  const lw = 0.65 * u;
  const t = p.t + p.seed * 10;
  const hover = Math.sin(t * 0.004) * 1.2 * u;
  const attack = p.state === "attack" ? Math.sin(Math.min(1, p.stateT / 320) * Math.PI) : 0;

  ctx.save();
  ctx.translate(-attack * 4 * u, -6 * u + hover);

  // tail
  ctx.beginPath();
  ctx.moveTo(5 * u, -3 * u);
  ctx.bezierCurveTo(10 * u, -2 * u, 9 * u, -10 * u, 12 * u + Math.sin(t * 0.006) * u, -11 * u);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.6 * u;
  ctx.stroke();
  ctx.strokeStyle = "#7a2bc4";
  ctx.lineWidth = 0.9 * u;
  ctx.stroke();
  ctx.beginPath();
  const tx = 12 * u + Math.sin(t * 0.006) * u;
  ctx.moveTo(tx, -13 * u);
  ctx.lineTo(tx + 1.6 * u, -10.2 * u);
  ctx.lineTo(tx - 1.4 * u, -10.4 * u);
  ctx.closePath();
  fs(ctx, "#ff7a1a", 0.4 * u);

  // wings
  const flap = Math.sin(t * 0.02) * 0.35;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 6.4 * u, -8.5 * u);
    ctx.rotate(side * (0.3 + flap));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * 5 * u, -3.5 * u);
    ctx.lineTo(side * 4.2 * u, -0.8 * u);
    ctx.lineTo(side * 5.2 * u, 0.8 * u);
    ctx.lineTo(side * 3.2 * u, 1 * u);
    ctx.lineTo(side * 3.4 * u, 2.6 * u);
    ctx.closePath();
    fs(ctx, "#3a1a5e", lw * 0.8);
    ctx.restore();
  }

  // dangling legs
  for (const lx of [-2.4, 2.4]) {
    limb(ctx, [[lx * u, -1 * u], [lx * u + Math.sin(t * 0.008 + lx) * 0.6 * u, 3 * u]], 1.2 * u, "#5a2391", lw * 0.7);
  }

  // keycap body: side
  rr(ctx, -7 * u, -15 * u, 14 * u, 14 * u, 2.6 * u);
  fs(ctx, "#4a1d7a", lw);
  // top face
  rr(ctx, -5.6 * u, -14.6 * u, 11.2 * u, 10.8 * u, 2 * u);
  const g = ctx.createLinearGradient(0, -14 * u, 0, -4 * u);
  g.addColorStop(0, "#c27bff");
  g.addColorStop(1, "#8a3be0");
  fs(ctx, g, 0.4 * u);
  // "ESC" legend
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `700 ${1.7 * u}px "JetBrains Mono", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("ESC", -5 * u, -12.2 * u);

  // horns
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3.6 * u, -14.6 * u);
    ctx.quadraticCurveTo(side * 6.6 * u, -17 * u, side * 5.4 * u, -21 * u);
    ctx.quadraticCurveTo(side * 4.6 * u, -17.4 * u, side * 1.6 * u, -14.8 * u);
    ctx.closePath();
    fs(ctx, "#ff7a1a", lw * 0.8);
  }

  // glowing eyes
  const glow = 0.7 + Math.sin(t * 0.01) * 0.3;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    const ex = side * 2.4 * u - 0.8 * u;
    ctx.moveTo(ex - 1.6 * u, -10.6 * u + (side < 0 ? -0.6 : 0.6) * u);
    ctx.lineTo(ex + 1.6 * u, -10.6 * u + (side < 0 ? 0.6 : -0.6) * u);
    ctx.lineTo(ex + 1.2 * u, -8.6 * u);
    ctx.lineTo(ex - 1.2 * u, -8.6 * u);
    ctx.closePath();
    fs(ctx, `rgba(255,${Math.round(150 + glow * 80)},40,1)`, 0.4 * u);
  }
  // jagged grin
  const mo = 0.6 + attack * 1.5;
  ctx.beginPath();
  ctx.moveTo(-4.4 * u, -6.6 * u);
  ctx.quadraticCurveTo(-0.6 * u, -4.4 * u + mo * u, 3.4 * u, -6.6 * u);
  ctx.quadraticCurveTo(-0.6 * u, -6.2 * u, -4.4 * u, -6.6 * u);
  ctx.closePath();
  fs(ctx, "#1d0a2e", 0.4 * u);
  ctx.fillStyle = "#fff9e6";
  for (let i = 0; i < 4; i++) {
    const x = -3.4 * u + i * 1.8 * u;
    ctx.beginPath();
    ctx.moveTo(x, -6.4 * u);
    ctx.lineTo(x + 0.9 * u, -6.4 * u);
    ctx.lineTo(x + 0.45 * u, -5.4 * u);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFinal(ctx: Ctx, u: number, p: MonsterPose) {
  const lw = 0.6 * u;
  const t = p.t + p.seed * 10;
  const attack = p.state === "attack" ? Math.sin(Math.min(1, p.stateT / 320) * Math.PI) : 0;
  const breathe = Math.sin(t * 0.003) * 0.6 * u;

  // tentacles
  for (let i = 0; i < 4; i++) {
    const base = -6 * u + i * 3.6 * u;
    const sway = Math.sin(t * 0.004 + i * 1.3);
    ctx.beginPath();
    ctx.moveTo(base, -6 * u);
    ctx.quadraticCurveTo(base - 4 * u + sway * 2 * u, -2 * u, base - 2 * u + sway * 3 * u, 0);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.4 * u;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = i % 2 ? "#3a1458" : "#2a0f3f";
    ctx.lineWidth = 2.2 * u;
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(-attack * 4 * u, breathe);
  // body blob with wobbly edge
  ctx.beginPath();
  const cy = -15 * u;
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const r = (13 + Math.sin(a * 5 + t * 0.004) * 0.8 + Math.sin(a * 3 - t * 0.003) * 0.6) * u;
    const x = Math.cos(a) * r * 1.05;
    const y = cy + Math.sin(a) * r * 1.0;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const bg = ctx.createRadialGradient(-3 * u, cy - 5 * u, 2 * u, 0, cy, 15 * u);
  bg.addColorStop(0, "#5a1f86");
  bg.addColorStop(1, "#1f0a33");
  fs(ctx, bg, lw * 1.2);

  // glowing cracks
  ctx.strokeStyle = `rgba(255,122,26,${0.6 + Math.sin(t * 0.008) * 0.3})`;
  ctx.lineWidth = 0.5 * u;
  ctx.beginPath();
  ctx.moveTo(6 * u, cy - 9 * u);
  ctx.lineTo(4 * u, cy - 5 * u);
  ctx.lineTo(7 * u, cy - 2 * u);
  ctx.lineTo(5 * u, cy + 2 * u);
  ctx.moveTo(-8 * u, cy + 4 * u);
  ctx.lineTo(-5 * u, cy + 6 * u);
  ctx.lineTo(-7 * u, cy + 9 * u);
  ctx.stroke();

  // horns + crown
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6 * u, cy - 10.5 * u);
    ctx.quadraticCurveTo(side * 12 * u, cy - 14 * u, side * 11 * u, cy - 21 * u);
    ctx.quadraticCurveTo(side * 9 * u, cy - 15 * u, side * 2.5 * u, cy - 12.4 * u);
    ctx.closePath();
    fs(ctx, "#ff7a1a", lw);
  }
  ctx.beginPath();
  ctx.moveTo(-4 * u, cy - 12 * u);
  ctx.lineTo(-4.4 * u, cy - 17 * u);
  ctx.lineTo(-2 * u, cy - 14.4 * u);
  ctx.lineTo(0, cy - 18 * u);
  ctx.lineTo(2 * u, cy - 14.4 * u);
  ctx.lineTo(4.4 * u, cy - 17 * u);
  ctx.lineTo(4 * u, cy - 12 * u);
  ctx.closePath();
  fs(ctx, "#ffc940", lw);
  circle(ctx, 0, cy - 14 * u, 0.8 * u);
  fs(ctx, "#ff2e55", 0.3 * u);

  // eyes: one giant + small ones
  const blink = Math.sin(t * 0.0017 + p.seed) > 0.97;
  const eyes: [number, number, number][] = [
    [-2.5, -6, 4.2],
    [5.5, -8.5, 1.8],
    [-9, -4, 1.6],
    [3.5, -2, 1.3],
  ];
  for (const [ex, ey, er] of eyes) {
    const x = ex * u;
    const y = cy + ey * u;
    if (blink && er < 3) {
      ctx.beginPath();
      ctx.moveTo(x - er * u, y);
      ctx.lineTo(x + er * u, y);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.5 * u;
      ctx.stroke();
      continue;
    }
    circle(ctx, x, y, er * u);
    fs(ctx, "#fff4e6", lw * 0.8);
    circle(ctx, x - er * 0.35 * u, y + er * 0.1 * u, er * 0.55 * u);
    fs(ctx, er > 3 ? "#ff2e55" : "#ff7a1a", 0);
    ellipse(ctx, x - er * 0.4 * u, y + er * 0.1 * u, er * 0.16 * u, er * 0.42 * u);
    fs(ctx, OUTLINE, 0);
  }

  // mouth
  const open = 2 + attack * 6 + Math.max(0, Math.sin(t * 0.003)) * 1.2;
  ctx.beginPath();
  ctx.moveTo(-9 * u, cy + 3 * u);
  ctx.quadraticCurveTo(-1 * u, cy + 3 * u + open * 1.6 * u, 8 * u, cy + 3 * u);
  ctx.quadraticCurveTo(-1 * u, cy + 1 * u, -9 * u, cy + 3 * u);
  ctx.closePath();
  fs(ctx, "#12030c", lw);
  ctx.fillStyle = "#fff4e6";
  for (let i = 0; i < 7; i++) {
    const x = -7.8 * u + i * 2.3 * u;
    ctx.beginPath();
    ctx.moveTo(x, cy + 2.6 * u);
    ctx.lineTo(x + 1.4 * u, cy + 2.6 * u);
    ctx.lineTo(x + 0.7 * u, cy + 4.4 * u);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // orbiting error glyphs
  ctx.font = `700 ${2.2 * u}px "JetBrains Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 3; i++) {
    const a = t * 0.0015 + (i * TAU) / 3;
    const x = Math.cos(a) * 17 * u;
    const y = cy + Math.sin(a) * 6 * u - 4 * u;
    ctx.fillStyle = i === 0 ? "#ff7a1a" : i === 1 ? "#6fe7ff" : "#ff2e55";
    ctx.fillText(i === 0 ? "!" : i === 1 ? "0x0" : "ERR", x, y);
  }
}

function drawCrown(ctx: Ctx, u: number, topY: number) {
  ctx.beginPath();
  ctx.moveTo(-3.4 * u, topY);
  ctx.lineTo(-4 * u, topY - 4 * u);
  ctx.lineTo(-1.6 * u, topY - 2 * u);
  ctx.lineTo(0, topY - 5 * u);
  ctx.lineTo(1.6 * u, topY - 2 * u);
  ctx.lineTo(4 * u, topY - 4 * u);
  ctx.lineTo(3.4 * u, topY);
  ctx.closePath();
  fs(ctx, "#ffc940", 0.5 * u);
}

/** Draws any monster with its entrance / attack / death animation applied. */
export function drawMonster(ctx: Ctx, kind: MonsterKind, u: number, p: MonsterPose) {
  ctx.save();
  let alpha = 1;
  const enterMs = p.boss ? 1600 : kind === "zombie" ? 850 : kind === "chicken" ? 650 : kind === "demon" ? 520 : 700;
  const ek = p.state === "enter" ? Math.min(1, p.stateT / enterMs) : 1;

  // ── Entrances ──
  if (p.state === "enter") {
    if (kind === "zombie") {
      ctx.beginPath();
      ctx.rect(-60 * u, -80 * u, 120 * u, 80 * u);
      ctx.clip();
      ctx.translate(Math.sin(p.stateT * 0.06) * 0.6 * u, (1 - ek) * 26 * u);
    } else if (kind === "chicken") {
      ctx.translate(0, -Math.pow(1 - ek, 2) * 70 * u);
    } else if (kind === "demon") {
      alpha = Math.floor(p.stateT / 50) % 2 === 0 ? 0.25 + ek * 0.75 : 0.1;
      ctx.translate((1 - ek) * Math.sin(p.stateT * 0.2) * 4 * u, 0);
    } else if (p.boss || kind === "final") {
      alpha = ek;
    }
  }

  // ── Deaths ──
  if (p.state === "die") {
    const dieMs = p.boss ? 1400 : kind === "corporate" ? 900 : kind === "chicken" ? 650 : kind === "demon" ? 600 : 700;
    const k = Math.min(1, p.stateT / dieMs);
    if (kind === "zombie") {
      alpha = 1 - k;
      ctx.translate(Math.sin(p.stateT * 0.2) * u, k * 8 * u);
      ctx.scale(1 + k * 0.2, 1 - k * 0.6);
    } else if (kind === "chicken") {
      alpha = 1 - k;
      ctx.translate(k * 18 * u, -k * 24 * u);
      ctx.rotate(k * 7);
    } else if (kind === "corporate") {
      alpha = 1 - k;
      ctx.translate(k * 26 * u, -Math.sin(k * Math.PI) * 18 * u - k * 10 * u);
      ctx.rotate(k * 5);
    } else if (kind === "demon") {
      alpha = 1 - k;
      ctx.scale(1 + k * 0.6, 1 + k * 0.6);
    } else {
      alpha = 1 - k;
      ctx.translate(Math.sin(p.stateT * 0.12) * 3 * u * (1 - k), k * 6 * u);
      ctx.scale(1 + k * 0.25, 1 - k * 0.3);
    }
  }

  if (p.hit > 0) {
    const s = 1 + (p.hit / 260) * 0.08;
    ctx.scale(s, 1 / s);
  }
  ctx.globalAlpha *= alpha;

  // Boss aura
  if (p.boss) {
    const g = ctx.createRadialGradient(0, -14 * u, 2 * u, 0, -14 * u, 22 * u);
    g.addColorStop(0, "rgba(255,46,85,0.35)");
    g.addColorStop(1, "rgba(255,46,85,0)");
    ctx.fillStyle = g;
    circle(ctx, 0, -14 * u, 22 * u);
    ctx.fill();
  }

  // Keyboard demon chromatic glitch copies
  if (kind === "demon" && (p.state === "enter" || Math.sin(p.t * 0.013 + p.seed) > 0.96)) {
    ctx.save();
    ctx.globalAlpha *= 0.35;
    ctx.translate(1.2 * u, 0);
    ctx.globalCompositeOperation = "lighter";
    drawDemon(ctx, u, p);
    ctx.restore();
  }

  switch (kind) {
    case "zombie":
      drawZombie(ctx, u, p);
      if (p.boss) drawCrown(ctx, u, -31 * u);
      break;
    case "chicken":
      drawChicken(ctx, u, p);
      break;
    case "corporate":
      drawCorporate(ctx, u, p);
      if (p.boss) drawCrown(ctx, u, -31 * u);
      break;
    case "demon":
      drawDemon(ctx, u, p);
      if (p.boss) drawCrown(ctx, u, -28.5 * u);
      break;
    case "final":
      drawFinal(ctx, u, p);
      break;
    default:
      break;
  }

  // White hit flash overlay
  if (p.hit > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(0.5, p.hit / 400);
    const g = ctx.createRadialGradient(0, -12 * u, 0, 0, -12 * u, 16 * u);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    circle(ctx, 0, -12 * u, 16 * u);
    ctx.fill();
  }
  ctx.restore();
}

// ───────────────────────────── Power-ups ─────────────────────────────

export function drawPowerUp(ctx: Ctx, kind: PowerUpKind, u: number, t: number, color: string) {
  const r = 4.6 * u;
  const pulse = 1 + Math.sin(t * 0.008) * 0.06;
  ctx.save();
  ctx.scale(pulse, pulse);
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2);
  glow.addColorStop(0, color + "88");
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  circle(ctx, 0, 0, r * 2.2);
  ctx.fill();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.35, color);
  g.addColorStop(1, "#1d1030");
  circle(ctx, 0, 0, r);
  fs(ctx, g, 0.55 * u);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 0.6 * u;
  ctx.lineCap = "round";
  switch (kind) {
    case "freeze":
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, -2.6 * u);
        ctx.lineTo(0, 2.6 * u);
        ctx.moveTo(-0.8 * u, -1.9 * u);
        ctx.lineTo(0, -1.2 * u);
        ctx.lineTo(0.8 * u, -1.9 * u);
        ctx.stroke();
        ctx.restore();
      }
      break;
    case "nuke":
      circle(ctx, -0.3 * u, 0.6 * u, 2 * u);
      fs(ctx, "#1d1030", 0.4 * u);
      ctx.beginPath();
      ctx.moveTo(1 * u, -1 * u);
      ctx.quadraticCurveTo(2 * u, -2.4 * u, 1.4 * u, -3 * u);
      ctx.stroke();
      circle(ctx, 1.4 * u, -3 * u, 0.6 * u + Math.sin(t * 0.04) * 0.2 * u);
      fs(ctx, "#ffb340", 0);
      break;
    case "heal":
      ctx.beginPath();
      ctx.moveTo(0, 2.2 * u);
      ctx.bezierCurveTo(-3.2 * u, 0, -2 * u, -2.8 * u, 0, -1 * u);
      ctx.bezierCurveTo(2 * u, -2.8 * u, 3.2 * u, 0, 0, 2.2 * u);
      fs(ctx, "#ffffff", 0);
      break;
    case "shield":
      ctx.beginPath();
      ctx.moveTo(0, -2.6 * u);
      ctx.lineTo(2.2 * u, -1.6 * u);
      ctx.quadraticCurveTo(2 * u, 1.6 * u, 0, 2.8 * u);
      ctx.quadraticCurveTo(-2 * u, 1.6 * u, -2.2 * u, -1.6 * u);
      ctx.closePath();
      fs(ctx, "#ffffff", 0);
      break;
    case "double":
      ctx.font = `700 ${3 * u}px "Bungee", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("2X", 0, 0.3 * u);
      break;
  }
  ctx.restore();
}
