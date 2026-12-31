"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "soft";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  loading,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.97] select-none whitespace-nowrap";
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-primary text-primary-ink shadow-soft hover:brightness-105",
    secondary: "border border-line bg-surface text-ink hover:bg-hover",
    ghost: "text-ink-soft hover:bg-hover hover:text-ink",
    danger: "bg-danger text-white hover:brightness-105",
    soft: "bg-hover text-ink hover:brightness-95",
  };
  const sizes: Record<ButtonSize, string> = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-12 px-6 text-base",
    icon: "h-10 w-10 p-0",
  };
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(base, variants[variant], sizes[size], className)}
    >
      {loading ? <Loader2 className="h-4 w-4 nv-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
