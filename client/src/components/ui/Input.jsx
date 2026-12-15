import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Input({ label, hint, error, className = "", id, type = "text", ...props }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink-secondary tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          className={`w-full h-9 px-3 rounded-sm bg-canvas border text-sm text-ink-primary placeholder:text-ink-muted select-text cursor-text pointer-events-auto transition-colors focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand ${
            isPassword ? "pr-10" : ""
          } ${error ? "border-[#991B1B]" : "border-hairline"} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-sm text-ink-muted hover:text-ink-primary transition-colors"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Eye className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && <p className="text-xs text-[#991B1B] dark:text-rose-400">{error}</p>}
    </div>
  );
}
