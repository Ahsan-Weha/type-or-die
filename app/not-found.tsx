import Link from "next/link";
import { SkullIcon } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <SkullIcon className="mx-auto h-24 w-24" />
        <h1 className="mt-6 font-display text-4xl text-ink">404: PAGE GOT EATEN</h1>
        <p className="mt-3 text-mist">A WiFi Zombie ate this page. It was probably looking for the password.</p>
        <Link href="/" className="mt-8 inline-block rounded-2xl bg-orange px-6 py-3 font-display text-[#1a0612]">
          Back to safety
        </Link>
      </div>
    </main>
  );
}
