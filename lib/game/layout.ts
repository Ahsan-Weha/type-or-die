import type { Enemy, MonsterKind } from "./types";

// Shared arena geometry used by both the engine (collisions, particle origins)
// and the renderer (drawing). Positions are fractions of the arena:
//   x → fraction of arena width, y → fraction of arena height.
// Character sizes are measured in "u" units where 1u = min(H/100, W/120) pixels.

export const LANE_Y = [0.7, 0.79, 0.88];
export const LANE_DEPTH = [0.84, 0.92, 1];
export const SKY_Y = 0.2;
export const PLAYER_X = 0.1;
export const PLAYER_FEET_Y = 0.84;

export const MONSTER_H: Record<MonsterKind, number> = {
  zombie: 25,
  chicken: 16,
  corporate: 31,
  demon: 19,
  final: 36,
  powerup: 9,
};

export const MONSTER_W: Record<MonsterKind, number> = {
  zombie: 15,
  chicken: 14,
  corporate: 15,
  demon: 15,
  final: 30,
  powerup: 9,
};

export const PLAYER_HALF_W = 7;

/** 1u expressed in arena-height units, for a given aspect ratio (W / H). */
export function uHeight(aspect: number): number {
  return Math.min(0.01, aspect / 120);
}

/** 1u in pixels. */
export function uPixels(W: number, H: number): number {
  return Math.min(H / 100, W / 120);
}

export function enemyDepth(e: Enemy): number {
  if (e.kind === "powerup") return 1;
  return LANE_DEPTH[e.lane] ?? 1;
}

export function enemyFeetY(e: Enemy): number {
  if (e.kind === "powerup") return SKY_Y + (e.bobY ?? 0);
  return LANE_Y[e.lane] ?? LANE_Y[1];
}

/** Center of the enemy body in arena fractions. */
export function enemyCenter(e: Enemy, aspect: number): { x: number; y: number } {
  const u = uHeight(aspect);
  if (e.kind === "powerup") return { x: e.x, y: SKY_Y + (e.bobY ?? 0) };
  const h = MONSTER_H[e.kind] * u * enemyDepth(e) * e.scale;
  const float = e.kind === "demon" ? 6 * u * e.scale : 0;
  return { x: e.x, y: enemyFeetY(e) - h / 2 - float };
}

/** Top of the enemy (for label placement) in arena fractions. */
export function enemyTopY(e: Enemy, aspect: number): number {
  const u = uHeight(aspect);
  if (e.kind === "powerup") return SKY_Y + (e.bobY ?? 0) - MONSTER_H.powerup * u * 0.6;
  const h = MONSTER_H[e.kind] * u * enemyDepth(e) * e.scale;
  const float = e.kind === "demon" ? 6 * u * e.scale : 0;
  return enemyFeetY(e) - h - float;
}

/** Half width of the enemy, as a fraction of arena width. */
export function enemyHalfW(e: Enemy, aspect: number): number {
  const u = uHeight(aspect);
  return (MONSTER_W[e.kind] * u * enemyDepth(e) * e.scale) / 2 / aspect;
}

/** X position (width fraction) where an enemy makes contact with the player. */
export function contactX(e: Enemy, aspect: number): number {
  const u = uHeight(aspect);
  return PLAYER_X + (PLAYER_HALF_W * u) / aspect + enemyHalfW(e, aspect);
}

/** Where letter projectiles launch from (the player's keyboard). */
export function playerMuzzle(aspect: number): { x: number; y: number } {
  const u = uHeight(aspect);
  return { x: PLAYER_X + (6 * u) / aspect, y: PLAYER_FEET_Y - 11 * u };
}
