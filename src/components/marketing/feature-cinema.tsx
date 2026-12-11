// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BrainCircuit, Command, Gauge, Sparkles, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { DeviceFrame } from "@/components/marketing/device-frame";
import { EditorialTitle } from "@/components/marketing/editorial-title";
import { SpotlightDemo } from "@/components/marketing/demos/spotlight-demo";
import { SpotlightHoverDemo } from "@/components/marketing/demos/spotlight-hover-demo";
import { ProModeDemo } from "@/components/marketing/demos/pro-mode-demo";
import { ClearModeDemo } from "@/components/marketing/demos/clear-mode-demo";
import { CopilotDemo } from "@/components/marketing/demos/copilot-demo";
import type { StageCapabilities } from "@/components/marketing/use-stage-capabilities";

/**
 * The features, staged. One sticky take.
 *
 * The device holds the frame for the whole section — swinging left and right in
 * 3D as each feature takes over — while the copy for that feature swings in on
 * the opposite side, leaning toward the centre so it curves around the device
 * rather than sitting flat beside it.
 *
 * Progress is shown on a rail down the left edge, built to look like the app's
 * own desktop navigation: same 80px pill, same `--primary` glider sliding
 * between items. Scrolling the section is therefore visually identical to
 * moving through the product, which is the point — and since it is the real
 * rail's behaviour, it also works like it: click an item or drag the glider to
 * jump straight to that feature, the current one fading out and the chosen one
 * fading in, with anything in between skipped.
 *
 * Scroll budget: the section is 1900vh, so one unit of progress ≈ 19vh. Each
 * feature gets 0.17 (≈325vh): 72vh to fade in, then a ~178vh HOLD where nothing
 * moves at all, then 72vh to leave. The hold is doing the real work — a reader
 * flicking down the page can outrun a fade, but not a dead stop, so every
 * feature stays readable at any scroll speed.
 */

type Feature = {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  icon: React.ElementType;
  /** Short label for the progress rail. */
  rail: string;
  /** Which side the copy column sits on. The device takes the other. */
  side: "left" | "right";
  /** [fade-in start, fully in, exit starts, fully gone] as section progress. */
  range: [number, number, number, number];
  demo: React.ComponentType<{ active: boolean; reducedMotion: boolean }>;
  /** Announced in place of the silent recording. */
  label: string;
};

const FEATURES: Feature[] = [
  {
    id: "spotlight",
    eyebrow: "Spotlight Search",
    title: "One box. Everything.",
    body: "Tap Spotlight Search and the whole app becomes a single line of text. Search the market, jump between pages, flip a setting, or pull up a company to see its chart, an AI prediction, your holding and the Buy button, all without leaving the box you opened.",
    points: ["Live quotes as you type", "Every action, searchable", "Buy without changing page"],
    icon: Command,
    rail: "Search",
    side: "left",
    range: [0.08, 0.118, 0.212, 0.25],
    demo: SpotlightDemo,
    label:
      "A recording of the InvestWise command menu: clicking Spotlight Search, typing N-V-D-A, and opening NVIDIA's detail view with its chart, Buy and Sell buttons and AI prediction.",
  },
  {
    id: "favourites",
    eyebrow: "Hover the header",
    title: "The stuff you actually use.",
    body: "Star any company or command in Spotlight and it lives in the header. Hover and your favourites unroll beside the search button. Hold the button for Editing Mode: drag them into order, tap one to switch between an icon and a live-price pill.",
    points: ["Unrolls on hover", "Hold to edit, drag to reorder", "Icons or live-price pills"],
    icon: Star,
    rail: "Favourites",
    side: "right",
    range: [0.25, 0.288, 0.382, 0.42],
    demo: SpotlightHoverDemo,
    label:
      "A recording of the InvestWise header: hovering it unrolls Google, Apple, NVIDIA and Microsoft favourites beside Spotlight Search; a long press enters Editing Mode, Microsoft is dragged to the front, and NVIDIA is tapped into a price pill.",
  },
  {
    id: "pro",
    eyebrow: "Pro Mode",
    title: "Grows up with you.",
    body: "Start guided. When the training wheels get in the way, one switch opens the Pro Research Station: four live TradingView charts carrying RSI, MACD, a moving average and Bollinger Bands. The navigation tucks into a single accent line, and Research takes Goals' place. Flip it back whenever.",
    points: ["Four charts, live indicators", "Research replaces Goals", "Reversible, always"],
    icon: Gauge,
    rail: "Pro Mode",
    side: "left",
    range: [0.42, 0.458, 0.552, 0.59],
    demo: ProModeDemo,
    label:
      "A recording of InvestWise Pro Mode: the header toggle opens the Pro Research Station, a two-by-two grid of TradingView charts with indicators, while the side rail collapses to an accent line; then it switches back.",
  },
  {
    id: "copilot",
    eyebrow: "Co-pilot",
    title: "Knows what you're looking at.",
    body: "Tap Ask AI on any chart and the assistant already knows the page you're on, the stock you're viewing and its price. So the answer is about NVDA right now, not investing in general. Attach a screenshot, or switch to voice and just talk.",
    points: ["Knows the page and the stock", "One tap from any chart", "Voice mode and attachments"],
    icon: BrainCircuit,
    rail: "Co-pilot",
    side: "right",
    range: [0.59, 0.628, 0.722, 0.76],
    demo: CopilotDemo,
    label:
      "A recording of the InvestWise AI assistant: Ask AI is tapped on the Trade page's NVDA chart, the assistant opens, sends an analysis request with NVDA's current price, and replies in plain language.",
  },
  {
    id: "clear",
    eyebrow: "Clear Mode",
    title: "Yours, actually.",
    body: "Settings → Appearance. Turn every surface to liquid glass with Clear, pick any accent from the colour wheel, and move between light and dark without anything breaking. The accent is one value at the top of the app, so charts, the rail and every button follow it.",
    points: ["Clear Mode liquid glass", "Any accent colour", "Light and dark, both first-class"],
    icon: Sparkles,
    rail: "Clear",
    side: "left",
    range: [0.76, 0.798, 0.892, 0.93],
    demo: ClearModeDemo,
    label:
      "A recording of InvestWise Settings, Appearance: Clear Mode turns the surfaces to glass, the hue slider changes the accent from indigo to teal and the page recolours, then the theme flips to light and back to dark.",
  },
];

