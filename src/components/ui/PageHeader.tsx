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
          <Link href={homeHref} className="-my-1 inline-flex min-h-6 items-center py-1 hover:text-niki-orange">
            Home
          </Link>
          {crumbs.map((c) => (
            <span key={c.label} className="flex items-center gap-1">
              <ChevronRight className="h-3 w-3" />
              {c.href ? (
                <Link
                  href={c.href}
                  className="-my-1 inline-flex min-h-6 items-center py-1 hover:text-niki-orange"
                >
                  {c.label}
                </Link>
              ) : (
                <span className={dark ? "text-white/90" : "text-niki-ink/80"}>{c.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          {/* `min-w-0` on both halves. A flex item defaults to `min-width:
              auto`, which means it refuses to be narrower than its content —
              so a long title or a wide row of buttons widens the page instead
              of wrapping inside it. */}
          <div className="min-w-0">
            <h1
              className={cn(
                "font-display text-2xl font-extrabold tracking-tight text-balance sm:text-3xl",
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
          {/*
            This was `shrink-0`, which is what put the storefront 241px wider
            than a 320px phone.

            The actions are a `flex-wrap` row, so they can fold onto two lines
            perfectly well — but `shrink-0` pinned the wrapper to the row's
            max-content width (545px with three buttons in it), and a row that
            is never squeezed never wraps. The page grew sideways instead, and
            on a phone the header, the shop and the footer all scrolled away
            to the left.

            Letting it shrink is the whole fix: the buttons wrap, and on a wide
            screen there is room for one line anyway, so nothing changes there.
          */}
          {children ? <div className="min-w-0 max-w-full">{children}</div> : null}
        </div>
      </Container>
    </div>
  );
}
