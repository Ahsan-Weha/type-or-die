"use client";

import { audio } from "@/lib/audio";
import { updateSettings, useSettings } from "@/lib/storage";

export function SoundToggle({ className = "" }: { className?: string }) {
  const s = useSettings();
  const on = s.sound || s.music;
  return (
    <button
      type="button"
      aria-label={on ? "Mute all sound" : "Unmute sound"}
      aria-pressed={on}
      title={on ? "Mute (M)" : "Unmute (M)"}
      onClick={() => {
        audio.unlock();
        updateSettings({ sound: !on, music: !on });
        if (!on) setTimeout(() => audio.play("click"), 30);
      }}
      className={`glass grid h-11 w-11 place-items-center rounded-2xl text-ink transition hover:text-white hover:shadow-[0_0_0_1px_rgba(180,82,255,0.5)] ${className}`}
    >
      {on ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          <path d="m16 9 6 6M22 9l-6 6" />
        </svg>
      )}
    </button>
  );
}

export function GearButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label="Open settings"
      title="Settings"
      onClick={() => {
        audio.unlock();
        audio.play("click");
        onClick();
      }}
      className={`glass grid h-11 w-11 place-items-center rounded-2xl text-ink transition hover:text-white hover:shadow-[0_0_0_1px_rgba(180,82,255,0.5)] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
  );
}