/** Where the stage arrives, and where the closing bloom begins. */
const STAGE_IN = 0.012;
const STAGE_SET = 0.07;
const BLOOM_START = FEATURES[FEATURES.length - 1].range[3];

/**
 * A feature counts as holding the frame from slightly before it is fully in,
 * so its demo clock starts while the last of the fade is still settling.
 */
const HOLD_LEAD = 0.02;

/** How far the device sits off centre while a feature holds the frame (px). */
const DEVICE_SHIFT = 150;
/** The stage is nudged right to account for the rail, so it reads as centred. */
const STAGE_OFFSET = 50;

export function FeatureCinema({ caps }: { caps: StageCapabilities }) {
  const containerRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Which features are on screen, as a bitmask. Ranges butt up against each
  // other, so two are live during a handover and exactly one the rest of the
  // time — which is the whole reason this is a mask and not an index.
  const [liveMask, setLiveMask] = useState(0);
  const liveMaskRef = useRef(0);
  /** The one currently holding the frame — drives which demo clock is running. */
  const [holdingIndex, setHoldingIndex] = useState(-1);
  const holdingRef = useRef(-1);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    let mask = 0;
    let holding = -1;
    FEATURES.forEach(({ range }, i) => {
      if (p >= range[0] && p < range[3]) mask |= 1 << i;
      if (p >= range[1] - HOLD_LEAD && p < range[2]) holding = i;
    });
    if (mask !== liveMaskRef.current) {
      liveMaskRef.current = mask;
      setLiveMask(mask);
    }
    if (holding !== holdingRef.current) {
      holdingRef.current = holding;
      setHoldingIndex(holding);
    }
  });

  // ─── Device transform ──────────────────────────────────────────────────────
  // The swing happens in the gap between one feature leaving and the next
  // arriving, so the device is always still while anything is being read.
  const swingInput = FEATURES.flatMap((f, i) =>
    i === FEATURES.length - 1 ? [f.range[1]] : [f.range[1], f.range[3]]
  );
  const swingX = FEATURES.flatMap((f, i) => {
    const x = STAGE_OFFSET + (f.side === "left" ? DEVICE_SHIFT : -DEVICE_SHIFT);
    return i === FEATURES.length - 1 ? [x] : [x, x];
  });
  const swingRotate = FEATURES.flatMap((f, i) => {
    // Leans toward the copy it belongs to, so the two read as facing each other.
    const r = f.side === "left" ? -9 : 9;
    return i === FEATURES.length - 1 ? [r] : [r, r];
  });

  const deviceX = useTransform(scrollYProgress, swingInput, swingX, { clamp: true });
  const deviceRotateY = useTransform(scrollYProgress, swingInput, swingRotate, { clamp: true });
  // One slow, continuous tip across the whole run, underneath the discrete
  // swings — so the stage is never completely static even mid-hold.
  const deviceRotateX = useTransform(scrollYProgress, [STAGE_SET, 1], [7, -4]);
  const deviceScale = useTransform(
    scrollYProgress,
    [STAGE_IN, STAGE_SET, BLOOM_START, 1],
    [0.84, 1, 1, 1.1]
  );
  const deviceOpacity = useTransform(
    scrollYProgress,
    [STAGE_IN, STAGE_SET, BLOOM_START, 1],
    [0, 1, 1, 0]
  );
  const deviceY = useTransform(scrollYProgress, [STAGE_IN, STAGE_SET], ["16vh", "0vh"]);

  const deviceTransform = useMotionTemplate`perspective(1900px) translateX(${deviceX}px) translateY(${deviceY}) rotateY(${deviceRotateY}deg) rotateX(${deviceRotateX}deg) scale(${deviceScale})`;

  const stageOpacity = useTransform(
    scrollYProgress,
    [STAGE_IN, STAGE_SET, BLOOM_START, 1],
    [0, 1, 1, 0]
  );

  // Once the last feature clears, the whole frame blurs and pushes in,
  // dissolving onto whatever is sitting behind it.
  const bloomBlurPx = useTransform(scrollYProgress, [BLOOM_START, 1], [0, 18], { clamp: true });
  const bloomBlur = useMotionTemplate`blur(${bloomBlurPx}px)`;
  const bloomScale = useTransform(scrollYProgress, [BLOOM_START, 1], [1, 1.12], { clamp: true });

  // Hiding the stage outright once the bloom is over is what keeps the section
  // underneath smooth — an invisible full-screen blur filter still costs a
  // composite on every frame.
  const [stageLive, setStageLive] = useState(false);
  const stageLiveRef = useRef(false);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const live = p > STAGE_IN - 0.01 && p < 1;
    if (live !== stageLiveRef.current) {
      stageLiveRef.current = live;
      setStageLive(live);
    }
  });

  // How visible the stage's content is (backdrop, device, copy — not the rail).
  // Scrolling never touches it; it is only dipped by the rail's crossfade, so a
  // click can swap features without the page travelling through the ones between.
  const contentFade = useMotionValue(1);

  // Where the page jumps to for a feature: the middle of its hold, so the
  // reader arrives on a frame that is already still — with half the hold either
  // side before anything moves again. The rail does the jumping itself (it has
  // to, so the glider and the fade stay in step); this only says where.
  const scrollTopFor = useCallback((index: number) => {
    const section = containerRef.current;
    if (!section) return window.scrollY;
    const [, fullIn, exitStart] = FEATURES[index].range;
    const mid = (fullIn + exitStart) / 2;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    return sectionTop + mid * (section.offsetHeight - window.innerHeight);
  }, []);

  // ─── Compact fallback ──────────────────────────────────────────────────────
  if (caps.checked && !caps.canStage) {
    return <FeatureStack caps={caps} />;
  }

  return (
    <section
      id="features"
      ref={containerRef}
      className="relative z-30 h-[1900vh]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <motion.div
          style={
            stageLive
              ? { filter: bloomBlur, WebkitFilter: bloomBlur, scale: bloomScale }
              : { visibility: "hidden" }
          }
          className="absolute inset-0"
        >
          {/* Everything but the rail, so the rail's crossfade can dip it as one */}
          <motion.div style={{ opacity: contentFade }} className="absolute inset-0">
            {/* Backdrop */}
            <motion.div style={{ opacity: stageOpacity }} className="absolute inset-0 z-0" aria-hidden>
              <div
                className="absolute left-1/2 top-1/2 h-[90vh] w-[90vw] -translate-x-1/2 -translate-y-1/2"
                style={{ background: "radial-gradient(closest-side, hsl(var(--primary) / 0.16), transparent)" }}
              />
            </motion.div>

            {/* The device, holding the frame */}
            <motion.div
              style={{ opacity: deviceOpacity }}
              className="absolute inset-0 z-10 flex items-center justify-center"
            >
              <motion.div
                style={{ transform: deviceTransform, willChange: "transform" }}
                className="w-[min(800px,54vw)]"
              >
                <DeviceFrame label={FEATURES[Math.max(holdingIndex, 0)].label}>
                  {FEATURES.map((f, i) => {
                    if (!(liveMask & (1 << i))) return null;
                    const Demo = f.demo;
                    return (
                      <DemoLayer key={f.id} feature={f} progress={scrollYProgress}>
                        <Demo active={holdingIndex === i} reducedMotion={caps.prefersReducedMotion} />
                      </DemoLayer>
                    );
                  })}
                </DeviceFrame>
              </motion.div>
            </motion.div>

            {/* The copy, swinging in around it */}
            <div className="absolute inset-0 z-20">
              {FEATURES.map((f, i) => (
                <FeaturePanel
                  key={f.id}
                  feature={f}
                  active={holdingIndex === i}
                  progress={scrollYProgress}
                />
              ))}
            </div>
          </motion.div>

          <FeatureRail
            progress={scrollYProgress}
            activeIndex={holdingIndex}
            scrollTopFor={scrollTopFor}
            contentFade={contentFade}
            reducedMotion={caps.prefersReducedMotion}
          />
        </motion.div>
      </div>
    </section>
  );
}

