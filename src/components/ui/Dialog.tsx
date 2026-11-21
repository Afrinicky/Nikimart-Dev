"use client";

import { useCallback, useEffect, useId, useRef, type ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The one modal in the shop.
 *
 * There were five of these, hand-rolled, and every one of them had the same
 * three holes. The worst was the checkout: tab out of "Pay with Paystack" and
 * focus walked into the storefront behind it, which was still scrollable and
 * still clickable, with no way back to the dialog except a mouse. The backdrop
 * was a full-screen `<button aria-label="Close">`, so the first thing in the
 * tab order was an invisible control covering the whole page, ahead of the
 * dialog's own content. And closing restored focus to nothing, so a keyboard
 * user landed back at the top of the document having lost the bundle they were
 * looking at.
 *
 * All three are solved by the platform rather than by us. `showModal()` puts
 * the dialog in the top layer, makes everything behind it inert — not just
 * visually, genuinely unfocusable and unclickable — traps focus inside, and
 * returns focus to whatever opened it on close. Escape comes free as the
 * `cancel` event. That is less code than the version it replaces and it is
 * correct in cases we would not have thought to handle.
 *
 * What is left for us: the backdrop click, the body scroll lock (the top layer
 * does not imply one), and `overscroll-behavior: contain` so that scrolling to
 * the bottom of the sheet on a phone stops there instead of dragging the shop
 * along behind it.
 */
export function Dialog({
  open,
  onClose,
  title,
  caption,
  onBack,
  children,
  footer,
  /** Wider than the default for dialogs that hold a table or a long form. */
  size = "md",
  /**
   * Set while a payment is being started, to stop Escape and the backdrop
   * dismissing a dialog mid-request.
   */
  locked = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  caption?: string;
  onBack?: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg";
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const close = useCallback(() => {
    if (!locked) onClose();
  }, [locked, onClose]);

  // Open and close through the imperative API, because that is what puts the
  // dialog in the top layer. Rendering `<dialog open>` declaratively does not:
  // it shows the element as a plain block, with no inertness, no focus trap
  // and no backdrop — which looks like it works and is exactly the bug this
  // component exists to remove.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Escape fires `cancel`. Taking it over keeps one close path, so a locked
  // dialog cannot be dismissed by key while it can't be dismissed by click.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onCancel = (e: Event) => {
      e.preventDefault();
      close();
    };
    el.addEventListener("cancel", onCancel);
    return () => el.removeEventListener("cancel", onCancel);
  }, [close]);

  // The page behind is inert, but it still scrolls under the sheet. Locked on
  // the element rather than through a class so nothing has to be unwound if a
  // second dialog opens over this one.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // A modal dialog's backdrop is not a child, so a click on it lands on
      // the dialog element itself. The panel inside stops its own clicks, so
      // this only ever fires for the area around it.
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={cn(
        "niki-dialog m-0 max-h-dvh max-w-none border-0 bg-transparent p-0",
        // Bottom sheet under the thumb on a phone, centred card from `sm`.
        "fixed inset-0 h-full w-full",
      )}
    >
      <div className="flex h-full w-full items-end justify-center sm:items-center sm:p-4">
        <div
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "niki-dialog-panel flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl",
            size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md",
          )}
        >
          <div className="flex shrink-0 items-center gap-3 border-b border-niki-edge bg-white px-5 py-4">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="niki-press niki-focus -ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-niki-muted hover:bg-niki-surface hover:text-niki-ink"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : null}
            <div className="min-w-0 flex-1">
              <h2
                id={titleId}
                className="font-display text-lg font-bold leading-tight text-niki-ink"
              >
                {title}
              </h2>
              {caption ? <p className="truncate text-xs text-niki-muted">{caption}</p> : null}
            </div>
            <button
              type="button"
              onClick={close}
              disabled={locked}
              aria-label="Close"
              // 44px, because this is the control people reach for when they
              // have changed their mind, usually on a phone. It was 32px.
              className="niki-press niki-focus -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-niki-muted hover:bg-niki-surface hover:text-niki-ink disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* The only scrolling region, so the header and footer stay put and
              the scroll stops at its own edges. */}
          <div className="niki-dialog-scroll min-h-0 flex-1 overflow-y-auto p-5">{children}</div>

          {footer ? (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-niki-edge bg-white px-5 py-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:pb-4">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
