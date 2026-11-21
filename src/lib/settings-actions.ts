"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { SETTING_KEYS, SETTINGS_TAG } from "@/lib/settings";
import type { CrudState } from "@/lib/admin-actions";

export type SettingsState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}

function revalidateChrome() {
  // The stored rows are cached across requests, so the tag has to be dropped
  // too — the paths below would otherwise re-render against a stale read.
  updateTag(SETTINGS_TAG);
  // The footer + help are rendered on many pages; revalidate broadly.
  revalidatePath("/", "layout");
  revalidatePath("/help");
  revalidatePath("/checkout");
  // Public pages whose copy is settings-driven.
  revalidatePath("/how-it-works");
  revalidatePath("/pickup-points");
  revalidatePath("/shipped-from-abroad");
  revalidatePath("/admin/settings");
  // The front-door switch changes what "/" answers with, and /data-bundles is
  // where it now sends people.
  revalidatePath("/data-bundles");

  // The performance switches (see lib/compute-settings.ts) are read by routes
  // that cache themselves for far longer than the settings tag: the link-
  // preview cards hold for a day, the sitemap for half an hour, robots.txt
  // until the build changes. Dropping the tag alone would leave an admin who
  // has just switched something off watching it stay on, which on a panic
  // switch is the whole point missed. These are cheap to rebuild and are only
  // rebuilt when somebody actually asks for them.
  revalidatePath("/robots.txt");
  revalidatePath("/sitemap.xml");
  revalidatePath("/opengraph-image");
  revalidatePath("/products/[slug]/opengraph-image", "page");
  revalidatePath("/shops/[slug]/opengraph-image", "page");
  revalidatePath("/products");
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export async function updateSettings(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  await requireAdmin();

  for (const [key, label] of [
    ["commissionRate", "Commission rate"],
    ["affiliateRate", "Affiliate commission"],
    ["affiliateMaxRate", "Affiliate headline rate"],
  ] as const) {
    const v = str(fd, key);
    if (v && !(Number(v) >= 0 && Number(v) <= 100)) {
      return { error: `${label} must be between 0 and 100.`, fieldErrors: { [key]: "0–100 only." } };
    }
  }

  // The performance numbers. getComputeSettings clamps these anyway — nothing
  // typed here can break a page — but silently moving a number somebody just
  // chose is worse than saying it was out of range.
  for (const [key, label, min, max] of [
    ["liveOrderRefreshSeconds", "Refresh interval", 10, 600],
    ["cataloguePageLimit", "Products per page", 12, 500],
    ["sitemapProductLimit", "Products in the sitemap", 0, 50_000],
  ] as const) {
    const v = str(fd, key);
    if (!v) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) {
      return {
        error: `${label} must be between ${min} and ${max}.`,
        fieldErrors: { [key]: `${min}–${max} only.` },
      };
    }
  }

  const policy = str(fd, "crawlerPolicy");
  if (policy && !["open", "lean", "closed"].includes(policy)) {
    return { error: "Pick one of the three crawler settings.", fieldErrors: { crawlerPolicy: "Unknown value." } };
  }

  for (const key of SETTING_KEYS) {
    // Only touch settings this form actually submitted — otherwise settings
    // managed on other pages (the whole shipping console, for one) would be
    // blanked by a save from here.
    if (!fd.has(key)) continue;
    let value = str(fd, key);
    // The front door is a switch on the form and a named target in the store:
    // "retail" and "data-bundles" say what they mean when somebody reads the
    // settings table, where a bare "1" would not.
    if (key === "homepageTarget") value = value === "1" ? "data-bundles" : "retail";
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  revalidateChrome();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// FAQs
// ---------------------------------------------------------------------------

function faqData(fd: FormData) {
  return {
    question: str(fd, "question"),
    answer: str(fd, "answer"),
    order: Number(str(fd, "order")) || 0,
  };
}

export async function createFaq(_prev: CrudState, fd: FormData): Promise<CrudState> {
  await requireAdmin();
  const data = faqData(fd);
  if (data.question.length < 3 || data.answer.length < 3) {
    return { error: "Question and answer are required." };
  }
  const last = await prisma.faq.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
  await prisma.faq.create({ data: { ...data, order: data.order || (last?.order ?? -1) + 1 } });
  revalidatePath("/help");
  revalidatePath("/admin/settings/faqs");
  redirect("/admin/settings/faqs");
}

export async function updateFaq(id: string, _prev: CrudState, fd: FormData): Promise<CrudState> {
  await requireAdmin();
  const data = faqData(fd);
  if (data.question.length < 3 || data.answer.length < 3) {
    return { error: "Question and answer are required." };
  }
  await prisma.faq.update({ where: { id }, data });
  revalidatePath("/help");
  revalidatePath("/admin/settings/faqs");
  redirect("/admin/settings/faqs");
}

export async function deleteFaq(fd: FormData): Promise<void> {
  await requireAdmin();
  const id = str(fd, "id");
  if (id) {
    await prisma.faq.delete({ where: { id } });
    revalidatePath("/help");
    revalidatePath("/admin/settings/faqs");
  }
}
