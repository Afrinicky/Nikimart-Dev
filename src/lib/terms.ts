import "server-only";

/**
 * The server side of the registration terms gate.
 *
 * A ticked box is a claim the browser makes, and anything that posts a form can
 * make it without one. Consent is worth recording, so every registration action
 * checks the value again and stores when it was given rather than merely that
 * it was — "they agreed" is only useful with a date attached to it.
 */

// Worded the same as the client-side nudge in components/ui/AcceptTerms, so
// somebody who reaches this one — JavaScript off, or a form posted directly —
// is not told off in a different voice than everybody else.
export const TERMS_REQUIRED_MESSAGE =
  "Almost there — just tick the box to confirm you've read the terms, and we'll create your account.";

/** True when the acceptance checkbox came back ticked. */
export function termsAccepted(fd: FormData): boolean {
  const raw = fd.get("acceptTerms");
  if (typeof raw !== "string") return false;
  const value = raw.trim().toLowerCase();
  return value === "yes" || value === "on" || value === "true";
}