// `bottom-nav.tsx`'s desktop rail, at its real size: 80px wide, `py-6`,
// `gap-4` between items that are `py-5` around a 24px icon and a 10px label
// (82px each), and a glider 85% of the rail's width and 12px taller than an
// item — a tall pill, not a circle.
const RAIL_W = 80;
const PAD = 24;
const ITEM_H = 82;
const GAP = 16;
const GLIDER_W = Math.round(RAIL_W * 0.85);
const GLIDER_H = ITEM_H + 12;
const RAIL_H = PAD * 2 + FEATURES.length * ITEM_H + (FEATURES.length - 1) * GAP;
/** Items within this distance of the glider's centre lift toward it — the app's `effectRadius`. */
const LIFT_RADIUS = GLIDER_H * 0.8;

/** The glider's top, in rail coordinates, when it is sitting on item `i`. */
const gliderTopFor = (i: number) => PAD + i * (ITEM_H + GAP) - 6;
/** Item `i`'s centre, in the same coordinates. */
const itemCentreFor = (i: number) => PAD + i * (ITEM_H + GAP) + ITEM_H / 2;

// The scroll-driven route. During a hold the glider sits dead on its item;
// in the gap between one hold and the next it travels linearly, so it moves
// exactly as fast as the reader is scrolling and never snaps or resets.
// Outside the first and last holds `useTransform` clamps, which keeps it on
// the first item before the run and on the last one after it.
const HOLDS = FEATURES.map(({ range }) => [range[1] - HOLD_LEAD, range[2]] as const);
const ROUTE_IN = HOLDS.flatMap(([arrive, leave]) => [arrive, leave]);
const ROUTE_OUT = FEATURES.flatMap((_, i) => [gliderTopFor(i), gliderTopFor(i)]);

