import React from "react";
import { Inbox } from "lucide-react";
import Button from "./Button";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "No records found",
  description = "Get started by creating your first entry.",
  actionLabel,
  onAction
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 bg-canvas border border-dashed border-hairline rounded">
      <div className="w-10 h-10 rounded-sm bg-subtle border border-hairline flex items-center justify-center text-ink-muted mb-3">
        <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
      </div>
      <h4 className="text-sm font-semibold text-ink-primary">{title}</h4>
      <p className="text-xs text-ink-muted max-w-sm mt-1">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
