import React from "react";

const VARIANTS = {
  neutral: "bg-subtle text-ink-secondary border-hairline",
  accent: "bg-brand/10 text-brand border-brand/30 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/30",
  success: "bg-[#E6F4EE] text-[#115E3B] border-[#A3D9BE] dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
  warning: "bg-[#FBF3E4] text-[#8A4B08] border-[#E7C992] dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30",
  danger: "bg-[#FAE8E8] text-[#8F1D1D] border-[#E6B0B0] dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/30"
};

export default function Badge({ children, variant = "neutral", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11.5px] font-medium border tabular-nums tracking-tight ${VARIANTS[variant] || VARIANTS.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
