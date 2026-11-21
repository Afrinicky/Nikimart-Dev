import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AgentPageHeading,
  Card,
  EmptyRow,
  NetworkCell,
  SourcePill,
  StatusPill,
  TableScroll,
  formatWhen,
} from "@/components/agent/AgentUi";
import { OrderActions, type OrderView } from "@/components/data/OrderActions";
import { OrderFilters } from "@/components/data/OrderFilters";
import { OrderPager } from "@/components/data/OrderPager";
import { LiveOrders } from "@/components/data/LiveOrders";
import { computeSettingsOrDefaults } from "@/lib/compute-settings";
import { requireDataUser } from "@/lib/data-bundles/session";
import { formatMoney } from "@/lib/format";
import { bundleLabel } from "@/lib/data-bundles/networks";
import {
  ORDER_NETWORK_OPTIONS,
  ORDER_STATUS_OPTIONS,
  orderStatusFilter,
  perPageFrom,
} from "@/lib/data-bundles/order-filters";
import { getAgentForUser, getAgentOrders } from "@/lib/data-bundles/agents";
import { syncOpenOrders } from "@/lib/data-bundles/order-sync";
import { recoverStalePayments } from "@/lib/data-bundles/payment-recovery";
import { getDataStoreConfig } from "@/lib/data-bundles/settings";

export const metadata: Metadata = { title: "Orders — Agent — Nickimart" };
export const dynamic = "force-dynamic";

const th = "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-niki-muted";
const td = "px-4 py-3.5 align-middle";

export default async function AgentOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    status?: string;
    network?: string;
    q?: string;
    per?: string;
  }>;
}) {
  const user = await requireDataUser();
  const agent = await getAgentForUser(user.id);
  if (!agent) redirect("/become-an-agent");

  const params = await searchParams;
  const status = orderStatusFilter(params.status).value;
  const network = ORDER_NETWORK_OPTIONS.some((n) => n.value === params.network)
    ? params.network!
    : "all";
  const query = (params.q ?? "").trim();
  const perPage = perPageFrom(params.per);
  const page = Math.max(1, Number(params.page) || 1);

  // Before anything is read, re-ask the provider about this agent's orders that
  // are still moving. The provider's callback is not something to rely on: an
  // order can change status several times upstream and tell us about none of
  // them, which is how a bundle it had been processing for an hour still read
  // "queued" here.
  // Deliveries and payments both: an agent's customer who was debited on a
  // checkout that never came back is their problem to answer for, so their
  // own list is one of the places that has to ask the gateway again.
  await Promise.all([
    syncOpenOrders({ agentId: agent.id }),
    recoverStalePayments({ agentId: agent.id }),
  ]);

  const liveRefresh = await computeSettingsOrDefaults();
  const [{ rows, total }, store] = await Promise.all([
    getAgentOrders(agent.id, {
      take: perPage,
      skip: (page - 1) * perPage,
      status,
      network,
      query,
    }),
    getDataStoreConfig(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / perPage));

  const sourceLabel = (source: string) =>
    source === "STOREFRONT" ? "Storefront" : source === "AGENT" ? "Dashboard" : "Web";

  // The agent's own support line is who a "not received" report goes to; when
  // they haven't set one, Nickimart's own support takes it.
  const whatsapp = agent.supportWhatsapp || store.whatsapp || undefined;

  // Orders still moving on this page. Nothing polls when there are none.
  const openOnPage = rows.filter((o) => o.status === "queued" || o.status === "processing").length;

  return (
    <div className="space-y-4">
      <LiveOrders open={openOnPage} enabled={liveRefresh.liveOrderRefresh} seconds={liveRefresh.liveOrderRefreshSeconds} />

      <AgentPageHeading title="Orders" subtitle="View and manage your data bundle orders.">
      </AgentPageHeading>

      {/* Suspense because the filter bar reads the query string. */}
      <Suspense fallback={<div className="h-40" />}>
        <OrderFilters
          status={status}
          network={network}
          query={query}
          statusOptions={ORDER_STATUS_OPTIONS}
          networkOptions={ORDER_NETWORK_OPTIONS}
          shown={rows.length}
          total={total}
          page={page}
          pageCount={pageCount}
          exportHref="/agent/orders/export"
        />
      </Suspense>

      <Card className="p-0">
        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyRow>
              {status === "all" && !query && network === "all"
                ? "No orders yet. Share your store link and your first sale will land here."
                : "No orders match these filters."}
            </EmptyRow>
          </div>
        ) : (
          <div className="p-5">
            <TableScroll>
              <table className="niki-table-stack w-full sm:min-w-[920px] border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="bg-niki-surface/70">
                    <th className={`${th} rounded-l-xl`}>Order ID</th>
                    <th className={th}>Network</th>
                    <th className={th}>Size</th>
                    <th className={th}>Phone Number</th>
                    <th className={th}>Price</th>
                    <th className={th}>Status</th>
                    <th className={th}>Source</th>
                    <th className={th}>Date</th>
                    <th className={`${th} rounded-r-xl`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-niki-edge transition-colors last:border-0 hover:bg-niki-surface/50"
                    >
                      <td data-label="" className={`${td} font-mono text-xs font-semibold text-niki-ink`}>
                        {o.reference}
                      </td>
                      <td data-label="Network" className={td}>
                        <NetworkCell network={o.network} />
                      </td>
                      <td data-label="Size" className={`${td} font-semibold text-niki-ink`}>
                        {bundleLabel(o.sizeGb)}
                      </td>
                      <td data-label="Phone Number" className={`${td} font-mono text-xs text-niki-ink/70`}>
                        {o.recipientPhone}
                      </td>
                      <td data-label="Price" className={`${td} font-semibold text-niki-ink`}>
                        {formatMoney(o.price)}
                      </td>
                      <td data-label="Status" className={td}>
                        <StatusPill status={o.status} />
                      </td>
                      <td data-label="Source" className={td}>
                        <SourcePill source={o.source} />
                      </td>
                      <td data-label="Date" className={`${td} whitespace-nowrap text-xs text-niki-muted`}>
                        {formatWhen(o.createdAt)}
                      </td>
                      <td data-label="Actions" className={td}>
                        <OrderActions
                          order={
                            {
                              id: o.id,
                              reference: o.reference,
                              network: o.network,
                              sizeGb: o.sizeGb,
                              recipientPhone: o.recipientPhone,
                              price: o.price,
                              status: o.status,
                              paymentStatus: o.paymentStatus,
                              sourceLabel: sourceLabel(o.source),
                              source: o.source,
                              agentSale: true,
                              commission: o.agentCommission,
                              commissionStatus: o.commissionStatus,
                              createdAt: o.createdAt.toISOString(),
                              updatedAt: o.updatedAt?.toISOString() ?? null,
                              originalRecipientPhone: o.originalRecipientPhone,
                            } satisfies OrderView
                          }
                          whatsapp={whatsapp}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>

            <Suspense fallback={<div className="h-12" />}>
              <OrderPager page={page} pageCount={pageCount} perPage={perPage} />
            </Suspense>
          </div>
        )}
      </Card>
    </div>
  );
}
