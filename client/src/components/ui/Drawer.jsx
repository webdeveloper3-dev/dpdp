import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function Drawer({ open, onClose, title, subtitle, children, footer, width = "max-w-md" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <div
      className="fixed inset-0 z-[100] !mt-0 flex justify-end bg-black/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`w-full ${width} h-full bg-surface border-l border-hairline shadow-elevated flex flex-col`}>
        <div className="px-5 py-4 border-b border-hairline flex items-start justify-between gap-4 flex-shrink-0">
          <div>
            <h3 className="text-[15px] font-semibold text-ink-primary">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-ink-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-hover transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
        <div className="p-5 flex-1 overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-hairline bg-surface flex-shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
