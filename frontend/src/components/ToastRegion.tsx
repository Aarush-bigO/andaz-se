"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "info" | "warning" | "error";

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  variant: ToastVariant;
  durationMs?: number;
}

interface ToastRegionProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  suppressed?: boolean;
}

export function ToastRegion({ toasts, onDismiss, suppressed = false }: ToastRegionProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef<boolean>(false);

  // Use native Top Layer popover="manual" when supported and not suppressed behind a modal
  useEffect(() => {
    const el = popoverRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    try {
      if (toasts.length > 0 && !suppressed) {
        if (!el.matches(":popover-open")) el.showPopover();
      } else if (el.matches(":popover-open")) {
        el.hidePopover();
      }
    } catch {
      // Ignore transient state errors
    }
  }, [toasts.length, suppressed]);

  // Announce newest toast cleanly for screen readers via ariaNotify when available
  useEffect(() => {
    const latest = toasts[toasts.length - 1];
    if (!latest || suppressed) return;
    const doc = document as Document & { ariaNotify?: (msg: string) => void };
    if (typeof doc.ariaNotify === "function") {
      doc.ariaNotify(`${latest.title}: ${latest.message}`);
    }
  }, [toasts, suppressed]);

  // Auto-dismiss timers (paused when hovered or focused inside toast region)
  useEffect(() => {
    if (toasts.length === 0 || suppressed) return;
    const timers = toasts.map((t) => {
      const ms = t.durationMs ?? (t.variant === "error" ? 7000 : 4500);
      return window.setTimeout(() => {
        if (!pausedRef.current) {
          onDismiss(t.id);
        }
      }, ms);
    });
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts, onDismiss, suppressed]);

  return (
    <>
      <div
        ref={popoverRef}
        popover="manual"
        role="region"
        aria-label="Notifications"
        className={`toast-region ${toasts.length > 0 && !suppressed ? "has-toasts" : ""}`}
        onMouseEnter={() => {
          pausedRef.current = true;
        }}
        onMouseLeave={() => {
          pausedRef.current = false;
        }}
        onFocusCapture={() => {
          pausedRef.current = true;
        }}
        onBlurCapture={() => {
          pausedRef.current = false;
        }}
      >
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-card toast-${toast.variant}`}>
            <div className="toast-icon" aria-hidden="true">
              {toast.variant === "success" ? (
                <CheckCircle2 size={18} />
              ) : toast.variant === "warning" || toast.variant === "error" ? (
                <AlertTriangle size={18} />
              ) : (
                <Info size={18} />
              )}
            </div>
            <div className="toast-body">
              <strong className="toast-title">{toast.title}</strong>
              <p className="toast-msg">{toast.message}</p>
            </div>
            <button
              type="button"
              className="toast-close"
              onClick={() => onDismiss(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
            >
              <X size={15} aria-hidden="true" />
            </button>
            <div
              className="toast-progress"
              style={{
                animationDuration: `${toast.durationMs ?? (toast.variant === "error" ? 7000 : 4500)}ms`,
              }}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>

      {/* Screen-reader fallback live region when ariaNotify is absent */}
      <div className="visually-hidden" aria-live="polite">
        {toasts.length > 0 ? `${toasts[toasts.length - 1].title}: ${toasts[toasts.length - 1].message}` : ""}
      </div>
    </>
  );
}
