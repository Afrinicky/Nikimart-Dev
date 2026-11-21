import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Clock3, MessageCircle, ShieldCheck, Store, Zap } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { ActionLink } from "@/components/ui/motion";
import { BundleStore, type NetworkGroup } from "@/components/data/BundleStore";
import { formatPrice } from "@/lib/format";
import {
  getAgentProgramConfig,
  getDataStoreConfig,
  getServicesConfig,
} from "@/lib/data-bundles/settings";
import { agentIsSelling, getAgentBySlug, getAgentStorefrontGroups } from "@/lib/data-bundles/agents";
import { getAgentShelf } from "@/lib/data-bundles/services";
import type { StoreService } from "@/components/data/ServiceCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent) return { title: "Store not found — Nickimart" };
  return {
    title: `${agent.storeName} — Buy Data Bundles`,
    description:
      agent.storeTagline ||
      `Buy MTN, Telecel and AirtelTigo data bundles from ${agent.storeName}. Pay with Mobile Money and the data lands in seconds.`,
  };
}

/**
 * An agent's public storefront: the same pay-as-you-go flow as Nickimart's own
 * page, priced from this agent's ladder and credited to them. No cart and no
 * account — one bundle, one payment.
 */
export default async function AgentStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent) notFound();

  const store = await getDataStoreConfig();

  // A closed store, a suspended agent, an unpaid up-front registration or a
  // store outage all mean the same thing to a customer: come back later.
  const closed = !store.enabled || !agentIsSelling(agent);
  if (closed) {
    return (
      <Container className="py-16">
        <div className="animate-fade-up mx-auto max-w-md rounded-3xl bg-white p-10 text-center ring-1 ring-niki-edge">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-niki-surface text-niki-muted">
            <Store className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-niki-ink">
            {agent.storeName} is closed right now
          </h2>
          <p className="mt-2 text-sm text-niki-ink/60">
            This store isn&apos;t taking orders at the moment. Please check back shortly.
          </p>
          {agent.supportWhatsapp ? (
            <a
              href={`https://wa.me/${agent.supportWhatsapp.replace(/\D/g, "").replace(/^0/, "233")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="niki-press mt-5 inline-flex items-center gap-2 rounded-full bg-niki-ghana-text px-5 py-2.5 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              Message the store
            </a>
          ) : null}
        </div>
      </Container>
    );
  }

  const groups: NetworkGroup[] = (await getAgentStorefrontGroups(agent.id)).map((g) => ({
    network: g.network,
    bundles: g.bundles.map((b) => ({
      network: b.network,
      sizeGb: b.sizeGb,
      price: b.price,
      validity: b.validity,
    })),
  }));

  // The agent's own shelf, as a tab at the end of the operators. Three
  // switches have to agree: Nickimart's, this agent's, and the service's own
  // place on their storefront.
  const services = await getServicesConfig();
  const shelf: StoreService[] =
    services.enabled && agent.servicesEnabled
      ? (await getAgentShelf(agent.id)).map((s) => ({
          slug: s.slug,
          name: s.name,
          tagline: s.tagline,
          icon: s.icon,
          imageUrl: s.imageUrl,
          accentFrom: s.accentFrom,
          accentTo: s.accentTo,
          fromPrice: s.fromPrice,
          from: s.variants.length > 1,
          turnaround: s.variants[0]?.turnaround ?? "",
          options: s.variants.length,
        }))
      : [];

  const afaPrice = agent.afaPrice > 0 ? agent.afaPrice : store.afaPrice;
  const showAfa = store.afaEnabled && agent.afaEnabled;

  // This agent's own recruitment pitch. The header carries the button; this
  // carries the reason and the price, same as Nickimart's own store does.
  const program = await getAgentProgramConfig();

  return (
    <>
      <div className="border-b border-niki-edge bg-white">
        <Container className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 py-3 text-xs font-semibold text-niki-ink/60 sm:text-sm">
          <span className="flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-niki-orange-text" /> Delivered in seconds
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="h-4 w-4 text-niki-orange-text" /> No expiry on bundles
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-niki-orange-text" /> Paystack-secured payment
          </span>
        </Container>
      </div>

      <Container className="py-8">
        {agent.storeAbout ? (
          <p className="mb-6 rounded-2xl bg-white p-5 text-sm leading-relaxed text-niki-ink/70 ring-1 ring-niki-edge">
            {agent.storeAbout}
          </p>
        ) : null}

        <BundleStore
          groups={groups}
          storeSlug={agent.slug}
          trackHref={`/store/${agent.slug}/orders`}
          services={shelf}
          servicesBase={`/store/${agent.slug}/services`}
        />

        {showAfa ? (
          <section className="niki-gradient-card mt-8 flex flex-col justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold">AFA registration</h2>
              <p className="mt-1 max-w-sm text-sm text-white/70">
                Register a number for AFA and unlock agent bundle rates. {formatPrice(afaPrice)} —
                done online, no paperwork.
              </p>
            </div>
            <ActionLink
              href={`/store/${agent.slug}/afa`}
              className="niki-press flex shrink-0 items-center justify-center gap-2 rounded-full bg-niki-orange px-5 py-2.5 text-sm font-semibold text-niki-ink hover:bg-niki-orange-light"
            >
              <BadgeCheck className="h-4 w-4" />
              Register now
            </ActionLink>
          </section>
        ) : null}

        {/* Recruitment, after the store rather than before it — somebody who
            came to buy data should be able to buy data first. Credited to this
            agent, because it is their shop that did the convincing. */}
        {program.enabled ? (
          <section className="niki-gradient-card mt-8 flex flex-col justify-between gap-4 rounded-2xl p-6 text-white sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-niki-gold ring-1 ring-white/15">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Sell data bundles yourself</h2>
                <p className="mt-1 max-w-md text-sm text-white/70">
                  {program.pitch} Nothing to pay up front — your storefront costs{" "}
                  {formatPrice(program.setupFee)} and clears out of what you earn. Sign up through
                  this store and {agent.storeName} is credited as the agent who brought you in.
                </p>
              </div>
            </div>
            <ActionLink
              href={`/become-an-agent?store=${agent.slug}`}
              className="niki-press shrink-0 rounded-full bg-niki-orange px-5 py-2.5 text-center text-sm font-semibold text-niki-ink hover:bg-niki-orange-light"
            >
              Start Selling Data Bundles
            </ActionLink>
          </section>
        ) : null}

        <p className="mt-8 text-center text-xs text-niki-muted">
          Data is credited to the exact number entered at checkout. Bundles sent to a wrong number
          cannot be reversed, so please double-check before paying.
        </p>
      </Container>
    </>
  );
}
