"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { MonsterPortrait } from "@/components/MonsterPortrait";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Logo, SkullIcon } from "@/components/ui/Logo";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { GearButton, SoundToggle } from "@/components/ui/SoundToggle";
import { DEATH_MESSAGES, MONSTERS, POWERUPS } from "@/lib/game/monsters";
import { MODE_ORDER, MODES } from "@/lib/game/modes";
import type { PowerUpKind } from "@/lib/game/types";
import { leaderboardWithRivals, useRecords, useSettings } from "@/lib/storage";
import { AttractCanvas } from "./AttractCanvas";
import { SpeedProgress } from "./SpeedProgress";
import { tierFor } from "@/lib/achievements";

export const AUTHOR = { name: "Ahsan Weha", url: "https://ahsan-weha.vercel.app", label: "ahsan-weha.vercel.app" };

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

function Section({ id, eyebrow, title, children, sub }: { id: string; eyebrow: string; title: ReactNode; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className="relative mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-24">
      <motion.div {...fade} className="mb-10 max-w-2xl">
        <div className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.3em] text-orange">{eyebrow}</div>
        <h2 className="font-display text-3xl leading-tight text-ink sm:text-5xl">{title}</h2>
        {sub && <p className="mt-4 text-base text-mist sm:text-lg">{sub}</p>}
      </motion.div>
      {children}
    </section>
  );
}

const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const ACCENT: Record<string, string> = {
  orange: "from-orange/30 to-transparent border-orange/40 text-orange",
  neon: "from-neon/30 to-transparent border-neon/40 text-neon-soft",
  red: "from-blood/30 to-transparent border-blood/40 text-blood",
  ice: "from-ice/25 to-transparent border-ice/40 text-ice",
};

