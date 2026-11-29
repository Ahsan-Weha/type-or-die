import Link from "next/link";

export function SkullIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="skull-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="0.5" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#ff2e55" />
        </linearGradient>
      </defs>
      <path
        d="M32 4C17 4 7 14.5 7 28c0 8 3.6 13.6 8.5 16.8V52a4 4 0 0 0 4 4h3v-5h4v5h3v-5h5v5h3v-5h4v5h3a4 4 0 0 0 4-4v-7.2C53.4 41.6 57 36 57 28 57 14.5 47 4 32 4Z"
        fill="url(#skull-g)"
        stroke="#12071f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M17 29c0-4 3-7 7-7s7 3 7 7-3 6-7 6-7-2-7-6Z" fill="#12071f" />
      <path d="M33 29c0-4 3-7 7-7s7 3 7 7-3 6-7 6-7-2-7-6Z" fill="#12071f" />
      <circle cx="26" cy="27.5" r="2" fill="#ffb340" />
      <circle cx="42" cy="27.5" r="2" fill="#ffb340" />
      <path d="M29 42l3-5 3 5z" fill="#12071f" />
      <rect x="20" y="8" width="7" height="4" rx="2" fill="#fff" opacity="0.35" />
    </svg>
  );
}

export function Logo({ size = "md", href = "/" }: { size?: "sm" | "md"; href?: string | null }) {
  const inner = (
    <span className="flex items-center gap-2">
      <SkullIcon className={size === "sm" ? "h-7 w-7" : "h-9 w-9"} />
      <span className={`text-logo whitespace-nowrap leading-none ${size === "sm" ? "text-base sm:text-lg" : "text-lg sm:text-2xl"}`}>TYPE OR DIE</span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={href} aria-label="TYPE OR DIE home" className="rounded-xl">
      {inner}
    </Link>
  );
}
