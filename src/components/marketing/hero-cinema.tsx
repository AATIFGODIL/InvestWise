// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Play, Rotate3d } from "lucide-react";
import { cn } from "@/lib/utils";
import { playFilmWithSound } from "@/components/marketing/film-section";
import { MouseTrail } from "@/components/marketing/mouse-trail";
import { InvestWiseLogo } from "@/components/marketing/investwise-logo";
import { MarketSculpture, type SculpturePhase } from "@/components/marketing/market-sculpture";
import { QuoteChip, QuoteRing, RING_SYMBOLS } from "@/components/marketing/quote-ring";
import { useQuotes } from "@/components/marketing/use-quotes";
import type { StageCapabilities } from "@/components/marketing/use-stage-capabilities";

/**
 * The opening.
 *
 * The glyph is the hero's centrepiece and it is the same object that made its
 * entrance over the loader: while `phase` is anything but `settled` it is posed large and
 * centred over the loader's backdrop; when it settles it glides to its place
 * on the right, and the copy assembles on the left.
 *
 * It lives in that place. You can pick it up — but only to turn it: drag spins
 * and tips it, a flick throws it, and it winds down facing you again. Around it
 * runs a ring of market quotes, orbiting slowly in 3D and passing behind and
 * in front of the mark. The ring is coupled to the glyph: throw the glyph and
 * the market spins with it. That coupling is the whole idea of the page in one
 * gesture — the brand, and the market it sits in, moving as one object.
 *
 * Over all of it runs a liquid trail (`MouseTrail`, from aatifgodil.com): a
 * grainy violet goo behind the cursor, under which the lockup's words turn
 * light mode, and which snaps out to wrap a button as you reach it. The hero's
 * background is just the page's navy; the trail is what makes it feel alive. Desktop only, and off under reduced motion.
 */

/** The glyph's render surface, in px — the largest the page ever shows it. */
const GLYPH_BOX = 460;
/** Its resting size, as a fraction of that box. */
const HOME_SCALE = 0.84;
/** Where the stage sits: right of centre, never further than the grid allows. */
const HOME_X = "min(25vw, 330px)";

const LOADER_POSE = "translate(-50%, -50%) translateX(0px) translateY(0px) scale(1)";
const HOME_POSE = `translate(-50%, -50%) translateX(${HOME_X}) translateY(-10px) scale(${HOME_SCALE})`;

const RING = RING_SYMBOLS;

