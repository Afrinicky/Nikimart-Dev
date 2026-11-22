"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import type { BannerSlide } from "@/lib/banners";

/**
 * Jumia-style promotional carousel. The active slide dominates the width while
 * the next slide peeks in from the right on mobile to invite swiping. Includes
 * pagination dots, autoplay, and prev/next arrows on larger screens.
 */
export function PromoCarousel({ slides }: { slides: BannerSlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const count = slides.length;

  const goTo = (i: number, smooth = true) => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const idx = ((i % count) + count) % count;
    const child = track.children[idx] as HTMLElement | undefined;
    if (child) track.scrollTo({ left: child.offsetLeft, behavior: smooth ? "smooth" : "auto" });
  };

  // Track the active slide from the scroll position.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const children = Array.from(track.children) as HTMLElement[];
        let nearest = 0;
        let best = Infinity;
        for (let i = 0; i < children.length; i++) {
          const d = Math.abs(children[i].offsetLeft - track.scrollLeft);
          if (d < best) {
            best = d;
            nearest = i;
          }
        }
        activeRef.current = nearest;
        setActive(nearest);
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Autoplay (only with more than one slide).
  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => goTo(activeRef.current + 1), 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (count === 0) return null;

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
      >
        {slides.map((s) => {
          const isExternal = /^https?:\/\//.test(s.ctaHref);
          const slideClass =
            "group relative flex h-44 w-[88%] shrink-0 snap-start overflow-hidden rounded-2xl sm:h-52 lg:h-60 lg:w-full";
          const slideStyle = { background: `linear-gradient(135deg, ${s.accentFrom}, ${s.accentTo})` };
          const inner = (
            <>
            {/* lg:pl-16 clears the previous-slide arrow, which is positioned inside
                the slide and was overlapping the headline and cutting the first
                word off the subtitle at desktop widths. */}
            <div className="relative z-10 flex max-w-[62%] flex-col justify-center gap-2 p-5 sm:p-7 lg:max-w-[56%] lg:pl-16">
              {s.eventWindow ? (
                <span className="w-fit rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white sm:text-xs">
                  {s.eventWindow}
                </span>
              ) : null}
              <h2 className="font-display text-lg font-bold leading-tight text-white sm:text-2xl lg:text-[1.9rem]">
                {s.title}
              </h2>
              {s.subtitle ? (
                <p className="hidden text-xs text-white/80 sm:line-clamp-2 sm:block sm:text-sm">
                  {s.subtitle}
                </p>
              ) : null}
              <span className="mt-1 flex w-fit items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-niki-black transition-transform group-hover:translate-x-0.5 sm:text-sm">
                {s.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
            {s.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={s.image}
                alt=""
                className="absolute right-0 top-0 h-full w-[44%] object-cover object-center"
              />
            ) : (
              /* A slide with no artwork is otherwise a flat coloured slab with
                 text in the corner, which is the emptiest thing on the page.
                 The mark, oversized and barely there, gives the right-hand half
                 something to be until an admin uploads a real image. */
              <BrandMark className="pointer-events-none absolute right-4 top-1/2 hidden h-[72%] w-auto max-w-[38%] -translate-y-1/2 text-white/[0.09] sm:block" />
            )}
            </>
          );
          return isExternal ? (
            <a
              key={s.id}
              href={s.ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className={slideClass}
              style={slideStyle}
            >
              {inner}
            </a>
          ) : (
            <Link key={s.id} href={s.ctaHref} className={slideClass} style={slideStyle}>
              {inner}
            </Link>
          );
        })}
      </div>

      {count > 1 ? (
        <>
          {/* Dots */}
          {/* The dot is 1.5 high because that is what reads well under a
              hero. The *button* cannot be: a 6x6 target is a quarter of the
              24x24 WCAG 2.2 asks for, on the control that moves the carousel.
              So the button is 24px tall and the dot is drawn inside it, which
              costs nothing visually — the extra height is transparent. */}
          <div className="-mt-1.5 flex justify-center">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                onClick={() => goTo(i)}
                className="group flex h-6 w-6 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={`block h-1.5 rounded-full transition-all ${
                    i === active
                      ? "w-5 bg-niki-orange"
                      : "w-1.5 bg-niki-ink/20 group-hover:bg-niki-ink/40"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Desktop arrows */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => goTo(active - 1)}
            className="absolute left-2 top-[calc(50%-1rem)] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-niki-ink shadow-[0_2px_8px_rgba(19,19,19,0.3)] ring-1 ring-niki-edge-strong transition-colors hover:bg-white lg:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => goTo(active + 1)}
            className="absolute right-2 top-[calc(50%-1rem)] hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-niki-ink shadow-[0_2px_8px_rgba(19,19,19,0.3)] ring-1 ring-niki-edge-strong transition-colors hover:bg-white lg:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      ) : null}
    </div>
  );
}
