import React from "react";

export default function Select({ label, children, error, className = "", id, ...props }) {
  const selectId = id || (label ? `select-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : undefined);
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-[12px] font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full h-9 px-3 rounded-md bg-canvas border text-[13.5px] text-ink-primary transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand ${
          error ? "border-rose-500" : "border-hairline"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-[11px] text-rose-500">{error}</p>}
    </div>
  );
}
