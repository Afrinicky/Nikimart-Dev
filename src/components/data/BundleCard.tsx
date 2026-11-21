"use client";

import { useRef, type CSSProperties } from "react";
import { ArrowRight, Infinity as InfinityIcon } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { NETWORK_INFO, bundleLabel, type Network } from "@/lib/data-bundles/networks";

type Style = Pick<CSSProperties, "background" | "color" | "boxShadow">;

/**
 * One bundle, as a card.
 *
 * The network's own colour carries the card rather than trimming it: a full
 * band across the top and another across the action bar, with the numbers on
 * white in between. At a glance you read the operator from the colour, then the
 * two things that actually matter — how much data, and what it costs — side by
 * side in equal weight.
 *
 * Same component everywhere it appears, so a card on a phone, on the desktop
 * grid, and in the agent's own topup screen are recognisably the same object.
 */
export function BundleCard({
  network,
  sizeGb,
  price,
  validity,
  /** The secondary column's heading. "Cost" on a storefront, "Your cost" for an agent. */
  costLabel = "Cost",
  /** An extra line under the action bar, e.g. an agent's margin on the sale. */
  footnote,
  actionLabel = "Buy now",
  onSelect,
}: {
  network: Network;
  sizeGb: number;
  price: number;
  validity?: string;
  costLabel?: string;
  footnote?: string;
  actionLabel?: string;
  onSelect: () => void;
}) {
  const info = NETWORK_INFO[network];
  const band = `linear-gradient(135deg, ${info.accentFrom}, ${info.accentTo})`;
  // The badge and action text sit on the band, so they take the colour the
  // network declares as readable against it.
  const onBand = info.onAccent;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group niki-press niki-lift niki-focus flex w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-1 ring-niki-edge hover:shadow-xl"
    >
      {/* Colour band — the network's identity, and most of the card's weight. */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-3.5"
        style={{ background: band }}
      >
        <span className="font-display text-sm font-bold" style={{ color: onBand }}>
          {info.short} Data
        </span>
        <span
          className="flex items-center gap-1 rounded-md bg-niki-ink/85 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white"
          title={validity}
        >
          <InfinityIcon className="h-3 w-3" />
          Non-expiry
        </span>
      </div>

      {/* The two numbers, given equal room and a rule between them. */}
      <div className="grid flex-1 grid-cols-2 divide-x divide-niki-edge-strong">
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-niki-muted">Data</p>
          <p className="mt-0.5 font-figures text-lg font-bold text-niki-ink sm:text-xl">
            {bundleLabel(sizeGb)}
          </p>
        </div>
        <div className="px-4 py-3.5">
          <p className="text-[11px] font-medium text-niki-muted">{costLabel}</p>
          <p className="mt-0.5 font-figures text-lg font-bold text-niki-ink sm:text-xl">
            {formatMoney(price)}
          </p>
        </div>
      </div>

      {footnote ? (
        <p className="border-t border-niki-edge px-4 py-2 text-[11px] font-semibold text-niki-success-text">
          {footnote}
        </p>
      ) : null}

      {/* Action bar, in the same colour as the header so the card reads as one
          coloured object rather than a white card with a stripe. */}
      <div
        className="flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold"
        style={{ background: band, color: onBand }}
      >
        {actionLabel}
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

/**
 * The network chooser above the grid.
 *
 * Selected tabs fill with the network's gradient; the rest stay outlined in
 * it, so the whole row reads as a set of operators rather than a set of
 * buttons. `services` adds one more tab at the end, in Nickimart's own colours
 * — the same object as the rest, because the shelf behind it is another thing
 * this store sells, not a different kind of navigation.
 *
 * It is a real tablist now. It was four `aria-pressed` buttons, which told a
 * screen reader "four toggles" rather than "tab 2 of 5", and left arrow keys
 * doing nothing — so reaching AirtelTigo BigTime meant four Tab presses
 * through the others. A tablist is one stop with arrow keys inside it, which
 * is both what the pattern promises and less work to use.
 *
 * The unselected label takes `onLight` rather than `accentTo`: see the note on
 * that field. MTN's old label was 2.83:1 on white.
 */
export function NetworkTabs({
  networks,
  value,
  onChange,
  services,
  panelId,
}: {
  networks: Network[];
  value: Network;
  onChange: (n: Network) => void;
  /** The extra tab at the end. Omitted when the store sells no services. */
  services?: { label: string; active: boolean; onSelect: () => void };
  /**
   * The id of the grid these tabs swap. One panel rather than one per tab,
   * because that is what the store actually renders — the grid is replaced in
   * place — and a tablist whose tabs point at nothing is worse than no tablist
   * at all.
   */
  panelId: string;
}) {
  // One flat list of what is in the row, so the keyboard handler does not have
  // to care which entries are operators and which is the services shelf.
  const tabs: { key: string; label: string; active: boolean; select: () => void; style: Style }[] =
    networks.map((n) => {
      const info = NETWORK_INFO[n];
      const active = n === value && !services?.active;
      return {
        key: n,
        label: info.label,
        active,
        select: () => onChange(n),
        style: active
          ? {
              background: `linear-gradient(135deg, ${info.accentFrom}, ${info.accentTo})`,
              color: info.onAccent,
            }
          : { color: info.onLight, boxShadow: `inset 0 0 0 2px ${info.accentFrom}` },
      };
    });

  if (services) {
    tabs.push({
      key: "services",
      label: services.label,
      active: services.active,
      select: services.onSelect,
      style: services.active
        ? { background: "linear-gradient(135deg, #ff6a00, #ff9a3d)", color: "#121212" }
        : { color: "#b64c00", boxShadow: "inset 0 0 0 2px #ff6a00" },
    });
  }

  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Left/right walk the row, Home/End jump to its ends, and the tab that gains
  // focus is selected — the "automatic activation" pattern, which is right
  // here because selecting a network only swaps an already-loaded grid.
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    let next = -1;
    if (delta !== 0) next = (i + delta + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    tabs[next].select();
    refs.current[next]?.focus();
  }

  return (
    // Two per row on a phone; from `sm` they share one row evenly however many
    // there are, so three networks don't leave a hole where a fourth would be.
    <div
      role="tablist"
      aria-label="Choose a network"
      className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3"
    >
      {tabs.map((t, i) => (
        <button
          key={t.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          aria-selected={t.active}
          aria-controls={panelId}
          // Only the selected tab is a tab stop; the arrow keys reach the rest.
          tabIndex={t.active ? 0 : -1}
          onClick={t.select}
          onKeyDown={(e) => onKeyDown(e, i)}
          className={cn(
            "niki-press niki-focus flex items-center justify-center gap-2 rounded-2xl px-3 py-3.5 text-sm font-bold sm:flex-1",
            t.active ? "shadow-lg" : "bg-white",
          )}
          style={t.style}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
