import React from "react";

export default function PageHeader({
  icon: Icon,
  badge,
  title,
  description,
  step,
  onSelectStep,
  customSteps,
  activeCustomStep,
  onSelectCustomStep,
  action
}) {
  const defaultSteps = [
    { id: "gov-org", num: 1, label: "Org" },
    { id: "gov-data", num: 2, label: "Data" },
    { id: "gov-collection", num: 3, label: "Purpose" },
    { id: "gov-rules", num: 4, label: "Rules" }
  ];

  const stepsToRender = customSteps || (step ? defaultSteps : null);

  return (
    <div className="relative overflow-hidden bg-surface border border-hairline border-l-4 border-l-brand rounded p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {Icon && (
        <Icon
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-3 -bottom-4 w-28 h-28 text-brand opacity-[0.04]"
          strokeWidth={1.25}
        />
      )}
      <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
        {Icon && (
          <div className="w-10 h-10 rounded-sm bg-subtle border border-hairline text-brand flex items-center justify-center flex-shrink-0">
            <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </div>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-semibold text-ink-primary tracking-[-0.02em] leading-tight">
              {title}
            </h1>
            {badge && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-xs font-medium bg-subtle text-brand border border-hairline">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="text-sm text-ink-muted mt-1 leading-snug">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="relative flex flex-wrap items-center gap-3 flex-shrink-0">
        {stepsToRender && (
          <div className="flex items-center gap-1 bg-canvas border border-hairline rounded-sm p-1 overflow-x-auto max-w-full">
            {stepsToRender.map((s) => {
              const isCurrent = customSteps ? s.id === activeCustomStep : s.num === step;
              const isDone = customSteps
                ? stepsToRender.findIndex((x) => x.id === activeCustomStep) > stepsToRender.findIndex((x) => x.id === s.id)
                : s.num < step;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => (customSteps ? onSelectCustomStep?.(s.id) : onSelectStep?.(s.id))}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all flex items-center gap-1.5 ${
                    isCurrent
                      ? "bg-brand text-white shadow-sm"
                      : isDone
                      ? "text-emerald-600 dark:text-emerald-400 hover:bg-hover"
                      : "text-ink-muted hover:text-ink-primary hover:bg-hover"
                  }`}
                >
                  <span className="font-mono text-[10px]">{s.num}</span>
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        )}
        {action}
      </div>
    </div>
  );
}
