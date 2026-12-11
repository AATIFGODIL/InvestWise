// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarketSculpture, type SculpturePhase } from "@/components/marketing/market-sculpture";
import { InvestWiseLogo } from "@/components/marketing/investwise-logo";

/**
 * The end of the page.
 *
 * A product-site footer, kept quiet: the brand column on the left, a short set
 * of links, the questions people actually ask on the right, and then the name
 * set across the content width in a muted solid indigo, cut off by the bottom of the
 * page.
 *
 * Two things in it are interactive. Beside the name stands the same extruded
 * 3D glyph as the hero, on its own this time, without the quote ring: it
 * leans toward the pointer, and you can grab it and throw it. And the wordmark's
 * letters rise out of the cut and turn to clear liquid glass as the pointer
 * passes over them.
 */

type FooterLink = { label: string; href: string };

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: "InvestWise",
    links: [
      { label: "The film", href: "#film" },
      { label: "Dashboard", href: "#dashboard" },
      { label: "Features", href: "#features" },
      { label: "Everything else", href: "#more" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create an account", href: "/auth/signup" },
      { label: "Sign in", href: "/auth/signin" },
    ],
  },
  {
    title: "Legal",
    links: [{ label: "Privacy", href: "/privacy" }],
  },
];

const FAQS: { q: string; a: React.ReactNode }[] = [
  {
    q: "Is any of the money real?",
    a: "No. InvestWise is a paper-trading app: you trade with virtual money, so we never hold or move real funds for you, and nothing you lose here is real.",
  },
  {
    q: "Are the prices real?",
    a: "Yes. You trade real companies at live market prices, so what you see on a chart is what the market is actually doing.",
  },
  {
    q: "What can the AI help with?",
    a: "Tap Ask AI on any chart and the Co-pilot already knows the page you're on, the stock you're viewing and its price, and answers in plain language. Attach a screenshot, or switch to voice and just talk.",
  },
  {
    q: "Is this investment advice?",
    a: "No. Everything here, AI Scores and forecasts included, is for learning. It's a simulator, not a recommendation to buy or sell anything.",
  },
  {
    q: "Who is it built for?",
    a: "Young and first-time investors. Beginner, Intermediate and Pro quests take you from your first trade onwards, and parental controls with a parent's email and ID verification live in Settings.",
  },
  {
    q: "How do I start?",
    a: (
      <>
        <Link href="/auth/signup" className="lp-focus rounded text-foreground underline underline-offset-4">
          Create an account
        </Link>
        , add virtual money from your dashboard and make your first trade. The Beginner quests walk you
        through it.
      </>
    ),
  },
];

/** The footer's copy of the glyph is never in the loader, so it starts settled. */
const SETTLED: React.MutableRefObject<SculpturePhase> = { current: "settled" };

