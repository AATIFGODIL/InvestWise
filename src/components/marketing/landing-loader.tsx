// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The landing page's loader.
 *
 * A dark screen with almost nothing on it: the page's own navy backdrop, and
 * beneath the glyph a tiny plain number climbing 0 → 100. The restraint is the
 * point — small type, no bar, no glow — so the glyph's entrance is the only
 * thing asking for attention.
 *
 * It is only half the effect. The sculpture is *not* in here — it lives in the
 * hero and is simply posed large and centred while this is up, making its
 * entrance (it turns to face you as it rises into place, a highlight crossing
 * the chrome; see `MarketSculpture`). This component owns the backdrop behind
 * that, the count, and the timing of the three-beat handover:
 *
 *   intro → halting → settled
 *
 * When the gates clear the count reads 100 and fades, the glyph holds for a
 * beat, then glides to its place in the layout, and that arrival is what
 * triggers the rest of the page — copy, chips, background — to appear, while
 * the backdrop simply fades off it. Doing it this way means there is no
 * cross-fade between "loader" and "page": the same object is on screen
 * throughout, and the page assembles around it.
 *
 * Three gates open the sequence, and it starts when the last of them clears:
 *  - the webfont is ready,
 *  - the logo art has decoded,
 *  - a floor of `MIN_MS` has passed, so the count is readable as it climbs and
 *    the glyph's entrance has room, even on a warm cache.
 *
 * There is a ceiling too: if a gate never clears — a font request that hangs,
 * an image that 404s — `MAX_MS` lets the page through anyway. A loader that can
 * trap the reader is worse than no loader.
 */

/** Long enough for the count to be read climbing and the glyph's entrance to land. */
const MIN_MS = 2400;
/** The escape hatch. Nothing may hold the page longer than this. */
const MAX_MS = 4000;
/** The hold once the gates clear, before the glyph glides home. */
const HALT_MS = 450;
/** How long the backdrop takes to fade once the glyph starts moving. */
const CLEAR_MS = 700;
/** How long the count takes to fade once it reads 100 — done before the glyph moves. */
const COUNT_EXIT_MS = 180;

export function LandingLoader({
  onHalt,
  onSettle,
  onGone,
}: {
  /** Gates are clear: hold the glyph where it is. */
  onHalt: () => void;
  /** The glyph has come to rest: snap it home and assemble the page. */
  onSettle: () => void;
  /** The backdrop has finished clearing and is off the page. */
  onGone: () => void;
}) {
  const [clearing, setClearing] = useState(false);
  const [gone, setGone] = useState(false);
  const [progress, setProgress] = useState(0);
  const startedAt = useRef(0);

  // Held in refs so the effect below can stay dependency-free — it must run
  // exactly once, and a parent that re-creates these callbacks would otherwise
  // restart the whole sequence.
  const haltRef = useRef(onHalt);
  const settleRef = useRef(onSettle);
  const goneRef = useRef(onGone);
  haltRef.current = onHalt;
  settleRef.current = onSettle;
  goneRef.current = onGone;

  useEffect(() => {
    startedAt.current = performance.now();
    let cancelled = false;
    const timers: number[] = [];

    // Nothing may scroll while the page is still assembling: the hero's poses
    // are measured against a viewport at scroll 0.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);

    const release = () => {
      if (cancelled) return;
      cancelled = true;

      setProgress(1);
      haltRef.current();

      timers.push(
        window.setTimeout(() => {
          settleRef.current();
          setClearing(true);
        }, HALT_MS)
      );

      timers.push(
        window.setTimeout(() => {
          document.body.style.overflow = previousOverflow;
          window.scrollTo(0, 0);
          setGone(true);
          goneRef.current();
        }, HALT_MS + CLEAR_MS)
      );
    };

    const gates: Promise<unknown>[] = [
      document.fonts?.ready ?? Promise.resolve(),
      decodeLogo(),
      new Promise((resolve) => timers.push(window.setTimeout(resolve, MIN_MS))),
    ];

    Promise.all(gates.map((g) => Promise.resolve(g).catch(() => undefined))).then(release);
    timers.push(window.setTimeout(release, MAX_MS));

    // The count is not a real measurement of anything — nothing here reports
    // meaningful progress — so it eases toward 90 and waits, then completes
    // when the gates actually clear. Faking a smooth climb to 100 would be the
    // dishonest version; stalling near the end is what actually happens.
    let frame = 0;
    const tick = () => {
      const t = performance.now() - startedAt.current;
      setProgress((p) => (p >= 1 ? 1 : Math.min(0.9, 1 - Math.exp(-t / 700))));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      timers.forEach(window.clearTimeout);
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (gone) return null;

  return (
    // `z-150` puts this over the page but under the sculpture, which the hero
    // lifts to `z-200` until it has settled. That ordering is the whole
    // trick: the glyph is never covered, so it never has to be handed over.
    <div className="pointer-events-none fixed inset-0 z-150 overflow-hidden" aria-hidden>
      {/* The backdrop is the page's own navy, and clearing is just a fade — the
          same for everyone, so reduced motion needs nothing extra. */}
      <div
        className="lp-grain absolute inset-0 bg-background"
        style={{
          opacity: clearing ? 0 : 1,
          transition: `opacity ${CLEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        }}
      />

      {/* Progress. Stays put beneath the glyph, and is gone before the glyph
          glides home so nothing is left sitting on the backdrop as it fades. */}
      <div
        className="absolute left-1/2 -translate-x-1/2 text-[22px] font-semibold leading-none"
        style={{
          top: "calc(50% + 235px)",
          color: "hsl(var(--foreground) / 0.7)",
          fontVariantNumeric: "tabular-nums",
          opacity: progress >= 1 ? 0 : 1,
          transition: `opacity ${COUNT_EXIT_MS}ms ease-out`,
        }}
      >
        {Math.round(progress * 100)}
      </div>
    </div>
  );
}

/**
 * Resolves once the logo art has decoded. The hero's own `<Image>` uses the
 * same file, so waiting here means the nav's mark is ready the instant the page
 * assembles rather than popping in a frame later.
 */
function decodeLogo(): Promise<void> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.src = "/Investwise.PNG";
    if (img.decode) {
      img.decode().then(() => resolve()).catch(() => resolve());
    } else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });
}