// The lift: how far the glider has "risen" into the app's glass state. It
// rises just after a hold ends and settles just before the next begins, the
// same rise → slide → descend the app plays on a click, stretched over the
// reader's own scroll.
const LIFT_RAMP = 0.006;
const LIFT_IN = HOLDS.slice(0, -1).flatMap(([, leave], i) => {
  const arrive = HOLDS[i + 1][0];
  return [leave, leave + LIFT_RAMP, arrive - LIFT_RAMP, arrive];
});
const LIFT_OUT = HOLDS.slice(0, -1).flatMap(() => [0, 1, 1, 0]);

// The app's easings, verbatim. `EASE` is CSS's own `ease`, which the app uses
// for the drag pick-up.
const EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
const SLIDE_EASE: [number, number, number, number] = [0.22, 0.9, 0.35, 1];
const SNAP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// The crossfade, timed from the glide's start. The old feature is gone by
// FADE_OUT_MS, the page jumps unseen, and the new one is fully back at
// FADE_OUT_MS + FADE_IN_MS, which is exactly when the glider lands.
const GLIDE_MS = 700;
const FADE_OUT_MS = 260;
/**
 * A click's glide is a deliberate move from rest to rest, so it eases in and
 * out symmetrically; the app's front-loaded slide curve covers most of the
 * distance in its first 150ms here and reads as a jump.
 */
const CLICK_GLIDE_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
const RISE_MS = 220;
const FADE_IN_MS = GLIDE_MS - FADE_OUT_MS;

type RailState = "idle" | "rising" | "sliding" | "descending" | "dragging";

/**
 * Where a dragged glider may go. It moves freely between the first and last
 * items (`min`..`max`); past them it meets rubber-band resistance that can
 * never carry it beyond the rail's own edges (`lo`..`hi`).
 */
type DragBounds = { min: number; max: number; lo: number; hi: number };

/** Progressive resistance: approaches `room` but never reaches it. */
function rubberband(overshoot: number, room: number) {
  if (room <= 0) return 0;
  return room * (1 - 1 / ((overshoot / room) * 0.55 + 1));
}

function softClamp(value: number, { min, max, lo, hi }: DragBounds) {
  if (value < min) return min - rubberband(min - value, min - lo);
  if (value > max) return max + rubberband(value - max, hi - max);
  return value;
}

/**
 * The progress rail: the app's own desktop navigation, repurposed.
 *
 * `bottom-nav.tsx` renders an 80px `rounded-full` pill down the left edge with
 * a `--primary` glider that slides between items in Y. This is that component's
 * shape and behaviour, driven by scroll instead of by the router — so moving
 * through the section looks exactly like moving through the app, and the reader
 * has already learned the navigation by the time they open it.
 *
 * Scrolling plays the app's click animation at the reader's pace: as a feature
 * leaves, the glider rises into glass, slides to the next item while the items
 * it passes lift toward it, and settles back to solid `--primary` as that
 * feature arrives. It never fades or jumps between features, because the app's
 * glider never does.
 *
 * It is also the real control. Clicking an item, or picking up the glider and
 * dragging it, runs `bottom-nav.tsx`'s desktop code — same timings, easings,
 * rubber band and hover tooltip — except that "navigating" crossfades the page
 * to that feature. The glider rises, then glides to the target while the stage's
 * content fades out, the page jumps (unseen, so any features in between are
 * simply skipped) and the content fades back in as the glider lands, then it
 * settles. While that runs the glider is under manual control; it hands back to
 * scroll at the end, at which point the two agree on where it is. Reduced motion
 * skips the glide and the fades and jumps.
 */
