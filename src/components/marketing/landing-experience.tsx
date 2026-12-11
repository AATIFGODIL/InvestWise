// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LandingNav } from "@/components/marketing/landing-nav";
import { LandingLoader } from "@/components/marketing/landing-loader";
import { HeroCinema } from "@/components/marketing/hero-cinema";
import { FilmSection } from "@/components/marketing/film-section";
import { DashboardShowcase } from "@/components/marketing/dashboard-showcase";
import { FeatureCinema } from "@/components/marketing/feature-cinema";
import { LearnSection } from "@/components/marketing/learn-section";
import { LandingFooter } from "@/components/marketing/landing-footer";
import { useStageCapabilities } from "@/components/marketing/use-stage-capabilities";
import type { SculpturePhase } from "@/components/marketing/market-sculpture";

// Imported here rather than in a route layout because two routes render this:
// `/` for signed-out visitors and `/landing` directly. A stylesheet imported
// from the component that needs it can't be dropped by one of them.
import "@/app/landing/landing.css";

/**
 * The InvestWise landing page.
 *
 * Two takes of the same content. On a desktop with a real GPU the page is a
 * sequence of pinned viewports you scroll *through* — the hero holds while the
 * logo collapses into the frame, then the feature section holds for 1900vh
 * while a 3D device swings between five recorded demos. On anything narrower or
 * touch-driven, the identical content is delivered as ordinary stacked
 * sections. Each section owns that decision itself, given `caps`.
 *
 * Two pieces of page-level behaviour live here:
 *
 *  - It runs dark, always. The app's `ThemeProvider` writes `light` or `dark`
 *    onto `documentElement` from the user's saved preference, which is right
 *    for the product and wrong here — the whole page is composed against the
 *    dark palette, and a visitor with light mode saved would otherwise land on
 *    a page that was never designed. `.dark` on this wrapper re-scopes the
 *    token block to the subtree without touching their setting.
 *
 *  - The footer comes after `main` in ordinary flow. Its FAQ opens and
 *    closes, so its height isn't fixed, and a pinned layer that size would
 *    clip it.
 */
export function LandingExperience() {
  const caps = useStageCapabilities();

  // The loader's three-beat handover. `phase` re-renders the layout (poses,
  // z-order, what is visible); `phaseRef` is what the sculpture's render loop
  // reads every frame, because that one must not cost a React render.
  const [phase, setPhase] = useState<SculpturePhase>("intro");
  const phaseRef = useRef<SculpturePhase>("intro");
  const advance = useCallback((next: SculpturePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const onHalt = useCallback(() => advance("halting"), [advance]);
  // The loader's backdrop keeps fading for a moment after the glyph settles.
  // Until it's gone, `main` has to stay above it, or the glyph would drop
  // under the fading backdrop and seem to be replaced by a second one.
  const [loaderGone, setLoaderGone] = useState(false);
  const onGone = useCallback(() => setLoaderGone(true), []);
  const onSettle = useCallback(() => advance("settled"), [advance]);

  return (
    <div
      className="dark relative min-h-screen bg-background text-foreground antialiased"
      style={{ colorScheme: "dark", overscrollBehaviorY: "none" }}
    >
      {/* `body` still carries the app's own background — light, for most users.
          This is the layer that hides it: fixed rather than a tall block, so it
          covers the viewport at every scroll position. */}
      <div className="fixed inset-0 -z-10 bg-background" aria-hidden />

      {/* The first stop for a keyboard: straight past the bar to the page. */}
      <a href="#main" className="lp-skip lp-focus">
        Skip to content
      </a>

      <LandingLoader onHalt={onHalt} onSettle={onSettle} onGone={onGone} />
      {phase === "settled" && <LandingNav />}

      {/* Two things change while the loader is up, its clearing included.
          `z-200` lifts this above the loader's `z-150`, which is the only
          way the hero's sculpture can render over the splash — `main` is a
          stacking context, so a `z-200` descendant of a `z-10` parent is
          still trapped underneath. Nothing else in here is visible yet (every
          section fades in on settle, and the rest is below the fold), so the
          glyph is all that shows.
          And the background is dropped, because an opaque `main` at that depth
          would hide the loader's own backdrop entirely. The fixed layer above
          still covers the app's light `body`. */}
      <main
        id="main"
        tabIndex={-1}
        className={cn(
          "relative outline-none",
          loaderGone ? "z-10 bg-background" : "z-200 bg-transparent"
        )}
      >
        <HeroCinema caps={caps} phase={phase} phaseRef={phaseRef} />
        <FilmSection caps={caps} />
        <DashboardShowcase caps={caps} />
        <FeatureCinema caps={caps} />
        <LearnSection caps={caps} />
      </main>

      <LandingFooter />
    </div>
  );
}
