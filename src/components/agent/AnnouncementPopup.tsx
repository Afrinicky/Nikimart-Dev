"use client";

import { useEffect, useSyncExternalStore } from "react";
import { seenAnnouncements } from "@/components/agent/announcements-seen";
import { overlayBusy } from "@/components/agent/overlay-busy";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";

/**
 * Announcements, in front of the agent instead of behind a bell.
 *
 * A notice that changes how commission is paid, or what to do about a queued
 * order, is not something to leave on a Notifications screen and hope somebody
 * opens. It appears the moment they land, they acknowledge it, and it never
 * interrupts them again — dismissal is remembered per announcement, not per
 * session, so "Got it" means it.
 *
 * Several unseen notices queue rather than stack: one at a time, oldest first,
 * because two modals over each other is how people dismiss both without
 * reading either.
 */

export interface PopupAnnouncement {
  id: string;
  title: string;
  body: string;
  tone: string;
  createdAt: string;
}

const TONE_RING: Record<string, string> = {
  info: "bg-niki-trust",
  warning: "bg-niki-gold",
  success: "bg-niki-success",
};

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AnnouncementPopup({ announcements }: { announcements: PopupAnnouncement[] }) {
  const seen = useSyncExternalStore(
    seenAnnouncements.subscribe,
    seenAnnouncements.get,
    seenAnnouncements.empty,
  );
  const queue = announcements.filter((a) => !seen.includes(a.id));
  const current = queue[0] ?? null;

  // Escape dismisses, the page behind must not scroll under the sheet, and
  // anything else that wants the screen — the walkthrough — waits until this
  // has been acknowledged.
  useEffect(() => {
    if (!current) return;
    overlayBusy.set("announcement", true);
    return () => {
      overlayBusy.set("announcement", false);
    };
  }, [current]);

  if (!current) return null;

  const dismiss = () => seenAnnouncements.markSeen(current.id);

  return (
    <Dialog
      open
      onClose={dismiss}
      title="Announcement"
      size="lg"
      footer={
        <button
          type="button"
          onClick={dismiss}
          className="niki-press niki-focus rounded-xl bg-niki-black px-6 py-2.5 text-sm font-bold text-white"
        >
          Got it
        </button>
      }
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            TONE_RING[current.tone] ?? TONE_RING.info,
          )}
        />
        <div className="min-w-0">
          {/* The notice's own title sits under the dialog's heading, so it is
              an h3 — the dialog supplies the h2. */}
          <h3 className="font-display text-base font-bold uppercase text-niki-ink">
            {current.title}
          </h3>
          <p className="mt-0.5 text-xs text-niki-muted">{formatWhen(current.createdAt)}</p>
        </div>
      </div>

      {/* The admin writes plain text with line breaks; keep them. */}
      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-niki-subtle">
        {current.body}
      </p>

      {queue.length > 1 ? (
        <p className="mt-4 text-xs font-medium text-niki-muted">
          {queue.length - 1} more {queue.length - 1 === 1 ? "notice" : "notices"} after this
        </p>
      ) : null}
    </Dialog>
  );
}

/** The unread count for the bell, from the same seen-state the pop-up writes. */
export function useUnreadAnnouncements(ids: string[]): number {
  const seen = useSyncExternalStore(
    seenAnnouncements.subscribe,
    seenAnnouncements.get,
    seenAnnouncements.empty,
  );
  return ids.filter((id) => !seen.includes(id)).length;
}
