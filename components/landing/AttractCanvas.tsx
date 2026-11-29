"use client";

import { useEffect, useRef } from "react";
import { GameEngine } from "@/lib/game/engine";
import { Renderer } from "@/lib/game/renderer";
import { prefersReducedMotion, useSettings } from "@/lib/storage";

/**
 * Hero "attract mode": the real game engine running with a bot typist,
 * rendered by the real renderer. Pauses when off-screen.
 */
export function AttractCanvas({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useSettings();
  const reduced = prefersReducedMotion(settings);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    let renderer: Renderer;
    try {
      renderer = new Renderer(canvas, { reducedMotion: reduced, screenShake: false });
    } catch {
      return;
    }
    let engine = new GameEngine({ mode: "survival", difficulty: "normal", duration: 60, demo: true, reducedMotion: reduced });
    let raf = 0;
    let last = performance.now();
    let visible = true;

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      renderer.resize(r.width, r.height);
      engine.setAspect(renderer.aspect);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // Warm up so there is action on first paint
    for (let i = 0; i < 60; i++) engine.update(33);

    const loop = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      engine.update(dt);
      // Keep the demo fresh: restart every ~90s
      if (engine.state.clock > 90000) {
        engine = new GameEngine({ mode: "survival", difficulty: "normal", duration: 60, demo: true, reducedMotion: reduced });
        engine.setAspect(renderer.aspect);
      }
      renderer.render(engine.state, now);
      if (visible) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting && !document.hidden;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(wrap);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [reduced]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label="Gameplay preview: a tiny human types words to blast an approaching WiFi zombie, an angry chicken and a corporate boss."
      />
    </div>
  );
}
