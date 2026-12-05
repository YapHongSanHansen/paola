import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ToastState {
  id: number;
  message: string;
  icon?: ReactNode;
  action?: { label: string; onClick: () => void };
}

/** A snackbar: icon, short message, optional Undo. Announced politely to screen readers. */
export function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-4 top-14 z-[45] flex justify-center">
      {toast && (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex w-full animate-toast-in items-center gap-2.5 rounded-2xl bg-foreground py-2.5 pr-2 pl-3.5 text-footnote font-medium text-background shadow-xl",
            !toast.action && "pr-3.5"
          )}
        >
          {toast.icon && <span className="shrink-0 [&_svg]:size-4">{toast.icon}</span>}
          <span className="min-w-0 flex-1">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onDismiss();
              }}
              className="h-9 shrink-0 cursor-pointer rounded-xl px-3 font-semibold text-brand-200 hover:bg-white/10"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
