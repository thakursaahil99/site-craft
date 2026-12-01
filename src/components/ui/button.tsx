"use client";
import { motion, type HTMLMotionProps } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

type Variant = "primary" | "amber" | "ghost" | "outline" | "dark" | "danger" | "soft";
type Size = "sm" | "md" | "lg" | "xl";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-glow hover:bg-brand-600",
  amber: "bg-amber text-ink shadow-amber hover:bg-[#ffbd45]",
  dark: "bg-ink text-white hover:bg-ink-2",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
  outline: "bg-white text-ink ring-1 ring-line hover:ring-ink/20 shadow-soft",
  soft: "bg-brand-50 text-brand hover:bg-brand-100",
  danger: "bg-danger text-white hover:bg-[#b42318]",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5 rounded-xl",
  md: "h-11 px-5 text-[0.95rem] gap-2 rounded-2xl",
  lg: "h-14 px-6 text-base gap-2.5 rounded-2xl",
  xl: "h-16 px-7 text-lg gap-3 rounded-[1.35rem]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(
    "relative inline-flex select-none items-center justify-center font-semibold transition-colors duration-200 disabled:opacity-55",
    VARIANTS[variant],
    SIZES[size],
    extra,
  );
}

type ButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children?: ReactNode;
};

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="size-5" /> : children}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

export function ButtonLink({ href, variant = "primary", size = "md", className, children, ...rest }: { href: string; variant?: Variant; size?: Size; className?: string; children: ReactNode; target?: string; rel?: string; "aria-label"?: string }) {
  return (
    <MotionLink href={href} whileTap={{ scale: 0.96 }} whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </MotionLink>
  );
}