function FeatureRail({
  progress,
  activeIndex,
  scrollTopFor,
  contentFade,
  reducedMotion,
}: {
  progress: MotionValue<number>;
  activeIndex: number;
  /** The page's scrollTop that lands on the middle of a feature's hold. */
  scrollTopFor: (index: number) => number;
  /** The stage content's opacity, which the crossfade dips to 0 and back. */
  contentFade: MotionValue<number>;
  reducedMotion: boolean;
}) {
  const opacity = useTransform(
    progress,
    [STAGE_IN, STAGE_SET, BLOOM_START, BLOOM_START + 0.03],
    [0, 1, 1, 0]
  );
  const x = useTransform(progress, [STAGE_IN, STAGE_SET], [-40, 0]);
  // A rail that has faded out must not still catch clicks — during the bloom
  // the stage is live but the rail is gone, and an invisible button that
  // teleports the page is worse than no button.
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));

  // ─── Glider position ───────────────────────────────────────────────────────
  // Two sources: scroll, and the click/drag animations. `mode` picks between
  // them per frame, so switching is just a flag — the glider is never
  // re-rendered, re-measured or restarted when control changes hands.
  const scrollY = useTransform(progress, ROUTE_IN, ROUTE_OUT);
  const scrollLift = useTransform(progress, LIFT_IN, LIFT_OUT);
  const mode = useMotionValue(0);
  const manualY = useMotionValue(gliderTopFor(0));
  const manualLift = useMotionValue(0);
  const gliderY = useTransform(() => (mode.get() ? manualY.get() : scrollY.get()));
  const lift = useTransform(() => (mode.get() ? manualLift.get() : scrollLift.get()));

  const primaryOpacity = useTransform(lift, (l) => 1 - l);
  // Risen, it comes up toward you a touch, so the lift is felt, not just seen.
  const gliderScale = useTransform(lift, (l) => 1 + 0.045 * l);
  const shadowAlpha = useTransform(lift, (l) => 0.22 * l);
  const gliderShadow = useMotionTemplate`0 10px 18px -6px rgb(0 0 0 / ${shadowAlpha})`;

  // ─── Click and drag, ported from `bottom-nav.tsx` ──────────────────────────
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stateRef = useRef<RailState>("idle");
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Everything in flight, so an unmount mid-animation leaves no timer jumping
  // the page of whoever has moved on, or content stranded half-faded.
  const timers = useRef<number[]>([]);
  const detachDrag = useRef<(() => void) | null>(null);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const clearTimersRef = useRef(clearTimers);
  clearTimersRef.current = clearTimers;

  useEffect(
    () => () => {
      clearTimersRef.current();
      detachDrag.current?.();
      manualY.stop();
      manualLift.stop();
      contentFade.stop();
      contentFade.set(1);
    },
    [manualY, manualLift, contentFade]
  );
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  /** Take over from scroll exactly where scroll had the glider. */
  const takeControl = () => {
    manualY.set(scrollY.get());
    manualLift.set(scrollLift.get());
    mode.set(1);
  };

  /** The app's descend: back to solid `--primary` in 160ms, then scroll takes over. */
  const settle = () => {
    stateRef.current = "descending";
    animate(manualLift, 0, { duration: 0.26, ease: [0.32, 0.72, 0, 1] });
    later(() => {
      stateRef.current = "idle";
      // Scroll has the glider resting on the target too — so handing back
      // changes nothing on screen.
      mode.set(0);
    }, 270);
  };

  /**
   * The slide, with a crossfade in place of travel. The glider glides to the
   * target on the app's slide curve while the current feature fades out; once
   * nothing is visible the page jumps to the target (so features in between are
   * skipped, never scrolled through) and the new one fades in, finishing as the
   * glider lands. The glider starts wherever it is (a rest position, or
   * mid-drag).
   */
  const glideTo = (target: number) => {
    stateRef.current = "sliding";
    manualY.stop();
    contentFade.stop();
    animate(manualLift, 1, { duration: 0.1, ease: "easeOut" });
    animate(manualY, gliderTopFor(target), { duration: GLIDE_MS / 1000, ease: CLICK_GLIDE_EASE });
    animate(contentFade, 0, { duration: FADE_OUT_MS / 1000, ease: "easeOut" });

    later(() => {
      // `instant`: the page may set `scroll-behavior: smooth`, which would
      // turn the jump into a visible scroll.
      window.scrollTo({ top: scrollTopFor(target), behavior: "instant" });
      animate(contentFade, 1, { duration: FADE_IN_MS / 1000, ease: "easeOut" });
    }, FADE_OUT_MS);
    later(settle, GLIDE_MS);
  };

  // The app's `animateTo`, with the navigation made real: rise into Clear
  // Mode glass (RISE_MS), glide on a symmetric ease while the content
  // crossfades to the feature, then descend as it lands. Where the app routes at 650ms, this swaps the page
  // partway through the slide, so the destination is already back as the
  // glider arrives.
  const animateTo = (target: number) => {
    if (stateRef.current !== "idle") return;
    if (target === activeRef.current) return;

    // No glide or fade for reduced motion: just land there. Scroll mode then
    // moves the glider (and the colour change) straight to the target.
    if (reducedMotion) {
      window.scrollTo({ top: scrollTopFor(target), behavior: "instant" });
      return;
    }

    takeControl();
    stateRef.current = "rising";
    animate(manualLift, 1, { duration: RISE_MS / 1000, ease: [0.32, 0.72, 0, 1] });
    later(() => glideTo(target), RISE_MS);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>, index: number) => {
    // Also stops the browser starting a text selection or focusing the button
    // mid-drag, which the app gets the same way.
    e.preventDefault();
    if (e.button !== 0) return;
    if (stateRef.current !== "idle") return;

    if (index !== activeRef.current) {
      animateTo(index);
      return;
    }

    // Picked up from the item it is resting on: the glider goes glass and
    // follows the pointer, with the app's rubber band past either end.
    const startIndex = index;
    const startTop = gliderTopFor(index);
    const startY = e.clientY;
    const bounds: DragBounds = {
      min: gliderTopFor(0),
      max: gliderTopFor(FEATURES.length - 1),
      lo: 2,
      hi: RAIL_H - GLIDER_H - 2,
    };

    takeControl();
    manualY.set(startTop);
    stateRef.current = "dragging";
    animate(manualLift, 1, { duration: 0.2, ease: EASE });

    const handleMouseMove = (ev: MouseEvent) => {
      if (stateRef.current !== "dragging") return;
      manualY.set(softClamp(startTop + (ev.clientY - startY), bounds));
    };

    const handleMouseUp = (ev: MouseEvent) => {
      detach();
      if (stateRef.current !== "dragging") return;

      // Nearest item to the pointer, measured off the real elements as the
      // app does, so the stage's own scale never throws the pick off.
      let closest = startIndex;
      let minDistance = Infinity;
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const distance = Math.abs(ev.clientY - (r.top + r.height / 2));
        if (distance < minDistance) {
          minDistance = distance;
          closest = i;
        }
      });

      // Dropped on another item: carry on from where the glider was let go and
      // crossfade the page there, rather than snapping and teleporting.
      if (closest !== startIndex && !reducedMotion) {
        glideTo(closest);
        return;
      }

      stateRef.current = "descending";
      animate(manualY, gliderTopFor(closest), { duration: 0.35, ease: SNAP_EASE });
      animate(manualLift, 0, { duration: 0.2, ease: "easeIn" });

      later(() => {
        if (closest !== startIndex) {
          window.scrollTo({ top: scrollTopFor(closest), behavior: "instant" });
        }
        stateRef.current = "idle";
        mode.set(0);
      }, 350);
    };

    const detach = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      detachDrag.current = null;
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp, { once: true });
    detachDrag.current = detach;
  };

  return (
    <motion.div
      style={{ opacity, x }}
      className="pointer-events-none absolute bottom-0 left-4 top-0 z-30 flex items-center p-2"
    >
      <motion.nav
        aria-label="Features"
        // The app's rail in Clear Mode: `bg-white/10 ring-1 ring-white/60`
        // over the `#frosted` turbulence, exactly as `bottom-nav.tsx` draws it.
        className="relative flex flex-col items-center gap-4 rounded-full bg-white/10 px-2 shadow-2xl shadow-black/20 ring-1 ring-white/60"
        style={{
          width: RAIL_W,
          paddingTop: PAD,
          paddingBottom: PAD,
          pointerEvents,
          backdropFilter: "url(#frosted) blur(1px)",
          WebkitBackdropFilter: "blur(1px)",
        }}
      >
        {/* The glider: a solid `--primary` pill and the app's risen Clear Mode
            glass (a 15% white tint, a 60% white rim, 16px of backdrop blur,
            so the icons show through it as it travels), stacked and
            cross-faded by the lift, so every in-between state is the app's
            own transition caught mid-way. */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 rounded-full"
          style={{
            width: GLIDER_W,
            height: GLIDER_H,
            x: (RAIL_W - GLIDER_W) / 2,
            y: gliderY,
            scale: gliderScale,
            boxShadow: gliderShadow,
            willChange: "transform",
          }}
        >
          <motion.span
            className="absolute inset-0 rounded-full bg-[hsl(251_82%_58%)]"
            style={{ opacity: primaryOpacity }}
          />
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{
              opacity: lift,
              backgroundColor: "hsla(0, 0%, 100%, 0.15)",
              border: "1px solid hsla(0, 0%, 100%, 0.6)",
              backdropFilter: "blur(16px)",
              WebkitBackdropFilter: "blur(16px)",
            }}
          />
        </motion.span>

        {FEATURES.map((f, i) => (
          <RailItem
            key={f.id}
            feature={f}
            index={i}
            active={i === activeIndex}
            hovered={hoveredIndex === i}
            gliderY={gliderY}
            lift={lift}
            itemRef={(el) => {
              itemRefs.current[i] = el;
            }}
            onMouseDown={(e) => handleMouseDown(e, i)}
            // Mouse input is handled on mousedown, like the app. A click with
            // no mousedown behind it (`detail` 0) is Enter or Space on a
            // focused button, or a screen reader activating it — those get
            // the same click animation.
            onClick={(e) => {
              if (e.detail === 0) animateTo(i);
            }}
            onHoverChange={(over) => setHoveredIndex(over ? i : null)}
          />
        ))}
      </motion.nav>
    </motion.div>
  );
}

