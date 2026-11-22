"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ICON_MAP } from "@/lib/icon-map";
import { isExternalStoreLink } from "@/lib/data-bundles/store-link";
import { useAccount } from "./useAccount";
import {
  BadgeCheck,
  ClipboardList,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  LayoutDashboard,
  LogIn,
  MapPin,
  Plane,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Store,
  Tag,
  Utensils,
  Wrench,
  X,
} from "lucide-react";

type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
export type SidebarCategory = { slug: string; name: string; icon: string };

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "Shop",
    items: [
      { href: "/products", label: "All Products", icon: LayoutGrid },
      { href: "/categories/nikimart-official-store", label: "Official Store", icon: BadgeCheck },
      { href: "/shipped-from-abroad", label: "Shipped from Abroad", icon: Plane },
      { href: "/services", label: "Services", icon: Wrench },
      { href: "/products?category=food-drinks", label: "Food & Drinks", icon: Utensils },
      { href: "/campus", label: "Shop by Campus", icon: GraduationCap },
      { href: "/shops", label: "Shops & Vendors", icon: Store },
    ],
  },
  {
    title: "Earn",
    items: [
      { href: "/become-an-agent", label: "Become a Data Agent", icon: Smartphone },
      { href: "/start-selling", label: "Sell on Nickimart", icon: Store },
    ],
  },
  {
    title: "Support",
    items: [
      { href: "/help", label: "Help Centre", icon: HelpCircle },
      { href: "/pickup-points", label: "Pickup Points", icon: MapPin },
      { href: "/buyer-protection", label: "Buyer Protection", icon: ShieldCheck },
    ],
  },
];

export function SidebarNav({
  categories = [],
  logoSrc,
  dataBundlesUrl,
}: {
  categories?: SidebarCategory[];
  logoSrc?: string;
  dataBundlesUrl?: string;
}) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on route change.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  // Lock scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open categories menu"
        className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 text-niki-ink transition-colors hover:bg-niki-ink/5"
      >
        <Menu className="h-6 w-6" />
        <span className="hidden text-sm font-semibold lg:inline">Categories</span>
      </button>

      {/* Backdrop */}
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-[60] bg-black/50 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden
      />

      {/* Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-[70] flex w-80 max-w-[85%] flex-col bg-white shadow-2xl transition-transform ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between bg-niki-black px-5 py-4">
          <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <BrandLogo className="h-8 w-auto text-niki-orange" src={logoSrc} />
            <span className="font-display text-lg font-bold text-white">
              Nick<span className="text-niki-orange">imart</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {/* Who is signed in is resolved in the browser — see useAccount. It
              is why every page on the site can be cached. */}
          <Link
            href={account.href}
            className="mb-3 flex items-center gap-3 rounded-xl bg-niki-surface px-4 py-3 text-sm font-semibold text-niki-ink"
          >
            {account.isAuthed ? <LayoutDashboard className="h-5 w-5 text-niki-orange" /> : <LogIn className="h-5 w-5 text-niki-orange" />}
            {account.isAuthed ? account.label : "Sign in / Register"}
          </Link>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <Link href="/orders" className="flex items-center gap-2 rounded-xl bg-niki-surface px-3 py-3 text-sm font-medium text-niki-ink/80">
              <ClipboardList className="h-4 w-4 text-niki-orange" /> Orders
            </Link>
            <Link href="/cart" className="flex items-center gap-2 rounded-xl bg-niki-surface px-3 py-3 text-sm font-medium text-niki-ink/80">
              <ShoppingCart className="h-4 w-4 text-niki-orange" /> Cart
            </Link>
          </div>

          <Link
            href="/start-selling"
            className="mb-3 flex items-center gap-3 rounded-xl bg-niki-orange px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-niki-orange-light"
          >
            <Store className="h-5 w-5" />
            Start Selling
          </Link>

          {dataBundlesUrl ? (
            // The bundle store now lives on Nickimart itself, so an in-app path
            // navigates in place; an external URL still opens in a new tab.
            isExternalStoreLink(dataBundlesUrl) ? (
              <a
                href={dataBundlesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-3 flex items-center gap-3 rounded-xl bg-niki-black px-4 py-3 text-sm font-semibold text-white"
              >
                <Smartphone className="h-5 w-5 text-niki-gold" />
                Buy Data Bundles
              </a>
            ) : (
              <Link
                href={dataBundlesUrl}
                className="mb-3 flex items-center gap-3 rounded-xl bg-niki-black px-4 py-3 text-sm font-semibold text-white"
              >
                <Smartphone className="h-5 w-5 text-niki-gold" />
                Buy Data Bundles
              </Link>
            )
          ) : null}

          {categories.length > 0 ? (
            <div className="mb-4">
              <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-niki-ink/40">
                Shop by Category
              </p>
              <ul>
                {categories.map((c) => {
                  const Icon = ICON_MAP[c.icon] ?? Tag;
                  return (
                    <li key={c.slug}>
                      <Link
                        href={`/categories/${c.slug}`}
                        className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-niki-ink/80 transition-colors hover:bg-niki-black/5"
                      >
                        <Icon className="h-5 w-5 text-niki-ink/40" />
                        {c.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {SECTIONS.map((section) => (
            <div key={section.title} className="mb-4">
              <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-niki-ink/40">
                {section.title}
              </p>
              <ul>
                {section.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-niki-ink/80 transition-colors hover:bg-niki-black/5"
                    >
                      <item.icon className="h-5 w-5 text-niki-ink/40" />
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
