// Ghana mobile networks we resell data on, and the shape of their numbers.
// Pure module (no server-only imports) so the storefront form, the server
// actions, and the admin console all validate against exactly the same rules.

export const NETWORKS = ["MTN", "TELECEL", "AIRTELTIGO_ISHARE", "AIRTELTIGO_BIGTIME"] as const;

export type Network = (typeof NETWORKS)[number];

export interface NetworkInfo {
  value: Network;
  /** Full name as shown on the storefront tab. */
  label: string;
  /** Compact name for tight spaces (chips, tables, SMS). */
  short: string;
  /** One-line description of what the buyer is getting. */
  blurb: string;
  /** Brand colours for the tab/card gradient. */
  accentFrom: string;
  accentTo: string;
  /** Text colour that stays readable on the accent gradient. */
  onAccent: string;
  /**
   * The network's colour at a strength that can be read as text on white.
   *
   * `accentTo` was doing this job on the unselected tab, and for MTN that is
   * #c79000 — 2.83:1, the least readable label in the row, on the biggest
   * network in Ghana and the tab the store opens on. The other three already
   * passed; this is the measured value for each so none of them can drift.
   */
  onLight: string;
  /** Local prefixes (leading 0) that belong to this network. */
  prefixes: string[];
}

export const NETWORK_INFO: Record<Network, NetworkInfo> = {
  MTN: {
    value: "MTN",
    label: "MTN",
    short: "MTN",
    blurb: "MTN non-expiry data, credited straight to the number you enter.",
    accentFrom: "#ffcc00",
    accentTo: "#c79000",
    onAccent: "#111827",
    // 4.54:1 on white. #c79000 was 2.83:1.
    onLight: "#996f00",
    prefixes: ["024", "025", "053", "054", "055", "059"],
  },
  TELECEL: {
    value: "TELECEL",
    label: "Telecel",
    short: "Telecel",
    blurb: "Telecel (formerly Vodafone) data bundles with no expiry.",
    accentFrom: "#e2231a",
    accentTo: "#8c0f0a",
    onAccent: "#ffffff",
    // 9.60:1 on white.
    onLight: "#8c0f0a",
    prefixes: ["020", "050"],
  },
  AIRTELTIGO_ISHARE: {
    value: "AIRTELTIGO_ISHARE",
    label: "AirtelTigo iShare",
    short: "AT iShare",
    blurb: "AirtelTigo iShare bundles — shareable, non-expiry data.",
    accentFrom: "#0a5eb0",
    accentTo: "#062f59",
    onAccent: "#ffffff",
    // 13.47:1 on white.
    onLight: "#062f59",
    prefixes: ["026", "027", "056", "057"],
  },
  AIRTELTIGO_BIGTIME: {
    value: "AIRTELTIGO_BIGTIME",
    label: "AirtelTigo BigTime",
    short: "AT BigTime",
    blurb: "AirtelTigo BigTime — large-volume data at the lowest rate per GB.",
    // Darkened from #1f8a70, where white on the band was 4.26:1 — under the
    // 4.5:1 the band's own label needs. 4.54:1 now.
    accentFrom: "#1e856c",
    accentTo: "#0b3d31",
    onAccent: "#ffffff",
    // 12.17:1 on white.
    onLight: "#0b3d31",
    prefixes: ["026", "027", "056", "057"],
  },
};

export const NETWORK_LIST: NetworkInfo[] = NETWORKS.map((n) => NETWORK_INFO[n]);

export function isNetwork(value: unknown): value is Network {
  return typeof value === "string" && (NETWORKS as readonly string[]).includes(value);
}

export function networkLabel(value: string): string {
  return isNetwork(value) ? NETWORK_INFO[value].label : value;
}

/**
 * Normalise a Ghana number to the 10-digit local form (0XXXXXXXXX) the provider
 * expects — it explicitly rejects a +233/233 prefix. Returns null if the input
 * can't be a Ghana mobile number.
 */
export function toLocalGhPhone(input: string | null | undefined): string | null {
  const digits = (input ?? "").replace(/\D/g, "");
  let local: string;
  if (digits.length === 12 && digits.startsWith("233")) local = `0${digits.slice(3)}`;
  else if (digits.length === 10 && digits.startsWith("0")) local = digits;
  else if (digits.length === 9) local = `0${digits}`;
  else return null;
  return /^0\d{9}$/.test(local) ? local : null;
}

/** The network a local number belongs to, or null when the prefix is unknown. */
export function networkForPhone(localPhone: string): Network | null {
  const prefix = localPhone.slice(0, 3);
  if (NETWORK_INFO.MTN.prefixes.includes(prefix)) return "MTN";
  if (NETWORK_INFO.TELECEL.prefixes.includes(prefix)) return "TELECEL";
  if (NETWORK_INFO.AIRTELTIGO_ISHARE.prefixes.includes(prefix)) return "AIRTELTIGO_ISHARE";
  return null;
}

