"use client";

import { useRef } from "react";

const ROWS = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm"];

/**
 * On-screen keyboard for touch devices. Uses pointerdown for instant response
 * and never steals focus, so the page doesn't zoom or scroll.
 */
export function VirtualKeyboard({
  onKey,
  onBackspace,
  highlight,
}: {
  onKey: (ch: string) => void;
  onBackspace: () => void;
  highlight: string | null;
}) {
  const lastRef = useRef<{ k: string; t: number }>({ k: "", t: 0 });

  const press = (k: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    // ignore ghost double-fires
    const now = performance.now();
    if (lastRef.current.k === k && now - lastRef.current.t < 25) return;
    lastRef.current = { k, t: now };
    if (navigator.vibrate) navigator.vibrate(8);
    if (k === "⌫") onBackspace();
    else onKey(k);
  };

  const keyCls =
    "flex h-11 flex-1 select-none items-center justify-center rounded-lg border font-mono text-base font-bold transition-[transform,background] active:scale-95 active:bg-orange active:text-[#1a0612] sm:h-12";

  return (
    <div className="relative z-20 select-none bg-night px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5" role="group" aria-label="On-screen keyboard">
      <div className="mx-auto flex max-w-2xl flex-col gap-1.5">
        {ROWS.map((row, ri) => (
          <div key={row} className="flex gap-1" style={{ paddingInline: ri === 2 ? "4%" : ri === 3 ? "0" : 0 }}>
            {ri === 3 && (
              <button type="button" tabIndex={-1} onPointerDown={press("_")} className={`${keyCls} max-w-[3.2rem] border-white/10 bg-grape text-amber`} aria-label="underscore">
                _
              </button>
            )}
            {row.split("").map((k) => (
              <button
                key={k}
                type="button"
                tabIndex={-1}
                onPointerDown={press(k)}
                aria-label={k}
                className={`${keyCls} ${
                  highlight === k ? "border-orange/80 bg-orange/25 text-white" : "border-white/10 bg-plum text-ink"
                } ${ri === 0 ? "h-9 text-sm sm:h-10" : ""}`}
              >
                {k}
              </button>
            ))}
            {ri === 3 && (
              <button type="button" tabIndex={-1} onPointerDown={press("⌫")} className={`${keyCls} max-w-[3.6rem] border-white/10 bg-grape text-mist`} aria-label="Drop target">
                ⌫
              </button>
            )}
          </div>
        ))}
        <div className="flex gap-1">
          <button
            type="button"
            tabIndex={-1}
            onPointerDown={press(" ")}
            className={`${keyCls} ${highlight === " " ? "border-orange/80 bg-orange/25" : "border-white/10 bg-plum"} text-xs uppercase tracking-widest text-mist`}
            aria-label="space"
          >
            space
          </button>
        </div>
      </div>
    </div>
  );
}
