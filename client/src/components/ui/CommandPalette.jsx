import React, { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, Command } from "lucide-react";

function fuzzyScore(text, query) {
  if (!query) return 1;
  const t = text.toLowerCase();
  const q = query.toLowerCase();
  if (t.includes(q)) return 100 - t.indexOf(q);

  // Word-level + similarity (subsequence / bigram overlap for typos like "nomine" or "adhaar")
  const tokens = q.split(/\s+/).filter(Boolean);
  let total = 0;
  for (const tok of tokens) {
    if (t.includes(tok)) {
      total += 50;
      continue;
    }
    // Subsequence match
    let ti = 0;
    let qi = 0;
    while (ti < t.length && qi < tok.length) {
      if (t[ti] === tok[qi]) qi++;
      ti++;
    }
    if (qi === tok.length) {
      total += 25;
      continue;
    }
    // Bigram overlap for minor typos
    if (tok.length >= 3) {
      let hits = 0;
      for (let i = 0; i < tok.length - 1; i++) {
        if (t.includes(tok.slice(i, i + 2))) hits++;
      }
      const ratio = hits / (tok.length - 1);
      if (ratio >= 0.6) total += Math.round(ratio * 20);
    }
  }
  return total;
}

export default function CommandPalette({ open, onClose, items, onSelect }) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose?.();
        else onSelect?.({ type: "TOGGLE_PALETTE" });
      } else if (open && e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, onSelect]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return items.slice(0, 20);
    return items
      .map((item) => {
        const hay = `${item.label} ${item.group} ${item.keywords || ""}`;
        return { item, score: fuzzyScore(hay, q) };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 25)
      .map((x) => x.item);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global portal search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl bg-surface border border-hairline rounded-xl shadow-elevated overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-hairline">
          <Search className="w-4 h-4 text-brand flex-shrink-0" strokeWidth={1.75} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything: nominee, Aadhaar, retention, St. Peter, vendor, consent, breach..."
            className="w-full bg-transparent text-[14px] text-ink-primary placeholder:text-ink-muted outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-mono text-ink-muted bg-subtle border border-hairline rounded">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-ink-muted">
              No matching pages, forms, or records found for "{query}".
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon || Command;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose?.();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left hover:bg-hover transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-md bg-subtle border border-hairline flex items-center justify-center text-ink-secondary group-hover:text-brand flex-shrink-0">
                      <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-ink-primary truncate">{item.label}</div>
                      <div className="text-[11px] text-ink-muted truncate">{item.group}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