/**
 * One rail item. Its lift and colour are read off the glider every frame
 * rather than set per state, which is what lets the same item respond
 * correctly to scroll, a click animation and a drag without knowing which is
 * happening.
 */
function RailItem({
  feature,
  index,
  active,
  hovered,
  gliderY,
  lift,
  itemRef,
  onMouseDown,
  onClick,
  onHoverChange,
}: {
  feature: Feature;
  index: number;
  active: boolean;
  hovered: boolean;
  gliderY: MotionValue<number>;
  lift: MotionValue<number>;
  itemRef: (el: HTMLButtonElement | null) => void;
  onMouseDown: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoverChange: (over: boolean) => void;
}) {
  const Icon = feature.icon;
  const centre = itemCentreFor(index);

  // The app's `animateItemTransforms`: items near a risen glider lift by up to
  // 4px with a cosine falloff. Scaled by the lift, so a resting glider moves
  // nothing — in the app the transforms are only live while it is up.
  const y = useTransform(() => {
    const d = Math.abs(gliderY.get() + GLIDER_H / 2 - centre);
    if (d >= LIFT_RADIUS) return 0;
    return -4 * Math.cos((d / LIFT_RADIUS) * (Math.PI / 2)) * lift.get();
  });

  // Text turns `--primary-foreground` only where a solid glider actually sits
  // under it; elsewhere it is Clear Mode's `slate-100`. A risen glider is clear
  // glass, so the labels under it read just as they do in the app.
  const cover = useTransform(() => {
    const d = Math.abs(gliderY.get() + GLIDER_H / 2 - centre);
    return (1 - lift.get()) * Math.max(0, 1 - d / (ITEM_H / 2)) * 100;
  });
  const color = useMotionTemplate`color-mix(in srgb, hsl(var(--primary-foreground)) ${cover}%, rgb(241 245 249))`;

  return (
    <button
      ref={itemRef}
      type="button"
      aria-label={`Go to ${feature.rail}`}
      aria-current={active ? "true" : undefined}
      onMouseDown={onMouseDown}
      onClick={onClick}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      className="group relative z-10 flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ height: ITEM_H }}
    >
      <motion.span className="flex flex-col items-center" style={{ y, color }}>
        <Icon className="h-6 w-6" />
        <span className="mt-0.5 text-[10px] font-medium leading-tight">{feature.rail}</span>
      </motion.span>
      {hovered && !active && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium"
          style={{
            backgroundColor: "hsl(var(--popover))",
            color: "hsl(var(--popover-foreground))",
            boxShadow: "0 4px 12px rgb(0 0 0 / 0.15)",
          }}
        >
          {feature.rail}
        </span>
      )}
    </button>
  );
}

