import type { Metadata } from "next";
import { Suspense } from "react";
import { GameScreen } from "@/components/game/GameScreen";

export const metadata: Metadata = {
  title: "Play — TYPE OR DIE 💀",
};

export default function PlayPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 grid place-items-center bg-void font-display text-2xl text-mist">LOADING…</div>}>
      <GameScreen />
    </Suspense>
  );
}