/**
 * True when `localPhone` can receive data on `network`. iShare and BigTime run
 * on the same prefixes, so both accept any AirtelTigo number.
 */
export function phoneMatchesNetwork(localPhone: string, network: Network): boolean {
  return NETWORK_INFO[network].prefixes.includes(localPhone.slice(0, 3));
}

/** "5GB", "1.5GB" — the size as buyers read it. */
export function bundleLabel(sizeGb: number): string {
  return `${Number.isInteger(sizeGb) ? sizeGb : sizeGb.toFixed(1)}GB`;
}

// Order statuses a bundle purchase moves through, and how they read in the UI.
export const DATA_ORDER_STATUSES = [
  "pending",
  "paid",
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
  "refunded",
] as const;

export type DataOrderStatus = (typeof DATA_ORDER_STATUSES)[number];

/**
 * One vocabulary, everywhere.
 *
 * CANCELLED and REFUNDED are both "this order is over", and the difference
 * between them is the only thing anybody asks afterwards: was money sent
 * back? An order cancelled before it was ever paid for has nothing to refund,
 * and calling that a refund — which it did — makes the refunds screen and the
 * money-out total answer a question nobody asked.
 *
 * "Queued" is the one the provider owns: the order has been accepted upstream
 * and is waiting its turn to be sent. It is the only state an order can still
 * be pulled out of, which is why it is the only one that can be cancelled and
 * refunded.
 *
 * "Paid" and "processing" both read as PROCESSING: the difference between
 * money having landed and the bundle being dispatched is ours to manage, not
 * something a customer can act on, and the admin sees payment state on its own
 * pill anyway. What is left is the four words that actually mean something to
 * whoever is waiting for their data — plus AWAITING PAYMENT, which is the one
 * state they can do something about.
 */
export const DATA_STATUS_LABELS: Record<DataOrderStatus, string> = {
  pending: "AWAITING PAYMENT",
  paid: "PROCESSING",
  queued: "QUEUED",
  processing: "PROCESSING",
  completed: "DELIVERED",
  failed: "FAILED",
  cancelled: "CANCELLED",
  refunded: "REFUNDED",
};

export const DATA_STATUS_TONES: Record<DataOrderStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  // Same words, so the same colour — two pills reading PROCESSING in different
  // colours would look like a difference the customer is meant to understand.
  paid: "bg-niki-trust/10 text-niki-trust ring-1 ring-niki-trust/30",
  queued: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  processing: "bg-niki-trust/10 text-niki-trust ring-1 ring-niki-trust/30",
  completed: "bg-niki-success/10 text-niki-success ring-1 ring-niki-success/30",
  failed: "bg-niki-danger/10 text-niki-danger ring-1 ring-niki-danger/30",
  // Closed, and nothing moved. The same quiet grey as a refund, because both
  // are an order that is over — the difference is whether money came back,
  // and the word says which.
  cancelled: "bg-niki-ink/10 text-niki-ink/70 ring-1 ring-niki-ink/20",
  refunded: "bg-niki-ink/10 text-niki-ink/70 ring-1 ring-niki-ink/20",
};

export function isDataOrderStatus(value: unknown): value is DataOrderStatus {
  return typeof value === "string" && (DATA_ORDER_STATUSES as readonly string[]).includes(value);
}

/**
 * Map a provider status string onto ours.
 *
 * QUEUED and PENDING are two different things upstream and were being read as
 * one here, which was wrong twice over. The provider offers to cancel a QUEUED
 * order and not a PENDING one, because QUEUED is "accepted, not started" and
 * PENDING is "started, not finished" — so an order the provider had already
 * picked up showed here as queued, with a Cancel & Refund button on it that
 * the provider would not have honoured.
 *
 * So QUEUED alone is queued, and everything the provider is actively working
 * on — PENDING included — is processing. Unknown values stay processing too:
 * a status nobody has taught this function about is safer read as "in flight"
 * than as "still cancellable".
 */
export function mapProviderStatus(providerStatus: string | null | undefined): DataOrderStatus {
  switch ((providerStatus ?? "").trim().toUpperCase()) {
    case "COMPLETED":
    case "SUCCESS":
    case "SUCCESSFUL":
    case "DELIVERED":
      return "completed";
    case "FAILED":
    case "CANCELLED":
    case "CANCELED":
    case "REJECTED":
      return "failed";
    case "REFUNDED":
      return "refunded";
    // Accepted upstream and not started. The one point at which an order can
    // still be pulled back — here and at the provider alike.
    case "QUEUED":
    case "IN_QUEUE":
    case "WAITING":
      return "queued";
    // Underway. Nothing to pull back any more.
    case "PENDING":
    case "PROCESSING":
    case "IN_PROGRESS":
    case "ACCEPTED":
    case "SENT":
    case "SUBMITTED":
      return "processing";
    default:
      return "processing";
  }
}
