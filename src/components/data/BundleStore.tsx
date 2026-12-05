"use client";

import { useMemo, useRef, useState } from "react";
import { Check, CreditCard } from "lucide-react";
import { inputClass } from "@/components/ui/Field";
import { Dialog } from "@/components/ui/Dialog";
import { BusyButton } from "@/components/ui/motion";
import { BundleCard, NetworkTabs } from "@/components/data/BundleCard";
import { ServiceCard, type StoreService } from "@/components/data/ServiceCard";
import { ServiceContinuePanel } from "@/components/data/ServiceContinuePanel";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { NETWORK_INFO, bundleLabel, type Network } from "@/lib/data-bundles/networks";
import { checkRecipient } from "@/lib/data-bundles/gh-phone";
import { buyBundle } from "@/lib/data-bundles/actions";

export interface StoreBundle {
  network: Network;
  sizeGb: number;
  price: number;
  validity: string;
}

/** The grid the network tabs swap; one panel, replaced in place. */
const PANEL_ID = "bundle-store-panel";

export interface NetworkGroup {
  network: Network;
  bundles: StoreBundle[];
}

/**
 * The storefront: pick a network, pick a size, pay. No cart and no account —
 * every bundle is a one-off Paystack payment, so tapping a bundle goes straight
 * to the pay dialog.
 *
 * `storeSlug` routes the sale through an agent's storefront: the server prices
 * it from that agent's ladder and credits them the difference. Omitted on
 * Nickimart's own /data-bundles page.
 *
 * `services` adds one more tab at the end of the operators — registrations and
 * certificates, the business's second shelf. It is a tab rather than a section
 * further down the page because it is another thing this store sells, and a
 * buyer should be able to find it in the same place they find MTN. The grid
 * behind it is the same grid; only what is on the cards differs.
 */
