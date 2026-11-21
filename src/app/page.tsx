import { redirect } from "next/navigation";
import { Hero } from "@/components/home/Hero";
import { SellCta } from "@/components/home/SellCta";
import { FlashSaleSection } from "@/components/home/FlashSaleSection";
import { AllProductsSection } from "@/components/home/AllProductsSection";
import { ServicesSection } from "@/components/home/ServicesSection";
import { TrustStrip } from "@/components/home/TrustStrip";
import { getHomepageTarget } from "@/lib/settings";
import {
  countProducts,
  getFlashSaleProducts,
  getHomeProducts,
  getVendorNameMap,
} from "@/lib/catalog";

// The homepage is intentionally rendered directly in code (not from the page
// builder) so the layout is guaranteed and product-first: a promo carousel, a
// short flash-sales rail, then a screen of products to browse right away, with
// the rest a click away at /products.
//
// The homepage is read far more than anything else and changes when a seller
// adds a listing, not by the second — one render should serve a minute of
// traffic rather than one visitor.
//
// This has no effect yet: the site header calls `auth()`, and reading the
// session reads cookies, which makes every route dynamic whatever is set here.
// See the note in src/components/layout/Header.tsx. Left in place because it is
// the right setting and becomes live the moment that changes.
// Thirty minutes, matching CACHE_BACKSTOP in src/lib/cache-windows.ts — which
// explains why. It cannot be imported from there: Next requires this export to
// be statically analyzable, so a literal is the only form it accepts (see
// node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md).
export const revalidate = 1800;

export default async function Home() {
  // The front door. An admin can point the bare domain at the bundle
  // storefront instead of the mall — for a business where bundles are what
  // people arrive for, the mall homepage is a detour.
  //
  // A redirect rather than rendering the storefront here, so the storefront
  // keeps one canonical URL instead of answering on two and splitting its own
  // search results. The mall homepage is not removed; it stops being what the
  // bare domain opens on.
  if ((await getHomepageTarget()) === "data-bundles") redirect("/data-bundles");

  const [products, flashSale, total, vendorNames] = await Promise.all([
    getHomeProducts(),
    getFlashSaleProducts(),
    countProducts(),
    getVendorNameMap(),
  ]);

  return (
    <>
      <Hero />
      <SellCta />
      <FlashSaleSection
        products={flashSale}
        vendorNames={vendorNames}
        viewAllHref="/products?badge=flash_sale"
      />
      <AllProductsSection products={products} vendorNames={vendorNames} total={total} />
      {/* Registrations and services. Renders nothing unless an admin has
          switched it on and there is something on the shelf. */}
      <ServicesSection />
      {/* Sits on the homepage rather than the shared layout: the root layout also
          wraps the admin and seller consoles, and a shopper-facing trust band
          has no business above an orders table. */}
      <TrustStrip />
    </>
  );
}
