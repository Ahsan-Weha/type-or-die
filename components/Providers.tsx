"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { audio } from "@/lib/audio";
import { prefersReducedMotion, useSettings } from "@/lib/storage";

/** App-wide wiring: audio settings, audio unlock on first gesture, reduced motion. */
export function Providers({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const reduced = prefersReducedMotion(settings);

  useEffect(() => {
    audio.configure({ sound: settings.sound, music: settings.music, volume: settings.volume });
  }, [settings.sound, settings.music, settings.volume]);

  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduced);
  }, [reduced]);

  return <MotionConfig reducedMotion={reduced ? "always" : "never"}>{children}</MotionConfig>;
}
