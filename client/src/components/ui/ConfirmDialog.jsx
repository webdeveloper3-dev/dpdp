import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, Trash2, X } from "lucide-react";
import Button from "./Button";

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirmAction = useCallback((options = {}) => {
    return new Promise((resolve) => {
      setState({
        title: options.title || "Confirm Action",
        message: options.message || "Are you sure you want to proceed?",
        confirmLabel: options.confirmLabel || "Confirm",
        cancelLabel: options.cancelLabel || "Cancel",
        variant: options.variant || "primary", // primary | warning | danger
        resolve
      });
    });
  }, []);

  const handleClose = (result) => {
    if (state?.resolve) state.resolve(result);
    setState(null);
  };

  useEffect(() => {
    if (!state) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") handleClose(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  const variantConfig = {
    danger: {
      topBorder: "border-t-rose-600",
      iconWrap: "bg-rose-500/10 text-rose-600 border-rose-500/30",
      icon: Trash2,
      btnClass: "!bg-rose-600 hover:!bg-rose-700 !text-white"
    },
    warning: {
      topBorder: "border-t-amber-600",
      iconWrap: "bg-amber-500/10 text-amber-700 border-amber-500/30",
      icon: AlertTriangle,
      btnClass: "!bg-amber-600 hover:!bg-amber-700 !text-white"
    },
    primary: {
      topBorder: "border-t-brand",
      iconWrap: "bg-brand/10 text-brand border-brand/30",
      icon: CheckCircle2,
      btnClass: ""
    }
  };

  const cfg = variantConfig[state?.variant] || variantConfig.primary;
  const Icon = cfg.icon || ShieldAlert;

  return (
    <ConfirmContext.Provider value={confirmAction}>
      {children}
      {state && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          onClick={() => handleClose(false)}
        >
          <div
            className={`w-full max-w-md bg-surface border border-hairline border-t-4 ${cfg.topBorder} rounded shadow-lg overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-sm border flex items-center justify-center flex-shrink-0 ${cfg.iconWrap}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink-primary leading-snug">
                      {state.title}
                    </h3>
                    <p className="text-[13px] text-ink-secondary mt-1 leading-relaxed">
                      {state.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  className="p-1 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-hover"
                  aria-label="Close confirmation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 py-3 bg-subtle/50 border-t border-hairline flex items-center justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => handleClose(false)}>
                {state.cancelLabel}
              </Button>
              <Button size="sm" className={cfg.btnClass} onClick={() => handleClose(true)}>
                {state.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return async (opts) => window.confirm(opts?.message || opts?.title || "Proceed?");
  }
  return ctx;
}
