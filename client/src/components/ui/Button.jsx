import React from "react";
import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "bg-brand hover:bg-brand-hover text-white border border-brand-hover focus-visible:ring-brand/35",
  secondary:
    "bg-surface hover:bg-subtle text-ink-primary border border-hairline focus-visible:ring-brand/30",
  ghost:
    "bg-transparent hover:bg-subtle text-ink-secondary hover:text-ink-primary border border-transparent focus-visible:ring-brand/30",
  destructive:
    "bg-[#991B1B] hover:bg-[#7F1D1D] text-white border border-[#7F1D1D] focus-visible:ring-[#991B1B]/30",
  danger:
    "bg-[#991B1B] hover:bg-[#7F1D1D] text-white border border-[#7F1D1D] focus-visible:ring-[#991B1B]/30"
};

const SIZES = {
  xs: "h-7 px-2.5 text-xs rounded-sm gap-1.5",
  sm: "h-8 px-3 text-xs rounded-sm gap-1.5",
  md: "h-9 px-4 text-sm rounded-sm gap-2"
};

export default function Button({
  children,
  variant = "primary",
  size = "sm",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:pointer-events-none select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.sm} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />}
      {children}
    </button>
  );
}
