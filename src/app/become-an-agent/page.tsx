import type { Metadata } from "next";
import { AgentRegistration } from "./AgentRegistration";
import { resolveAgentInvite } from "@/lib/data-bundles/invites";
import { agentIsSelling, getAgentBySlug } from "@/lib/data-bundles/agents";
import { joinChannel } from "@/lib/start-selling";

export const metadata: Metadata = {
  title: "Become a Data Agent — Nickimart",
  description:
    "Open your own data bundle storefront under Nickimart. Set your own prices, sell to your customers, and earn on every bundle.",
};

export const dynamic = "force-dynamic";

export default async function BecomeAnAgentPage({
  searchParams,
}: {
  searchParams?: Promise<{ ref?: string; invite?: string; via?: string; store?: string }>;
}) {
  const params = await searchParams;

  // "Start Selling" on an agent's own storefront carries that store's slug,
  // not their code. The slug is resolved to the agent here and the code is
  // read off the record, so the recruiter is whoever actually owns the
  // storefront that sent them — a hand-typed `ref` cannot pose as one, and the
  // applicant cannot swap their recruiter for somebody else on the way in.
  //
  // `ref` is still honoured on its own: that is a shared link, and the field
  // it fills stays editable because the person pasting it may have mistyped.
  const fromStore = params?.store ? await getAgentBySlug(params.store.trim().toLowerCase()) : null;
  // Only a store that is actually trading can recruit. A closed or suspended
  // one falls back to an ordinary registration rather than crediting an agent
  // who cannot currently sell.
  const recruiter = fromStore && agentIsSelling(fromStore) ? fromStore : null;

  return (
    <AgentRegistration
      referralCode={
        recruiter?.code ?? (params?.ref ?? "").trim().toUpperCase().slice(0, 20)
      }
      // Locked only for a storefront referral, where the code is the whole
      // point of the link rather than a suggestion.
      referralLockedTo={recruiter ? recruiter.storeName : null}
      inviteLookup={params?.invite ? await resolveAgentInvite(params.invite) : null}
      channel={joinChannel(params?.via)}
    />
  );
}