export function LandingFooter() {
  return (
    <footer id="site-footer" className="relative w-full overflow-hidden bg-background">
      <div className="mx-auto w-full max-w-[1240px] px-6 pt-14 lg:pt-16">
        <div className="grid gap-x-10 gap-y-14 lg:grid-cols-[1.15fr_1.15fr_1.5fr]">
          <BrandColumn />

          <div className="grid grid-cols-2 content-start gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-2">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="text-[14px] font-semibold text-foreground">{col.title}</p>
                <ul className="mt-4 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <Faq />
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}

function FooterAnchor({ link }: { link: FooterLink }) {
  const className =
    "lp-focus rounded text-[14.5px] text-foreground/80 transition-colors duration-200 hover:text-foreground";
  return link.href.startsWith("#") ? (
    <a href={link.href} className={className}>
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {link.label}
    </Link>
  );
}

/** The logo, the line, the small print. */
function BrandColumn() {
  return (
    <div>
      <InvestWiseLogo className="-ml-2 w-[170px]" sizes="170px" />
      <p className="mt-5 text-[15px] font-medium text-foreground">Learn without the losses.</p>
      <p className="mt-2 max-w-[34ch] text-[14px] leading-relaxed text-foreground/55">
        InvestWise is a trading simulator with an AI that explains every move, made for people new to
        investing.
      </p>
      <p className="mt-6 text-[13px] text-foreground/40">© {new Date().getFullYear()} InvestWise</p>
    </div>
  );
}

/**
 * One answer open at a time, and opening one never moves the page: the list
 * reserves the room its longest answer needs from the start, so the footer is
 * the same height whichever question is open, or none.
 */
function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [reserve, setReserve] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      // Each row's question, plus the tallest answer. `scrollHeight` reads an
      // answer's full height even while its panel is collapsed to zero.
      let rows = 0;
      list.querySelectorAll<HTMLElement>("[data-faq-row]").forEach((row) => {
        rows += row.offsetHeight + 1; // +1 for the row's bottom border
      });
      let tallest = 0;
      list.querySelectorAll<HTMLElement>("[data-faq-answer]").forEach((answer) => {
        tallest = Math.max(tallest, answer.scrollHeight);
      });
      setReserve(rows + tallest + 1); // +1 for the list's top border
    };
    measure();
    // Width changes rewrap the answers; fonts arriving change every height.
    const ro = new ResizeObserver(measure);
    ro.observe(list.parentElement ?? list);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  return (
    <div>
      <h2 className="lp-headline text-[clamp(1.6rem,2.4vw,2rem)] text-foreground">
        Frequently asked questions
      </h2>
      <div ref={listRef} className="mt-6 border-t border-white/10" style={{ minHeight: reserve }}>
        {FAQS.map((item, i) => {
          const isOpen = open === i;
          const panelId = `${baseId}-faq-${i}`;
          return (
            <div key={item.q} className="border-b border-white/10">
              <h3 data-faq-row>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="lp-focus flex w-full items-center justify-between gap-6 rounded py-4 text-left text-[14.5px] font-semibold text-foreground/90 transition-colors hover:text-foreground"
                >
                  {item.q}
                  <Plus
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-300 ease-out",
                      isOpen && "rotate-45"
                    )}
                  />
                </button>
              </h3>
              {/* Animates to the content's own height: a 0fr → 1fr grid row. */}
              <div
                id={panelId}
                role="region"
                aria-label={item.q}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                )}
                inert={!isOpen}
              >
                <div data-faq-answer className="overflow-hidden">
                  <p className="pb-5 pr-10 text-[14px] leading-relaxed text-foreground/60">{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const WORD = "InvestWise";
/**
 * The cut, in ems. At `line-height: 1` Poppins puts its ascender tops a hair
 * below the line's top and its baseline at ~0.85em, so 0.66em shows about
 * four fifths of the capitals and two thirds of the lowercase. HEADROOM above it is room for a letter to
 * rise into without hitting the top of the clip.
 */
const HEADROOM = 0.14;
const VISIBLE = HEADROOM + 0.66;

/**
 * The 3D glyph beside the wordmark, in ems of the wordmark's size so the two
 * scale together. The camera frames the glyph with a lot of air (it needs it
 * to lean and tip), so its canvas is much bigger than the column it sits in
 * and overflows it on every side but the bottom, where it's cut with the
 * letters.
 */
const GLYPH_COLUMN = 0.72;
const GLYPH_CANVAS = 2;
const GLYPH_TOP = -0.38;

/**
 * The name across the content width, with the 3D glyph standing beside it,
 * both cut off by the bottom of the page.
 *
 * Sized by measurement rather than a guessed `vw`: the text is laid out once,
 * measured, and its font size scaled so it spans the column exactly, at any
 * width and once the web font has actually loaded.
 */
function Wordmark() {
  const rowRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = useState<number | null>(null);
  const pointerX = useMotionValue<number | null>(null);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const text = textRef.current;
    if (!row || !text) return;
    const fit = () => {
      // The size lives on the row and everything in it inherits it, so the
      // probe can be set on the text and cleared again without React's help.
      const probe = 100;
      text.style.fontSize = `${probe}px`;
      const width = text.offsetWidth;
      text.style.fontSize = "";
      // Text and glyph column together fill the row: (text + column) em = row.
      if (width > 0) setFontSize(row.clientWidth / (width / probe + GLYPH_COLUMN));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  const onMove = useCallback((e: React.PointerEvent) => pointerX.set(e.clientX), [pointerX]);
  const onLeave = useCallback(() => pointerX.set(null), [pointerX]);

  return (
    <div className="relative mx-auto mt-14 w-full max-w-[1240px] px-6">
      <div
        ref={rowRef}
        className="flex items-start"
        style={{
          fontSize: fontSize ?? undefined,
          visibility: fontSize ? "visible" : "hidden",
        }}
      >
        <FooterGlyph />
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
          aria-label="InvestWise, back to top"
          className="lp-focus block min-w-0 flex-1 cursor-pointer overflow-x-visible overflow-y-clip text-left"
          style={{ paddingTop: `${HEADROOM}em`, height: `${VISIBLE}em` }}
        >
          <span
            ref={textRef}
            aria-hidden
            className="block w-max whitespace-nowrap font-extrabold"
            // Negative tracking also comes off after the last letter, which pulls
            // the box in past the final "e"; the padding gives it back so the
            // measured width is the real ink width.
            style={{
              letterSpacing: "-0.05em",
              lineHeight: 1,
              paddingRight: "0.07em",
            }}
          >
            {WORD.split("").map((ch, i) => (
              <Letter key={i} char={ch} pointerX={pointerX} />
            ))}
          </span>
        </button>
      </div>

      {/* The glass letters' ripple: a slow-drifting noise field displacing
          the edges a few pixels, so the glass reads as liquid rather than cut. */}
      <svg className="absolute h-0 w-0" aria-hidden focusable="false">
        <filter id="lp-liquid" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" result="noise">
            <animate
              attributeName="baseFrequency"
              dur="7s"
              values="0.012 0.03;0.016 0.038;0.012 0.03"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
    </div>
  );
}

/**
 * The extruded glyph from the hero, on its own, standing beside the name. It
 * leans toward the pointer and can be grabbed and thrown. It only draws while
 * it is on screen; the rest of the time its loop idles without rendering.
 */
function FooterGlyph() {
  const boxRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        activeRef.current = entry.isIntersecting;
        // Create the WebGL context the first time the footer comes near, not
        // on page load: most visits never get this far.
        if (entry.isIntersecting) setMounted(true);
      },
      { rootMargin: "300px 0px" }
    );
    io.observe(box);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={boxRef}
      className="relative shrink-0"
      // Clipped along the bottom only, level with the letters' cut.
      style={{
        width: `${GLYPH_COLUMN}em`,
        height: `${VISIBLE}em`,
        clipPath: "inset(-100% -100% 0 -100%)",
      }}
    >
      {mounted && (
        <MarketSculpture
          phaseRef={SETTLED}
          activeRef={activeRef}
          touchAction="pan-y"
          shadow={false}
          className="absolute left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing"
          style={{
            width: `${GLYPH_CANVAS}em`,
            height: `${GLYPH_CANVAS}em`,
            top: `${GLYPH_TOP}em`,
          }}
        />
      )}
    </div>
  );
}