export function LandingPage() {
  const router = useRouter();
  const records = useRecords();
  const settings = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const bestOverall = Object.values(records.best).reduce((m, r) => Math.max(m, r?.score ?? 0), 0);
  const board = leaderboardWithRivals(records, 7);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Enter" && tag !== "BUTTON" && tag !== "A") {
        e.preventDefault();
        router.push("/play?mode=survival&start=1");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, settingsOpen]);

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-orange focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>

      {/* ───────────── Nav ───────────── */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-void/70 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
          <Logo />
          <div className="hidden items-center gap-1 md:flex">
            {[
              ["How to play", "#how"],
              ["Modes", "#modes"],
              ["Monsters", "#monsters"],
              ["My speed", "#progress"],
              ["Leaderboard", "#leaderboard"],
            ].map(([label, href]) => (
              <a key={href} href={href} className="rounded-xl px-3 py-2 text-sm font-semibold text-mist transition hover:bg-white/5 hover:text-white">
                {label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <SoundToggle />
            <GearButton onClick={() => setSettingsOpen(true)} />
            <span className="hidden sm:block">
              <ButtonLink href="/play" size="sm">
                Play
              </ButtonLink>
            </span>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* ───────────── Hero ───────────── */}
        <section className="relative">
          <div className="pointer-events-none absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:pb-20 lg:pt-16">
            <div className="text-center lg:text-left">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange/30 bg-orange/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-amber"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-blood" /> Typing survival arcade
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 14 }}
                className="relative"
              >
                <span className="sr-only">TYPE OR DIE</span>
                <span aria-hidden="true" className="flex flex-col items-center leading-[0.86] lg:items-start">
                  <span className="text-logo text-[clamp(3.6rem,13vw,7.8rem)]">TYPE</span>
                  <span className="flex items-center gap-3">
                    <span className="font-display text-[clamp(1.6rem,5vw,3rem)] text-neon-soft [text-shadow:0_0_24px_rgba(180,82,255,0.7)]">OR</span>
                    <span className="text-logo text-[clamp(3.6rem,13vw,7.8rem)]">DIE</span>
                    <SkullIcon className="h-[clamp(3rem,10vw,6rem)] w-[clamp(3rem,10vw,6rem)] animate-wiggle" />
                  </span>
                </span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-6 font-display text-xl tracking-wide text-ink sm:text-2xl"
              >
                TYPE FAST. <span className="text-blood">OR GET EATEN.</span>
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mx-auto mt-4 max-w-md text-base text-mist lg:mx-0"
              >
                WiFi zombies, furious chickens and your boss are coming. Your keyboard is the only weapon you have. Good luck.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start"
              >
                <ButtonLink href="/play?mode=survival&start=1" size="xl" className="animate-pulse-glow w-full sm:w-auto">
                  ▶ PLAY NOW
                </ButtonLink>
                <ButtonLink href="#modes" variant="secondary" size="lg" className="w-full sm:w-auto">
                  Pick a mode
                </ButtonLink>
              </motion.div>
              <p className="mt-4 hidden text-sm text-fog sm:block">
                or press <kbd className="keycap">Enter</kbd> to start instantly
              </p>

              <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: "Personal best", value: bestOverall ? bestOverall.toLocaleString() : "—", small: false },
                  { label: "Best WPM", value: records.totals.bestWpm ? String(records.totals.bestWpm) : "—", small: false },
                  { label: "Speed rank", value: records.totals.bestWpm ? `${tierFor(records.totals.bestWpm).icon} ${tierFor(records.totals.bestWpm).name}` : "—", small: true },
                ].map((s) => (
                  <div key={s.label} className="glass rounded-2xl px-3 py-3 text-center lg:text-left">
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">{s.label}</div>
                    <div className={`mt-1 font-display text-ink ${s.small ? "text-xs leading-tight sm:text-sm" : "text-lg sm:text-2xl"}`}>{s.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 30, rotate: 1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <div className="absolute -inset-4 rounded-[2.2rem] bg-gradient-to-br from-orange/30 via-neon/20 to-blood/30 blur-2xl" aria-hidden="true" />
              <div className="relative rounded-[1.8rem] border border-white/10 bg-night p-2 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]">
                <div className="flex items-center justify-between px-3 py-2">
                  <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-3 w-3 rounded-full bg-blood" />
                    <span className="h-3 w-3 rounded-full bg-amber" />
                    <span className="h-3 w-3 rounded-full bg-lime" />
                  </div>
                  <span className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-mist">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-blood" /> live demo · bot typing
                  </span>
                </div>
                <AttractCanvas className="aspect-[16/10] w-full rounded-[1.3rem]" />
              </div>
              <motion.div
                className="glass absolute -bottom-5 -left-3 hidden rounded-2xl px-4 py-3 sm:block"
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
              >
                <div className="font-mono text-[10px] uppercase tracking-widest text-fog">Combo</div>
                <div className="font-display text-xl text-amber">x5 ON FIRE</div>
              </motion.div>
              <motion.div
                className="glass absolute -right-2 -top-5 hidden rounded-2xl px-4 py-3 sm:block"
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              >
                <div className="font-mono text-[10px] uppercase tracking-widest text-fog">Critical</div>
                <div className="font-display text-xl text-orange">+2X DMG</div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* ───────────── Death message ticker ───────────── */}
        <div className="relative border-y border-white/5 bg-plum/60 py-3" aria-hidden="true">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-sm text-mist">
            {[...DEATH_MESSAGES, ...DEATH_MESSAGES].map((m, i) => (
              <span key={i} className="flex items-center gap-10">
                {m} <span className="text-blood">💀</span>
              </span>
            ))}
          </div>
        </div>

        {/* ───────────── How to play ───────────── */}
        <Section id="how" eyebrow="How to play" title={<>Your keyboard is <span className="text-orange">the weapon</span>.</>}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: "01", title: "Monsters approach", body: "Each one carries a word. If it reaches you, you lose a heart.", icon: "👾" },
              { n: "02", title: "Type the word", body: "Just start typing. The closest monster is auto-targeted, or type another word's first letter to switch.", icon: "⌨️" },
              { n: "03", title: "Chain combos", body: "Clean words build your multiplier up to x5. Fast, perfect words land CRITICAL hits.", icon: "🔥" },
              { n: "04", title: "Grab power-ups", body: "Type the glowing bubbles for slow-mo, nukes, shields, 2x score and pizza.", icon: "🍕" },
            ].map((c, i) => (
              <motion.div key={c.n} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="glass group rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-orange">{c.n}</span>
                  <span className="text-3xl transition-transform group-hover:scale-125 group-hover:rotate-6" aria-hidden="true">
                    {c.icon}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-lg text-ink">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mist">{c.body}</p>
              </motion.div>
            ))}
          </div>

          <motion.div {...fade} className="glass mt-6 grid gap-6 rounded-3xl p-6 md:grid-cols-[1fr_1.3fr] md:items-center">
            <div>
              <h3 className="font-display text-xl text-ink">Keyboard shortcuts</h3>
              <p className="mt-2 text-sm text-mist">Mobile players get an on-screen keyboard tuned for every word in the game.</p>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {[
                ["Enter", "Start / play again"],
                ["Esc", "Pause & resume"],
                ["Backspace", "Drop current target"],
                ["R", "Restart (while paused)"],
                ["M", "Mute (while paused)"],
                ["Q", "Quit to menu (paused)"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center gap-3">
                  <dt>
                    <kbd className="keycap min-w-[5.5rem]">{k}</kbd>
                  </dt>
                  <dd className="text-mist">{v}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </Section>

        {/* ───────────── Modes ───────────── */}
        <Section id="modes" eyebrow="Game modes" title="Pick your poison." sub="Four ways to test your fingers. All of them end with something trying to eat you.">
          <div className="grid gap-5 md:grid-cols-2">
            {MODE_ORDER.map((id, i) => {
              const m = MODES[id];
              const best = records.best[id];
              return (
                <motion.article
                  key={id}
                  {...fade}
                  transition={{ ...fade.transition, delay: i * 0.06 }}
                  className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br ${ACCENT[m.accent]} p-[1px]`}
                >
                  <div className="relative flex h-full flex-col gap-5 rounded-[calc(1.5rem-1px)] bg-night/95 p-6 sm:flex-row">
                    <div className="relative grid h-36 w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-dusk/60 to-plum sm:h-auto sm:w-40">
                      <div className="absolute inset-x-0 bottom-0 h-1/3 grid-bg opacity-60" aria-hidden="true" />
                      <MonsterPortrait kind={m.preview} label={`${m.name} preview monster`} pose="attack" className="relative h-32 w-32 transition-transform duration-300 group-hover:scale-110" />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-display text-2xl text-ink">
                          <span aria-hidden="true">{m.icon}</span> {m.name}
                        </h3>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-fog">{m.short}</span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-mist">{m.description}</p>
                      <div className="mt-4 grid grid-cols-3 gap-2">
                        {m.stats.map((s) => (
                          <div key={s.label} className="rounded-xl border border-white/5 bg-white/[0.03] px-2 py-2 text-center">
                            <div className="font-mono text-[9px] uppercase tracking-widest text-fog">{s.label}</div>
                            <div className="font-display text-sm text-ink">{s.value}</div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <span className="text-xs text-fog">
                          Best: <span className="font-mono font-bold text-ink">{best ? best.score.toLocaleString() : "not yet"}</span>
                        </span>
                        <ButtonLink href={`/play?mode=${id}&start=1`} size="sm" variant={i === 0 ? "primary" : "secondary"}>
                          Play {m.name}
                        </ButtonLink>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </Section>

        {/* ───────────── Monsters ───────────── */}
        <Section id="monsters" eyebrow="The roster" title={<>Meet the things that <span className="text-blood">want you dead</span>.</>}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(["zombie", "chicken", "corporate", "demon", "final"] as const).map((k, i) => {
              const m = MONSTERS[k];
              const words = k === "final" ? ["it works on my machine", "your session has expired"] : [...m.words.medium.slice(0, 2), m.words.hard[0]];
              return (
                <motion.article
                  key={k}
                  {...fade}
                  transition={{ ...fade.transition, delay: i * 0.06 }}
                  className={`glass group flex flex-col rounded-3xl p-4 ${k === "final" ? "border-blood/40 sm:col-span-2 lg:col-span-1" : ""}`}
                >
                  <div className="relative grid h-40 place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-grape to-plum">
                    {k === "final" && <span className="absolute left-2 top-2 rounded-full bg-blood px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">Final boss</span>}
                    <MonsterPortrait kind={k} label={m.name} pose="attack" className="h-36 w-full transition-transform duration-300 group-hover:scale-110" />
                  </div>
                  <h3 className="mt-4 font-display text-lg" style={{ color: k === "chicken" ? "#ffffff" : m.color }}>
                    {m.name}
                  </h3>
                  <p className="text-sm text-mist">{m.tagline}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {words.map((w) => (
                      <code key={w} className="rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[11px] text-ink">
                        {w}
                      </code>
                    ))}
                  </div>
                  <p className="mt-auto pt-4 text-xs italic text-fog">&ldquo;{m.enter[0]}&rdquo;</p>
                </motion.article>
              );
            })}
          </div>

          <motion.div {...fade} className="mt-10">
            <h3 className="mb-4 font-display text-xl text-ink">Power-ups</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {(Object.keys(POWERUPS) as PowerUpKind[]).map((k) => (
                <div key={k} className="glass flex items-center gap-3 rounded-2xl p-3">
                  <MonsterPortrait kind={`power:${k}`} label={`${POWERUPS[k].label} power-up`} className="h-14 w-14 shrink-0" />
                  <div>
                    <div className="font-display text-sm" style={{ color: POWERUPS[k].color }}>
                      {POWERUPS[k].label}
                    </div>
                    <div className="text-xs leading-snug text-mist">{POWERUPS[k].desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </Section>

        {/* ───────────── Typing speed progress ───────────── */}
        <Section
          id="progress"
          eyebrow="Your typing speed"
          title={<>Get faster. <span className="text-orange">Every run counts.</span></>}
          sub="Every game tracks your words per minute. Climb the speed ranks, beat your best and unlock achievements. All stored on this device."
        >
          <SpeedProgress records={records} />
        </Section>

        {/* ───────────── Leaderboard ───────────── */}
        <Section id="leaderboard" eyebrow="Hall of fame" title="Beat the bots. Beat yourself." sub="Scores are stored on this device only, no account needed. CPU rivals keep the board honest.">
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <motion.div {...fade} className="glass overflow-hidden rounded-3xl">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Local leaderboard</caption>
                <thead className="border-b border-white/5 font-mono text-[10px] uppercase tracking-widest text-fog">
                  <tr>
                    <th scope="col" className="px-5 py-3">#</th>
                    <th scope="col" className="px-2 py-3">Player</th>
                    <th scope="col" className="hidden px-2 py-3 sm:table-cell">Mode</th>
                    <th scope="col" className="px-2 py-3 text-right">WPM</th>
                    <th scope="col" className="px-5 py-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((e, i) => (
                    <tr key={`${e.name}-${e.score}-${i}`} className={`border-b border-white/[0.03] ${e.cpu ? "" : "bg-orange/[0.07]"}`}>
                      <td className="px-5 py-3 font-display text-base text-mist">{i === 0 ? "👑" : i + 1}</td>
                      <td className="px-2 py-3">
                        <span className={`font-semibold ${e.cpu ? "text-mist" : "text-amber"}`}>{e.name}</span>
                        {e.cpu && <span className="ml-2 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-fog">CPU</span>}
                      </td>
                      <td className="hidden px-2 py-3 text-mist sm:table-cell">{MODES[e.mode].name}</td>
                      <td className="px-2 py-3 text-right font-mono text-mist">{e.wpm}</td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-ink">{e.score.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>

            <motion.div {...fade} className="glass rounded-3xl p-6">
              <h3 className="font-display text-xl text-ink">Your personal bests</h3>
              <ul className="mt-4 space-y-3">
                {MODE_ORDER.map((id) => {
                  const b = records.best[id];
                  return (
                    <li key={id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-black/20 px-4 py-3">
                      <div>
                        <div className="font-semibold text-ink">
                          <span aria-hidden="true">{MODES[id].icon}</span> {MODES[id].name}
                        </div>
                        <div className="text-xs text-fog">
                          {b ? `${b.wpm} WPM · ${b.accuracy}% acc · ${fmtTime(b.survivalMs)}` : "No run yet. The monsters are waiting."}
                        </div>
                      </div>
                      <div className="font-display text-lg text-amber">{b ? b.score.toLocaleString() : "—"}</div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 flex items-center justify-between text-xs text-fog">
                <span>
                  Playing as <span className="font-mono font-bold text-ink">{settings.playerName || "YOU"}</span>
                </span>
                <Button size="sm" variant="ghost" onClick={() => setSettingsOpen(true)}>
                  Change name
                </Button>
              </div>
            </motion.div>
          </div>
        </Section>

        {/* ───────────── Final CTA ───────────── */}
        <section className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <motion.div {...fade} className="relative overflow-hidden rounded-[2rem] border border-orange/30 bg-gradient-to-br from-grape via-plum to-night p-8 text-center sm:p-14">
            <div className="pointer-events-none absolute inset-0 grid-bg opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" aria-hidden="true" />
            <div className="relative mx-auto flex max-w-xs justify-center gap-2">
              <MonsterPortrait kind="player" label="The player character" className="h-28 w-24" />
              <MonsterPortrait kind="chicken" label="An angry chicken" pose="attack" className="h-28 w-24" />
            </div>
            <h2 className="relative mt-4 font-display text-3xl text-ink sm:text-5xl">The chicken is getting closer.</h2>
            <p className="relative mx-auto mt-3 max-w-md text-mist">It doesn&apos;t care about your excuses. Warm up those fingers.</p>
            <div className="relative mt-8 flex justify-center">
              <ButtonLink href="/play?mode=survival&start=1" size="xl">
                ▶ PLAY NOW
              </ButtonLink>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-white/5 bg-night/60 py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <Logo size="sm" />
            <p className="mt-3 max-w-md text-sm text-fog">
              A typing survival arcade game. Built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion &amp; Canvas. No monsters were harmed. Many keyboards were.
            </p>
          </div>
          <div className="glass flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-fog">Designed &amp; built by</div>
              <div className="mt-1 font-display text-2xl text-ink">{AUTHOR.name}</div>
            </div>
            <a
              href={AUTHOR.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 self-start rounded-2xl border border-orange/40 bg-orange/10 px-4 py-2.5 font-mono text-sm font-bold text-amber transition hover:border-orange hover:bg-orange/20 hover:text-white sm:self-auto"
            >
              {AUTHOR.label}
              <span aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                ↗
              </span>
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </div>
        <p className="mx-auto mt-8 max-w-6xl px-4 text-center text-xs text-fog sm:px-6">
          © {new Date().getFullYear()} {AUTHOR.name}. All rights reserved.
        </p>
      </footer>

      <SettingsModal open={settingsOpen} onClose={closeSettings} />
    </div>
  );
}
