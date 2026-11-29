"use client";

import { useEffect, useRef } from "react";
import { drawMonster, drawPlayer, drawPowerUp, drawShadow } from "@/lib/game/art";
import { POWERUPS } from "@/lib/game/monsters";
import type { MonsterKind, PowerUpKind } from "@/lib/game/types";
import { prefersReducedMotion, useSettings } from "@/lib/storage";

type PortraitKind = Exclude<MonsterKind, "powerup"> | "player" | `power:${PowerUpKind}`;

const HEIGHT_U: Record<string, number> = {
  zombie: 38,
  chicken: 26,
  corporate: 38,
  demon: 34,
  final: 40,
  player: 34,
};

/** A small animated canvas portrait of a character, used on the landing page. */
export function MonsterPortrait({
  kind,
  className = "",
  label,
  pose = "walk",
}: {
  kind: PortraitKind;
  className?: string;
  label: string;
  pose?: "walk" | "attack";
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const settings = useSettings();
  const reduced = prefersReducedMotion(settings);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let visible = true;
    const seed = Math.random() * 100;
    const start = performance.now();

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = reduced ? 1200 : now - start;
      if (kind.startsWith("power:")) {
        const pk = kind.slice(6) as PowerUpKind;
        const u = Math.min(w, h) / 16;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        drawPowerUp(ctx, pk, u, t, POWERUPS[pk].color);
        ctx.restore();
      } else {
        const u = Math.min(h / (HEIGHT_U[kind] ?? 36), w / 30);
        ctx.save();
        ctx.translate(w / 2, h * 0.92);
        drawShadow(ctx, u, kind === "final" ? 16 : 9);
        if (kind === "player") {
          drawPlayer(ctx, u, {
            t,
            hurtT: 0,
            typeT: Math.floor(t / 400) % 2 === 0 ? 100 : 0,
            mood: "focus",
            dead: false,
            deadT: 0,
            win: false,
            running: true,
          });
        } else {
          const attacking = pose === "attack" && Math.floor(t / 1400) % 2 === 1;
          drawMonster(ctx, kind as Exclude<MonsterKind, "powerup">, u, {
            t: t,
            state: attacking ? "attack" : "walk",
            stateT: attacking ? (t % 1400) * 0.45 : 0,
            boss: false,
            seed,
            hit: 0,
          });
        }
        ctx.restore();
      }
      if (!reduced && visible) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was && !reduced) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    // Wait a frame so fonts/layout settle
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [kind, reduced, pose]);

  return <canvas ref={ref} role="img" aria-label={label} className={`block ${className}`} />;
}