/**
 * One letter of the wordmark. Its "heat" is how close the pointer is,
 * horizontally, in letter widths. Heat lifts the letter out of the cut and
 * turns it from solid, muted indigo to clear liquid glass: the solid fill fades out
 * while a glass copy fades in on top. The glass copy is a near-clear fill with
 * a bright top edge and a softer bottom one, a white rim, and a slow ripple
 * from the `#lp-liquid` filter that `Wordmark` defines.
 */
function Letter({ char, pointerX }: { char: string; pointerX: MotionValue<number | null> }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  const target = useTransform(pointerX, (px) => {
    const el = ref.current;
    if (px === null || !el) return 0;
    const r = el.getBoundingClientRect();
    const d = Math.abs(px - (r.left + r.width / 2)) / (r.width * 1.8);
    const t = Math.max(0, 1 - d);
    return t * t * (3 - 2 * t);
  });
  const heat = useSpring(target, { stiffness: 260, damping: 24 });

  const y = useTransform(heat, (h) => (reduced ? "0em" : `${-h * 0.12}em`));
  const solid = useTransform(heat, [0, 1], [1, 0]);
  // The ripple filter costs a repaint per frame, so it's only on while the
  // glass is actually showing.
  const filter = useTransform(heat, (h) =>
    h > 0.02 && !reduced ? "url(#lp-liquid) drop-shadow(0 0.04em 0.06em hsl(0 0% 0% / 0.45))" : "none"
  );

  return (
    <motion.span ref={ref} className="relative inline-block" style={{ y }}>
      <motion.span
        className="block"
        // The brand indigo, taken down toward the page: at this size the full
        // accent shouts. Mixed in CSS so it still follows `--primary`.
        style={{
          opacity: solid,
          color: "color-mix(in oklab, hsl(var(--primary)) 58%, hsl(var(--background)))",
        }}
      >
        {char}
      </motion.span>
      <motion.span
        className="pointer-events-none absolute inset-0 block"
        style={{
          opacity: heat,
          filter,
          color: "transparent",
          backgroundImage:
            "linear-gradient(180deg, hsl(0 0% 100% / 0.5) 0%, hsl(0 0% 100% / 0.08) 32%, hsl(0 0% 100% / 0.03) 64%, hsl(0 0% 100% / 0.22) 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          WebkitTextStroke: "1.5px hsl(0 0% 100% / 0.6)",
        }}
      >
        {char}
      </motion.span>
    </motion.span>
  );
}
