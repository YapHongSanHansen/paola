"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * An iOS-style modal sheet that stays inside the phone frame: grab handle,
 * title, 44pt close button, slides up from the bottom (platform-conventions).
 */
export function PhoneSheet({
  title,
  eyebrow,
  onClose,
  children,
  footer,
  className,
}: {
  title: string;
  eyebrow?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Portal to the phone screen so a sheet opened deep inside a tab still covers
  // the whole phone, like an iOS modal sheet. Sheets only open after a tap, so
  // the document is always there.
  const host = document.querySelector(".phone-screen");

  const sheet = (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in cursor-default bg-black/35"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative flex max-h-[88%] animate-sheet-in flex-col rounded-t-[28px] bg-background pb-6 shadow-2xl",
          className
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 pt-3 pb-3">
          <div className="min-w-0">
            {eyebrow && <div className="text-footnote font-medium text-muted-foreground">{eyebrow}</div>}
            <h2 id={titleId} className="text-title2 font-bold tracking-tight">
              {title}
            </h2>
          </div>
          <Button variant="secondary" size="icon-lg" className="size-11 rounded-full" onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </Button>
        </header>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-5">{children}</div>
        {footer && <div className="shrink-0 px-5 pt-4">{footer}</div>}
      </section>
    </div>
  );

  return host ? createPortal(sheet, host) : sheet;
}
