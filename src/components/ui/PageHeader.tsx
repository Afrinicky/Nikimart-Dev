import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  href?: string;
}

export function PageHeader({
  title,
  subtitle,
  crumbs = [],
  tone = "light",
  /**
   * Where the first crumb goes. The mall is the default, but the bundle
   * storefront is its own shop: somebody who came to buy data and taps "Home"
   * wants the bundles they were looking at, not a hardware catalogue.
   */
  homeHref = "/",
  children,
}: {
  title: string;
  subtitle?: string;
  crumbs?: Crumb[];
  tone?: "light" | "dark";
  homeHref?: string;
  children?: ReactNode;
}) {
  const dark = tone === "dark";
  return (
    <div className={cn(
        dark
          ? "niki-gradient-hero text-white"
          : // A white band on a near-white page has no top or bottom, so the
            // page opened with the title floating. An orange hairline along
            // the top ties it to the brand and gives it a definite edge.
            "border-t-2 border-niki-orange bg-white shadow-[inset_0_-1px_0_var(--color-niki-edge)]",
      )}>
      <Container className="py-8 sm:py-10">
        <nav
          className={cn(
            "flex flex-wrap items-center gap-1 text-xs",
            dark ? "text-white/70" : "text-niki-muted",
          )}
        >
          <Link href={homeHref} className="hover:text-niki-orange">
            Home
          </Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {c.href ? (
                <Link href={c.href} className="hover:text-niki-orange">
                  {c.label}
                </Link>
              ) : (
                <span className={dark ? "text-white/90" : "text-niki-ink/80"}>{c.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              className={cn(
                "font-display text-2xl font-extrabold tracking-tight sm:text-3xl",
                dark ? "text-white" : "text-niki-ink",
              )}
            >
              {title}
            </h1>
            {subtitle ? (
              <p className={cn("mt-2 max-w-2xl text-sm", dark ? "text-white/70" : "text-niki-ink/65")}>
                {subtitle}
              </p>
            ) : null}
          </div>
          {children ? <div className="shrink-0">{children}</div> : null}
        </div>
      </Container>
    </div>
  );
}
