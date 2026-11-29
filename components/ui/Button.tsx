"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { audio } from "@/lib/audio";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "xl";

const base =
  "relative inline-flex select-none items-center justify-center gap-2 rounded-2xl font-display tracking-wide transition-[transform,box-shadow,background,color,border-color] duration-150 active:translate-y-[2px] disabled:pointer-events-none disabled:opacity-40 cursor-pointer";

const variants: Record<Variant, string> = {
  primary:
    "text-[#1a0612] bg-gradient-to-b from-[#ffc46b] via-[#ff7a1a] to-[#ff3d3d] shadow-[0_6px_0_#7a1a1a,0_14px_40px_-8px_rgba(255,100,40,0.75)] hover:shadow-[0_6px_0_#7a1a1a,0_18px_60px_-6px_rgba(255,100,40,0.95)] hover:brightness-110 active:shadow-[0_2px_0_#7a1a1a,0_8px_30px_-8px_rgba(255,100,40,0.8)]",
  secondary:
    "glass text-ink hover:border-neon/60 hover:text-white hover:shadow-[0_0_0_1px_rgba(180,82,255,0.5),0_10px_40px_-10px_rgba(180,82,255,0.7)]",
  ghost: "text-mist hover:text-white hover:bg-white/5",
  danger:
    "text-white bg-gradient-to-b from-[#ff5a7a] to-[#c3123a] shadow-[0_5px_0_#5e0a1d,0_12px_36px_-10px_rgba(255,46,85,0.8)] hover:brightness-110",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-14 px-7 text-base",
  xl: "h-16 px-10 text-xl sm:h-[4.5rem] sm:px-12 sm:text-2xl",
};

interface Common {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  onClick,
  ...rest
}: Common & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={(e) => {
        audio.unlock();
        audio.play("click");
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  children,
  href,
  ...rest
}: Common & { href: string } & Omit<ComponentProps<typeof Link>, "children" | "href">) {
  return (
    <Link
      href={href}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      onClick={() => {
        audio.unlock();
        audio.play("click");
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