export function BundleStore({
  groups,
  storeSlug,
  trackHref = "/data-bundles/orders",
  services = [],
  servicesLabel = "Services",
  servicesBase = "/data-bundles/services",
}: {
  groups: NetworkGroup[];
  storeSlug?: string;
  trackHref?: string;
  /** The services shelf, empty when this store sells none. */
  services?: StoreService[];
  servicesLabel?: string;
  /** Where a service card leads: Nickimart's own, or this agent's copy. */
  servicesBase?: string;
}) {
  const [network, setNetwork] = useState<Network>(groups[0]?.network ?? "MTN");
  const [onServices, setOnServices] = useState(false);
  const [selected, setSelected] = useState<StoreBundle | null>(null);

  const active = useMemo(
    () => groups.find((g) => g.network === network) ?? groups[0],
    [groups, network],
  );

  // A store with services but no priced bundles still has something to sell,
  // so the empty state only applies when there is genuinely nothing.
  if (groups.length === 0 && services.length === 0) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-10 text-center ring-1 ring-niki-edge">
        <p className="font-display text-lg font-bold text-niki-ink">No bundles on sale yet</p>
        <p className="mt-2 text-sm text-niki-ink/60">
          Prices are being set up. Please check back shortly.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Network chooser, with the services shelf at the end of the row. */}
      <NetworkTabs
        panelId={PANEL_ID}
        networks={groups.map((g) => g.network)}
        value={network}
        onChange={(n) => {
          setNetwork(n);
          setOnServices(false);
        }}
        services={
          services.length > 0
            ? {
                label: servicesLabel,
                active: onServices,
                onSelect: () => setOnServices(true),
              }
            : undefined
        }
      />

      {onServices ? (
        <>
          <p className="mt-4 text-sm text-niki-ink/60">
            Registrations and certificates, handled end to end. Pick one to apply.
          </p>
          {/* Keyed so switching tabs re-runs the stagger — the change is then
              visibly a change, rather than a swap. */}
          <div
            key="services"
            id={PANEL_ID}
            role="tabpanel"
            aria-label={servicesLabel}
            className="stagger-children mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {services.map((s) => (
              <ServiceCard key={s.slug} service={s} href={`${servicesBase}/${s.slug}`} />
            ))}
          </div>

          {/* The way back in. These forms are long and the documents come
              later, so most people are here a second time rather than a
              first — and until now the only door was a code they had to have
              kept, on a page nothing linked to. */}
          <div className="mt-4">
            <ServiceContinuePanel />
          </div>
        </>
      ) : null}

      {!onServices && active ? (
        <>
          <p className="mt-4 text-sm text-niki-ink/60">{NETWORK_INFO[active.network].blurb}</p>

          {/* One column on a phone so each card keeps its full width and the
              two numbers stay side by side; the desktop grid is unchanged.
              Keyed on the network so switching re-runs the stagger — the change
              is then visibly a change, not a swap. */}
          <div
            key={active.network}
            id={PANEL_ID}
            role="tabpanel"
            aria-label={`${NETWORK_INFO[active.network].label} bundles`}
            className="stagger-children mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {active.bundles.map((b) => (
              <BundleCard
                key={`${b.network}-${b.sizeGb}`}
                network={b.network}
                sizeGb={b.sizeGb}
                price={b.price}
                validity={b.validity}
                onSelect={() => setSelected(b)}
              />
            ))}
          </div>
        </>
      ) : null}

      {selected ? (
        <PaystackDialog
          bundle={selected}
          storeSlug={storeSlug}
          trackHref={trackHref}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}

/**
 * The two fields in this dialog, at 16px on a phone.
 *
 * iOS Safari zooms the whole page in whenever a focused input is under 16px,
 * and the shop's `inputClass` is 14px — so tapping "Phone Number" on an iPhone
 * magnifies the sheet and pushes the pay button off the right-hand edge, which
 * is what a buyer reads as the button having stopped working. Back to the
 * shop's 14px from `sm`, where no browser does this.
 *
 * The size is swapped into the string rather than appended, because `cn` is
 * plain clsx: writing `text-sm text-base` would leave which one wins to the
 * order Tailwind happens to emit them in.
 */
const payInputClass = `${inputClass.replace(" text-sm ", " text-base ")} sm:text-sm`;

/**
 * "Pay with Paystack" — the whole checkout.
 *
 * It asks for the number to top up and, optionally, an email for the receipt.
 * Nothing else: there is no separate buyer number and no name field, because
 * the number being credited is also how the buyer looks the order up later.
 */
export function PaystackDialog({
  bundle,
  storeSlug,
  trackHref = "/data-bundles/orders",
  onClose,
}: {
  bundle: StoreBundle;
  storeSlug?: string;
  trackHref?: string;
  onClose: () => void;
}) {
  const info = NETWORK_INFO[bundle.network];
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  // Set the first time Continue is pressed, so that from then on the field
  // says what is wrong at any length instead of waiting for ten digits.
  const [attempted, setAttempted] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);

  /**
   * Take whatever is really in the number box.
   *
   * Safari's AutoFill can fill a field without React hearing a change, and a
   * controlled input is then written back to its old value on the next render.
   * An iPhone buyer autofills their details, types in the email box, and the
   * number they just filled silently empties itself — leaving a blank field
   * and a pay button that will not light up. So the DOM is the authority here:
   * pull the real value whenever anything else in the form moves, and again
   * before the payment is started.
   */
  function syncPhone() {
    const typed = phoneRef.current?.value;
    if (typed != null && typed !== phone) setPhone(typed);
    return typed ?? phone;
  }

  // The same check the server runs. Before the first attempt, only complain
  // once there's enough typed to judge — flagging "too short" on the first
  // keystroke is just nagging.
  const check = checkRecipient(phone, bundle.network, info.label);
  const worthJudging = attempted || phone.replace(/\D/g, "").length >= 10;
  const phoneProblem = !check.ok && worthJudging ? check.message : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;

    // The button is never disabled, so this is the gate. A buyer who presses
    // Continue with nothing — or with nine digits, or a +233 number — gets the
    // reason under the field and the cursor put back in it. The button going
    // quietly grey with no message was the whole of the old bug: nothing on
    // screen said what it was waiting for.
    const typed = syncPhone();
    const recipient = checkRecipient(typed, bundle.network, info.label);
    if (!recipient.ok) {
      setAttempted(true);
      setError(null);
      phoneRef.current?.focus();
      return;
    }

    setError(null);
    setPending(true);
    const result = await buyBundle({
      network: bundle.network,
      sizeGb: bundle.sizeGb,
      recipientPhone: typed,
      buyerEmail: email,
      storeSlug,
    });
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }
    if (result.authorizationUrl) {
      // Hand over to Paystack's hosted MoMo/card checkout. Stay "pending" —
      // the spinner should survive right up to the redirect.
      window.location.href = result.authorizationUrl;
      return;
    }
    setDone(result.reference);
    setPending(false);
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title="Pay with Paystack"
      // A payment that has been started cannot be abandoned by pressing
      // Escape or tapping beside the sheet.
      locked={pending}
    >
      {done ? (
        // The reference is the only way back to this order, so it is
        // announced rather than just rendered.
        <div
          role="status"
          aria-live="polite"
          className="animate-scale-in rounded-2xl bg-niki-success/10 p-5 text-center ring-1 ring-niki-success/30"
        >
          <Check className="mx-auto h-8 w-8 text-niki-success" aria-hidden />
          <p className="mt-2 font-display font-bold text-niki-ink">Order placed</p>
          <p className="mt-1 text-sm text-niki-ink/70">
            Reference <span className="font-mono font-semibold">{done}</span>. We&apos;ll text{" "}
            {check.ok ? check.local : phone} once the data lands.
          </p>
          <a
            href={`${trackHref}?q=${encodeURIComponent(done)}`}
            className="niki-press mt-4 inline-flex rounded-full bg-niki-black px-5 py-2.5 text-sm font-semibold text-white"
          >
            Track this order
          </a>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          {/*
            This dialog keeps the colours it had before the contrast pass, by
            decision: it is the checkout, it is the screen everyone recognises,
            and it was signed off as it stands.

            So the muted greys here are opacities of the ink rather than the
            `niki-muted` token the rest of the shop moved to, and they do not
            reach 4.5:1 — ink/55 is 4.12:1, ink/50 is 3.50:1 and the Paystack
            footnote at ink/40 is 2.61:1. Full-strength orange on the amount is
            2.87:1, as is white on the orange button.

            Nothing here is an oversight to tidy up later. If the decision is
            revisited, the replacements are niki-muted for the labels and
            hints, niki-orange-text for the amount, and ink on the button.
          */}
          {/* What you're buying, and what it costs. */}
          <dl className="rounded-2xl bg-niki-surface p-4 text-sm">
            <div className="flex items-center justify-between py-1">
              <dt className="text-niki-ink/55">Network</dt>
              <dd className="font-semibold text-niki-ink">{info.label}</dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-niki-ink/55">Data Size</dt>
              <dd className="font-semibold text-niki-ink">{bundleLabel(bundle.sizeGb)}</dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-niki-ink/55">Amount to pay</dt>
              <dd className="font-figures text-lg font-bold text-niki-orange">
                {formatMoney(bundle.price)}
              </dd>
            </div>
          </dl>

          {error ? (
            <p
              role="alert"
              className="animate-fade-up rounded-xl bg-niki-danger/10 px-4 py-3 text-sm font-medium text-niki-danger"
            >
              {error}
            </p>
          ) : null}

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-niki-ink">
              Phone Number <span className="text-niki-danger">*</span>
            </span>
            <input
              ref={phoneRef}
              inputMode="tel"
              autoComplete="tel"
              autoFocus
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={syncPhone}
              placeholder="0241234567"
              maxLength={15}
              aria-invalid={phoneProblem ? true : undefined}
              className={cn(
                payInputClass,
                phoneProblem &&
                  "border-niki-danger focus:border-niki-danger focus:ring-niki-danger/20",
              )}
            />
            {phoneProblem ? (
              <span
                role="alert"
                className="animate-fade-in mt-1 block text-xs font-medium text-niki-danger"
              >
                {phoneProblem}
              </span>
            ) : (
              <span className="mt-1 block text-xs text-niki-ink/50">
                10 digits starting with 0. The data is credited to this number.
              </span>
            )}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-niki-ink">
              Email <span className="font-normal text-niki-ink/50">(optional)</span>
            </span>
            <input
              type="email"
              autoComplete="email"
              // A receipt address is not a word, and the browser's spellchecker
              // underlining it looks like a validation error.
              spellCheck={false}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                // AutoFill fills the number and the address together; this is
                // the moment the number would otherwise be wiped.
                syncPhone();
              }}
              onBlur={syncPhone}
              placeholder="customer@example.com"
              className={payInputClass}
            />
          </label>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="niki-press niki-focus flex-1 rounded-xl bg-niki-surface px-4 py-3 text-sm font-bold text-niki-ink/70 hover:bg-niki-black/5 disabled:opacity-60"
            >
              Cancel
            </button>
            {/* Deliberately never disabled. A greyed-out pay button that gives
                no reason is indistinguishable from a broken one, and on a
                phone — where AutoFill can empty the number box behind the
                buyer's back — that is exactly how it was read. It always
                presses; `submit` says what is missing. */}
            <BusyButton
              type="submit"
              busy={pending}
              pendingLabel="Opening Paystack…"
              icon={<CreditCard className="h-4 w-4" />}
              className="flex-[1.6] whitespace-nowrap rounded-xl bg-niki-orange px-4 py-3 text-sm font-bold text-white hover:bg-niki-orange-light"
            >
              Continue to Paystack
            </BusyButton>
          </div>

          <p className="text-center text-[11px] text-niki-ink/40">
            Secured by Paystack · MTN MoMo, Telecel Cash, AT Money &amp; cards
          </p>
        </form>
      )}
    </Dialog>
  );
}
