"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The "I've read the terms" gate on every registration form.
 *
 * Three things make this an acknowledgement rather than a formality: the box
 * starts empty, the documents are one tap away and open in their own tab so
 * reading one doesn't throw away a half-filled form, and the server checks the
 * value again — a checkbox is a claim from the browser, and consent is exactly
 * the kind of claim that must not be taken on trust.
 *
 * ---
 *
 * Applicants kept reporting they could not find it, and the old layout
 * explains why. The box was a 20px white square with a hairline ring, sitting
 * on a grey panel, beside a sentence in grey at 75% — while directly below it
 * sat three bold underlined orange links. The brightest thing in the block was
 * not the control. Eyes went to the links, skipped the box, and people
 * submitted a finished form only to be told by the server that they had missed
 * a step they never saw.
 *
 * So the hierarchy is inverted. The sentence is the heaviest text in the
 * block, the box is bigger with a definite edge and a little lift so it reads
 * as pressable before it is pointed at, the step is labelled as required
 * rather than leaving that to be inferred, and the documents are quieter than
 * the thing they belong to.
 *
 * `useTermsGate` below is the other half: it stops the submit before the
 * network rather than after it, and brings the person back here.
 */

/** What we say when somebody tries to continue without ticking it. */
export const TERMS_NUDGE =
  "Almost there — just tick the box to confirm you've read the terms, and we'll create your account.";

export interface PolicyLink {
  label: string;
  slug: string;
}

/** Who is registering decides which documents they are agreeing to. */
export const POLICY_SETS = {
  customer: [
    { label: "Terms & Conditions", slug: "terms" },
    { label: "Privacy Policy", slug: "privacy" },
  ],
  seller: [
    { label: "Terms & Conditions", slug: "terms" },
    { label: "Seller Policy", slug: "seller-policy" },
    { label: "Privacy Policy", slug: "privacy" },
  ],
  agent: [
    { label: "Terms & Conditions", slug: "terms" },
    { label: "Data Agent Policy", slug: "agent-policy" },
    { label: "Privacy Policy", slug: "privacy" },
  ],
} satisfies Record<string, PolicyLink[]>;

export type PolicyAudience = keyof typeof POLICY_SETS;

/**
 * The gate, for a form that submits through a server action.
 *
 * Wire it in three places: spread `termsProps` onto `<AcceptTerms>`, put
 * `guardSubmit` on the form's `onSubmit`, and pass the action state's own
 * terms error in. The guard runs before React hands the form to the action, so
 * an unticked box costs nothing — no request, no wait, and the half-minute of
 * typing is still on screen.
 *
 * The server check stays exactly where it was. This is a courtesy, not the
 * enforcement.
 */
export function useTermsGate(serverError?: string) {
  const [accepted, setAccepted] = useState(false);
  const [nudged, setNudged] = useState(false);

  // Once they tick it the nudge is gone, even before they submit again.
  const error = !accepted ? (nudged ? TERMS_NUDGE : serverError) : undefined;

  function guardSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (accepted) return;
    // React only runs the action for a submit that was not prevented, so this
    // is what keeps the request from being made at all.
    e.preventDefault();
    setNudged(true);
  }

  return {
    accepted,
    guardSubmit,
    termsProps: { error, onChange: setAccepted },
  };
}

export function AcceptTerms({
  audience,
  error,
  onChange,
}: {
  audience: PolicyAudience;
  /** From `useTermsGate`: the client nudge, or the server's own message. */
  error?: string;
  onChange?: (accepted: boolean) => void;
}) {
  const [accepted, setAccepted] = useState(false);
  const boxRef = useRef<HTMLInputElement>(null);
  const announced = useRef(false);
  const policies = POLICY_SETS[audience];

  function set(next: boolean) {
    setAccepted(next);
    onChange?.(next);
  }

  // Being told what is wrong is no use if the thing it is about is off screen —
  // which, at the bottom of a long application on a phone, it usually is. So
  // the first time a message appears the block is brought into view and the
  // box takes focus: the next keystroke, space, ticks it.
  useEffect(() => {
    if (!error) {
      announced.current = false;
      return;
    }
    if (announced.current) return;
    announced.current = true;
    const el = boxRef.current;
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.focus({ preventScroll: true });
  }, [error]);

  return (
    <div
      className={cn(
        "rounded-2xl p-4 ring-1 transition-colors",
        error
          ? "bg-niki-danger/5 ring-2 ring-niki-danger/50"
          : accepted
            ? "bg-niki-success/5 ring-niki-success/40"
            : "bg-niki-surface ring-niki-edge-strong",
      )}
    >
      {/*
        The tappable label holds no links.
        With the policy names inline, the middle of the label — where a thumb
        lands — was a link, so tapping to agree opened a policy instead. The
        checkbox and its sentence are one target; the documents sit below it,
        on their own line, where they are meant to be tapped.
      */}
      <label className="flex cursor-pointer items-start gap-3">
        {/* The real control, kept in the accessibility tree and reachable by
            keyboard; the square below is what's actually painted. */}
        <input
          ref={boxRef}
          type="checkbox"
          name="acceptTerms"
          value="yes"
          checked={accepted}
          onChange={(e) => set(e.target.checked)}
          aria-required="true"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "acceptTerms-error" : "acceptTerms-policies"}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            // Bigger, and with an edge you can see. A hairline ring around a
            // white square on a grey panel is very nearly nothing, which is
            // most of why this was being missed.
            "mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-all",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-niki-orange peer-focus-visible:ring-offset-2",
            accepted
              ? "bg-niki-success-text text-white shadow-sm ring-1 ring-niki-success"
              : // The shadow is what says "pressable" before the pointer
                // arrives; the ring is what holds the shape once it has. Same
                // reasoning as the chips — see `niki-chip` in globals.css.
                cn(
                  "bg-white shadow-sm ring-2",
                  error ? "ring-niki-danger" : "ring-niki-edge-control",
                ),
          )}
        >
          {accepted ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
        </span>

        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {/* The heaviest text in the block, because it is the thing being
              asked. It used to be the lightest. */}
          <span className="text-sm font-semibold leading-relaxed text-niki-ink">
            I have read and agree to Nickimart&apos;s terms.
          </span>
          <span className="rounded-md bg-niki-orange/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-niki-orange-text">
            Required
          </span>
        </span>
      </label>

      {/* Quieter than the sentence above them: these are the reading, not the
          asking. They were the loudest thing here and pulled the eye straight
          past the control. */}
      <p
        id="acceptTerms-policies"
        className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 pl-9 text-sm"
      >
        {policies.map((p) => (
          <a
            key={p.slug}
            href={`/legal/${p.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="-my-1 inline-flex min-h-6 items-center py-1 font-medium text-niki-orange-text underline underline-offset-2 hover:text-niki-orange"
          >
            {p.label}
          </a>
        ))}
      </p>

      {error ? (
        <p
          id="acceptTerms-error"
          role="alert"
          className="animate-fade-up mt-3 pl-9 text-sm font-medium text-niki-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