/**
 * One demo's layer inside the device. Its own opacity comes straight off scroll
 * so the handover between two features happens at exactly the pace the reader
 * is scrolling, rather than on a fixed-duration timer they can outrun.
 */
function DemoLayer({
  feature,
  progress,
  children,
}: {
  feature: Feature;
  progress: MotionValue<number>;
  children: React.ReactNode;
}) {
  const [fadeIn, fullIn, exitStart, exitEnd] = feature.range;
  const opacity = useTransform(progress, [fadeIn, fullIn, exitStart, exitEnd], [0, 1, 1, 0]);

  return (
    <motion.div style={{ opacity }} className="absolute inset-0">
      {children}
    </motion.div>
  );
}

/**
 * A feature set beside the device rather than over it: the whole column leans
 * into the centre in 3D, so it curves around the frame instead of covering it.
 */
function FeaturePanel({
  feature,
  active,
  progress,
}: {
  feature: Feature;
  active: boolean;
  progress: MotionValue<number>;
}) {
  const [fadeIn, fullIn, exitStart, exitEnd] = feature.range;
  const drift = feature.side === "left" ? -70 : 70;
  const Icon = feature.icon;

  const opacity = useTransform(progress, [fadeIn, fullIn, exitStart, exitEnd], [0, 1, 1, 0]);
  const x = useTransform(progress, [fadeIn, fullIn, exitStart, exitEnd], [drift, 0, 0, drift * 2.2]);

  return (
    <motion.div
      style={{ opacity }}
      className={cn("lp-panel absolute inset-0", active ? "is-active" : "pointer-events-none")}
    >
      <motion.div
        // `y` has to live here rather than as a Tailwind `-translate-y-1/2`:
        // framer writes the whole `transform` from its motion values, so a
        // utility translate alongside `x` gets overwritten and the column drops
        // half its own height below centre.
        style={{ x, y: "-50%", perspective: "1200px" }}
        className={cn(
          "absolute top-1/2 w-[min(330px,23vw)]",
          // Left panels clear the rail; right panels sit off the right edge.
          feature.side === "left" ? "left-[128px]" : "right-[max(40px,3.5vw)]"
        )}
      >
        <div
          style={{
            transform: `rotateY(${feature.side === "left" ? 15 : -15}deg)`,
            transformOrigin: feature.side === "left" ? "right center" : "left center",
            transformStyle: "preserve-3d",
          }}
        >
          <div className="lp-fade flex items-center gap-3">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-[calc(var(--radius)/1.4)]"
              style={{
                background: "hsl(var(--primary) / 0.16)",
                boxShadow: "inset 0 0 0 1px hsl(var(--primary) / 0.35)",
              }}
            >
              <Icon className="h-[17px] w-[17px]" style={{ color: "hsl(var(--primary))" }} />
            </span>
            <span className="lp-eyebrow text-foreground/55">{feature.eyebrow}</span>
          </div>

          <EditorialTitle
            text={feature.title}
            active={active}
            as="h3"
            className="lp-headline mt-4 text-[clamp(1.5rem,2.3vw,2.15rem)] text-foreground"
          />

          <p className="lp-fade lp-body-glass mt-4 text-[14px]" data-stagger="1">
            {feature.body}
          </p>

          <ul className="mt-5 space-y-2">
            {feature.points.map((point, i) => (
              <li
                key={point}
                className="lp-fade flex items-center gap-2.5 text-[12.5px] font-medium text-foreground/65"
                data-stagger={Math.min(i + 1, 3)}
              >
                <span
                  className="h-1 w-1 shrink-0 rounded-full"
                  style={{ background: "hsl(var(--primary))" }}
                />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * The compact take: the same features, stacked and scrolled normally.
 *
 * Each demo plays when its card is actually on screen — an IntersectionObserver
 * rather than the scroll-progress mask, because there is no pinned section here
 * to measure progress against, and five recordings running off-screen on a
 * phone is exactly the sort of thing that drains a battery for no reason.
 */
function FeatureStack({ caps }: { caps: StageCapabilities }) {
  return (
    <section id="features" className="relative px-5 py-24">
      <div className="mx-auto max-w-xl">
        <p className="lp-eyebrow mb-3 text-foreground/50">What it does</p>
        <h2 className="lp-headline text-[clamp(1.9rem,8vw,2.6rem)] text-foreground">
          Five things, done properly.
        </h2>

        <div className="mt-14 space-y-20">
          {FEATURES.map((feature) => (
            <StackedFeature key={feature.id} feature={feature} caps={caps} />
          ))}
        </div>
      </div>
    </section>
  );
}

function StackedFeature({ feature, caps }: { feature: Feature; caps: StageCapabilities }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const Demo = feature.demo;
  const Icon = feature.icon;

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("lp-panel", visible && "is-active")}>
      <div className="lp-fade flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-[calc(var(--radius)/1.4)]"
          style={{
            background: "hsl(var(--primary) / 0.16)",
            boxShadow: "inset 0 0 0 1px hsl(var(--primary) / 0.35)",
          }}
        >
          <Icon className="h-[17px] w-[17px]" style={{ color: "hsl(var(--primary))" }} />
        </span>
        <span className="lp-eyebrow text-foreground/55">{feature.eyebrow}</span>
      </div>

      <EditorialTitle
        text={feature.title}
        active={visible}
        as="h3"
        className="lp-headline mt-4 text-[clamp(1.5rem,6.5vw,2rem)] text-foreground"
      />

      <p className="lp-fade lp-body mt-3.5 text-[15px]" data-stagger="1">
        {feature.body}
      </p>

      <div className="lp-fade mt-7" data-stagger="2">
        <DeviceFrame label={feature.label}>
          <Demo active={visible} reducedMotion={caps.prefersReducedMotion} />
        </DeviceFrame>
      </div>

      <ul className="mt-6 space-y-2">
        {feature.points.map((point) => (
          <li
            key={point}
            className="lp-fade flex items-center gap-2.5 text-[13.5px] font-medium text-foreground/65"
            data-stagger="3"
          >
            <span
              className="h-1 w-1 shrink-0 rounded-full"
              style={{ background: "hsl(var(--primary))" }}
            />
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}
