"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { DIFFICULTIES } from "@/lib/game/modes";
import type { Difficulty } from "@/lib/game/types";
import { audio } from "@/lib/audio";
import { resetRecords, updateSettings, useSettings, type Settings } from "@/lib/storage";
import { Button } from "./Button";

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div>
        <div className="font-semibold text-ink">{label}</div>
        {hint && <div className="text-xs text-fog">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        audio.unlock();
        audio.play("click");
        onChange(!checked);
      }}
      className={`relative h-8 w-14 rounded-full border transition-colors ${
        checked ? "border-orange/70 bg-orange/80" : "border-white/15 bg-white/10"
      }`}
    >
      <span
        className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[left] ${checked ? "left-7" : "left-1"}`}
      />
    </button>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-xl border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => {
            audio.play("click");
            onChange(o.value);
          }}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
            value === o.value ? "bg-orange text-[#1a0612]" : "text-mist hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsPanel() {
  const s = useSettings();
  const set = (p: Partial<Settings>) => updateSettings(p);
  const [confirmReset, setConfirmReset] = useState(false);
  const nameId = useId();

  return (
    <div className="divide-y divide-white/5">
      <Row label="Sound effects">
        <Toggle label="Sound effects" checked={s.sound} onChange={(v) => set({ sound: v })} />
      </Row>
      <Row label="Music" hint="Synthwave, generated live">
        <Toggle
          label="Music"
          checked={s.music}
          onChange={(v) => {
            set({ music: v });
          }}
        />
      </Row>
      <Row label="Volume">
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.volume}
          aria-label="Volume"
          onChange={(e) => set({ volume: Number(e.target.value) })}
          className="w-40 accent-orange"
        />
      </Row>
      <Row label="Difficulty" hint={DIFFICULTIES[s.difficulty].desc}>
        <Segmented<Difficulty>
          label="Difficulty"
          value={s.difficulty}
          onChange={(v) => set({ difficulty: v })}
          options={(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => ({ value: d, label: DIFFICULTIES[d].name }))}
        />
      </Row>
      <Row label="Time Attack length">
        <Segmented<30 | 60>
          label="Time Attack length"
          value={s.duration}
          onChange={(v) => set({ duration: v })}
          options={[
            { value: 30, label: "30s" },
            { value: 60, label: "60s" },
          ]}
        />
      </Row>
      <Row label="Reduced motion" hint="Fewer particles, no shake or flashes">
        <Segmented<Settings["reducedMotion"]>
          label="Reduced motion"
          value={s.reducedMotion}
          onChange={(v) => set({ reducedMotion: v })}
          options={[
            { value: "system", label: "System" },
            { value: "on", label: "On" },
            { value: "off", label: "Off" },
          ]}
        />
      </Row>
      <Row label="Screen shake">
        <Toggle label="Screen shake" checked={s.screenShake} onChange={(v) => set({ screenShake: v })} />
      </Row>
      <Row label="On-screen keyboard" hint="Auto shows it on touch devices">
        <Segmented<Settings["keyboard"]>
          label="On-screen keyboard"
          value={s.keyboard}
          onChange={(v) => set({ keyboard: v })}
          options={[
            { value: "auto", label: "Auto" },
            { value: "always", label: "Always" },
            { value: "never", label: "Never" },
          ]}
        />
      </Row>
      <Row label="Player name" hint="Shown on your local leaderboard">
        <input
          id={nameId}
          aria-label="Player name"
          value={s.playerName}
          maxLength={16}
          onChange={(e) => set({ playerName: e.target.value })}
          className="h-10 w-44 rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-sm text-ink outline-none focus:border-orange"
        />
      </Row>
      <Row label="Reset records" hint="Clears personal bests and the local leaderboard">
        {confirmReset ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                resetRecords();
                setConfirmReset(false);
              }}
            >
              Yes, wipe it
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setConfirmReset(true)}>
            Reset
          </Button>
        )}
      </Row>
    </div>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => ref.current?.querySelector<HTMLElement>("button, input")?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab" && ref.current) {
        const els = Array.from(ref.current.querySelectorAll<HTMLElement>("button, input, [tabindex]:not([tabindex='-1'])"));
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
      prev?.focus?.();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="glass-strong max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-3xl p-5 sm:p-7"
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 id={titleId} className="font-display text-2xl text-ink">
                Settings
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="grid h-10 w-10 place-items-center rounded-xl text-mist hover:bg-white/10 hover:text-white"
              >
                ✕
              </button>
            </div>
            <SettingsPanel />
            <p className="mt-4 text-xs text-fog">Settings save automatically on this device.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