export function HeroCinema({
  caps,
  phase,
  phaseRef,
}: {
  caps: StageCapabilities;
  phase: SculpturePhase;
  phaseRef: React.MutableRefObject<SculpturePhase>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const settled = phase === "settled";
  const quotes = useQuotes(RING);
  const [grabbed, setGrabbed] = useState(false);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], ["0vh", "-14vh"]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  const sculptureProgress = useRef(0);
  const velocityRef = useRef(0);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    sculptureProgress.current = p;
  });

  // Not gated on `caps.checked`: the sculpture is the first thing the loader
  // puts on screen, and waiting a render for the media queries is what made it
  // appear a beat late. `canStage` is only false on a narrow or touch viewport,
  // which takes the compact branch below and never renders this at all.
  const showSculpture = !caps.prefersReducedMotion && (!caps.checked || caps.canStage);

  // ─── Compact ───────────────────────────────────────────────────────────────
  if (caps.checked && !caps.canStage) {
    return (
      <section className="relative flex min-h-svh flex-col items-center justify-center px-5 pb-16 pt-24 text-center">
        <Copy settled align="center" />
        <div className="relative z-10 mt-12 flex w-full max-w-md flex-wrap justify-center gap-2">
          {RING.slice(0, 6).map((symbol) => (
            <QuoteChip key={symbol} symbol={symbol} quote={quotes[symbol]} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="relative h-screen min-h-[680px] overflow-hidden">
      {/* The dark gets a little depth from one static, very faint sheen. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(70% 80% at 85% 0%, hsl(var(--primary) / 0.06), transparent 70%)",
          opacity: settled ? 1 : 0,
          transition: "opacity 1200ms ease-out 120ms",
        }}
        aria-hidden
      />

      {/* The copy */}
      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-[1320px] items-center px-[max(40px,5vw)]"
      >
        <div className="pointer-events-auto w-[min(560px,44vw)]">
          <Copy settled={settled} align="left" />
        </div>
      </motion.div>

      {/* The ring of quotes. Its chips interleave with the glyph's z-order
          (behind it at the back of the orbit, in front at the front), so this
          layer deliberately creates no stacking context of its own. */}
      <QuoteRing
        quotes={quotes}
        settled={settled}
        velocityRef={velocityRef}
        reducedMotion={caps.prefersReducedMotion}
        className="hidden lg:block"
        style={{ left: `calc(50% + ${HOME_X})`, top: "50%" }}
      />

      {showSculpture ? (
        <div
          className={cn("absolute left-1/2 top-1/2", settled ? "z-30" : "z-200")}
          style={{
            width: GLYPH_BOX,
            height: GLYPH_BOX,
            transform: settled ? HOME_POSE : LOADER_POSE,
            // The glide home: quick, with the tiniest overshoot — it is an
            // object being set down.
            transition: "transform 1000ms cubic-bezier(0.34, 1.2, 0.36, 1)",
          }}
        >
          <MarketSculpture
            phaseRef={phaseRef}
            progressRef={sculptureProgress}
            velocityRef={velocityRef}
            onGrab={() => setGrabbed(true)}
            turns={0.35}
            trailReactive={!caps.prefersReducedMotion}
            className={cn("h-full w-full", settled && "cursor-grab")}
          />
        </div>
      ) : (
        caps.checked && (
          <div
            className="absolute left-1/2 top-1/2 z-30 w-[320px]"
            style={{ transform: `translate(-50%, -50%) translateX(${HOME_X})` }}
          >
            <InvestWiseLogo sizes="320px" />
          </div>
        )
      )}

      {/* The affordance, retired the first time it's used. */}
      {showSculpture && (
        <div
          data-liquid-wrap
          data-liquid-clone
          className="pointer-events-none absolute top-1/2 z-45 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-medium text-foreground/70 lp-glass"
          style={{
            left: `calc(50% + ${HOME_X})`,
            transform: "translate(-50%, 210px)",
            opacity: settled && !grabbed ? 1 : 0,
            transition: "opacity 500ms ease-out 900ms",
          }}
          aria-hidden
        >
          <Rotate3d className="h-3.5 w-3.5" />
          Drag to spin
        </div>
      )}

      {/* The glass. Only on the staged take, once settled, and never under
          reduced motion: it is all motion. */}
      {settled && !caps.prefersReducedMotion && (
        <MouseTrail
          sectionRef={sectionRef}
          twin={
            // The lockup again, in light mode, in exactly the real one's place.
            <motion.div
              style={{ y: copyY, opacity: copyOpacity }}
              className="absolute inset-0 mx-auto flex max-w-[1320px] items-center px-[max(40px,5vw)]"
            >
              <div className="w-[min(560px,44vw)]">
                <Copy settled align="left" twin />
              </div>
            </motion.div>
          }
        />
      )}
    </section>
  );
}

/**
 * The lockup. One component, used by both takes, so the staged and compact
 * versions never drift apart on a copy edit.
 */
function Copy({ settled, align, twin = false }: { settled: boolean; align: "left" | "center"; twin?: boolean }) {
  const rise = (delay: number): React.CSSProperties => ({
    opacity: settled ? 1 : 0,
    transform: settled ? "translateY(0)" : "translateY(22px)",
    filter: settled ? "blur(0)" : "blur(8px)",
    transition: `opacity 700ms ease-out ${delay}ms, transform 800ms cubic-bezier(0.32, 0.72, 0, 1) ${delay}ms, filter 700ms ease-out ${delay}ms`,
  });

  return (
    <div className={cn("relative z-10 flex flex-col", align === "center" ? "items-center" : "items-start")}>
      {/* Home: `/` sends a signed-in visitor to their dashboard and shows
          everyone else this page. A plain anchor, not `Link`: a client-side
          link to the route you're already on does nothing, and a real load
          replays the loader. */}
      <div style={rise(200)} className={cn("mb-8", twin && "invisible")}>
        <a
          href="/"
          aria-label="InvestWise home"
          // The mark is left alone: the liquid glass fades away over it, and
          // its own hover is only a slight brightening.
          data-liquid-quiet
          className="lp-focus block rounded-full transition-[filter] duration-300 ease-out hover:brightness-110"
        >
          <InvestWiseLogo className="w-[clamp(180px,16vw,236px)]" sizes="236px" priority />
        </a>
      </div>

      <h1 className="lp-display text-[clamp(3rem,6.2vw,5.6rem)] text-foreground">
        <span className="block" style={rise(300)}>
          <Words text="Learn without" />
        </span>
        <span className="block pb-2" style={rise(400)}>
          <Words text="the losses." className="lp-gradient-text" />
        </span>
      </h1>

      <p
        data-liquid-zone
        className={cn(
          "mt-5 text-[clamp(1.15rem,1.7vw,1.5rem)] font-semibold tracking-[-0.01em] text-foreground/80",
          align === "center" && "text-center"
        )}
        style={rise(520)}
      >
        Paper trading platform for the youth.
      </p>

      <div className="mt-9 flex flex-wrap items-center gap-3" style={rise(640)}>
        <Link
          href="/auth/signup"
          data-liquid-wrap
          className="lp-cta lp-focus group flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold text-primary-foreground"
          style={{
            // A shade deeper than the dark theme's primary: white clears 4.5:1.
            background: "hsl(251 82% 58%)",
            boxShadow: "0 16px 44px -14px hsl(var(--primary)), inset 0 1px 0 0 hsl(0 0% 100% / 0.24)",
          }}
        >
          Get started
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
        <a
          href="#dashboard"
          data-liquid-wrap
          className="lp-cta lp-focus lp-glass rounded-full px-7 py-3.5 text-[15px] font-semibold text-foreground"
        >
          See the app
        </a>
        <a
          href="#film"
          data-liquid-wrap
          onClick={playFilmWithSound}
          className="lp-cta lp-focus group flex items-center gap-2.5 rounded-full py-3.5 pl-2 pr-5 text-[15px] font-semibold text-foreground/80 transition-colors hover:text-foreground"
        >
          <span className="lp-glass flex h-8 w-8 items-center justify-center rounded-full">
            <Play className="ml-0.5 h-3 w-3 fill-current" />
          </span>
          Watch the film
        </a>
      </div>
    </div>
  );
}

/**
 * A line of the headline, one `inline-block` span per word so the lens can
 * wrap a single word. The accent gradient is vertical, so applying it per word
 * paints exactly what one span over the whole line did.
 */
function Words({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => (
        <span
          key={i}
          data-liquid-zone
          className={cn("inline-block", i < words.length - 1 && "mr-[0.24em]", className)}
        >
          {word}
        </span>
      ))}
    </>
  );
}
