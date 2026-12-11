// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { easeInOut, easeOut, motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StageCapabilities } from "@/components/marketing/use-stage-capabilities";

/**
 * The launch film.
 *
 * It sits between the hero and the dashboard, and on a desktop that can stage
 * it is a pinned viewport like the sections after it:
 *
 * ─ entering     the film rises in as a card under its heading
 * ─ pinned       HOLD on the two together, long enough to read the heading
 * ─ grow         the card grows until it fills the screen, covering the heading
 * ─ full         HOLD, full screen, playing
 * ─ exit         it eases back down to a card as the dashboard comes up
 *
 * The beats are in `BEATS` below, as scroll distances.
 *
 * It plays muted on its own (browsers allow nothing else) and only while it is
 * actually on screen. Sound is one press away, and turning it on starts the
 * film again from the top: it is cut to its music, so joining the track
 * halfway through is the wrong way to hear it.
 *
 * When it ends it opens onto the dashboard: its last frame is held on a
 * full-screen layer, the page moves to the dashboard section underneath, and
 * the layer fades away to reveal it.
 *
 * With reduced motion it never starts by itself; a play button waits instead.
 * On a compact or touch viewport it is an ordinary inline player with the
 * browser's own controls, which on a phone is what gets you full screen.
 */

const SRC = "/film/investwise-launch.mp4";
const POSTER = "/film/poster.jpg";
const VIDEO_ID = "investwise-film";
const TRANSCRIPT_ID = "investwise-film-transcript";

/**
 * The film's text alternative (WCAG 1.2.3): it has no narration, only music,
 * interface sounds and words on screen, so this says what is shown and
 * carries every line of on-screen text in order. Read by assistive tech
 * through `aria-describedby` on the video.
 */
function FilmTranscript() {
  return (
    <div id={TRANSCRIPT_ID} className="sr-only">
      <p>
        A 54-second film with music and no narration. On screen: &ldquo;Every investor&rsquo;s first lesson
        costs money.&rdquo; &ldquo;Yours doesn&rsquo;t have to.&rdquo; &ldquo;Introducing InvestWise.&rdquo;
      </p>
      <p>
        The InvestWise app appears. A stock is typed into the search bar: &ldquo;Everything, one search
        away.&rdquo; The favourites list fills in: &ldquo;Your favourites, all there.&rdquo; A stock&rsquo;s AI
        score is shown: &ldquo;An AI score for every stock.&rdquo;
      </p>
      <p>
        The interface turns to glass: &ldquo;Clear Mode. Liquid glass, everywhere.&rdquo; The InvestWise logo
        turns in 3D and the film ends on &ldquo;Learn without the losses.&rdquo;
      </p>
    </div>
  );
}

/**
 * The section's height, and every beat in it, as scroll distance in vh,
 * measured from the moment its top edge comes up over the bottom of the screen.
 */
const RUN = 400;
const BEATS = {
  /** Its top reaches the top of the screen and the stage pins. */
  pinned: 100,
  /** The heading has had its moment; the film starts to take over. */
  grow: 180,
  /** Full screen. "Watch the film" lands here. */
  full: 270,
  /** It starts to settle back as the dashboard comes up. */
  exit: 360,
};
const at = (vh: number) => vh / RUN;

/** How large the card starts, as a fraction of its full size. */
const START_SCALE = 0.58;
/** How far it has grown (0–1) by the time it pins and holds under the heading. */
const ARRIVE = 0.2;
/** How far it settles back on the way out. */
const EXIT_SCALE = 0.9;
/** The card's corner radius at its smallest, in on-screen px. */
const CARD_RADIUS = 28;
/** How much of the film has to be on screen for it to play. */
const VISIBLE = 0.6;

/**
 * Starts the film from the top, with sound. The hero's "Watch the film" link
 * calls this from inside its click handler: a browser only lets audio start in
 * direct response to a press, so it can't wait for the scroll to land.
 */
export function playFilmWithSound() {
  const video = document.getElementById(VIDEO_ID);
  if (!(video instanceof HTMLVideoElement)) return;
  video.muted = false;
  video.currentTime = 0;
  void video.play().catch(() => {});
}

/** The film's last frame, held where it was on screen while the page moves under it. */
type Curtain = { frame: string; rect: DOMRect; radius: number };

function cardScale(grow: number, shrink: number) {
  return (START_SCALE + (1 - START_SCALE) * grow) * (1 - (1 - EXIT_SCALE) * shrink);
}

export function FilmSection({ caps }: { caps: StageCapabilities }) {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const compact = caps.checked && !caps.canStage;
  const autoplay = !compact && !caps.prefersReducedMotion;

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  // Paused by a press, as opposed to by scrolling away. A film the visitor
  // stopped stays stopped when it comes back on screen.
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);
  const hold = (next: boolean) => {
    heldRef.current = next;
    setHeld(next);
  };

  // Play while on screen, pause when not. Without autoplay it only resumes what
  // scrolling away interrupted.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = autoplay;
    let pausedByScroll = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= VISIBLE) {
          if (video.paused && !heldRef.current && (autoplay || pausedByScroll)) {
            pausedByScroll = false;
            // Low Power Mode and some browser settings refuse even muted
            // autoplay. Show the play button rather than a frozen poster.
            void video.play().catch(() => hold(true));
          }
        } else if (!video.paused) {
          pausedByScroll = true;
          video.pause();
        }
      },
      { threshold: [0, VISIBLE] }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [autoplay, compact]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      hold(true);
      video.pause();
    }
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted) {
      video.muted = false;
      video.currentTime = 0;
      void video.play().catch(() => {});
    } else {
      video.muted = true;
    }
  };

  const [curtain, setCurtain] = useState<Curtain | null>(null);

  const onEnded = () => {
    const video = videoRef.current;
    const frame = video?.parentElement;
    if (!video || !frame || !document.getElementById("dashboard")) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);

    // The rect is measured after the card's scale; its radius is not.
    const rect = frame.getBoundingClientRect();
    const radius = (parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0) * (rect.width / frame.offsetWidth);
    setCurtain({ frame: canvas.toDataURL("image/jpeg", 0.92), rect, radius });
  };

  // Runs once the curtain is in the DOM but before it is painted, so the jump
  // to the dashboard is never seen. The film is rewound behind it, ready to
  // start over if the visitor scrolls back up.
  useLayoutEffect(() => {
    if (!curtain) return;
    const dashboard = document.getElementById("dashboard");
    if (dashboard) window.scrollTo(0, dashboard.getBoundingClientRect().top + window.scrollY);
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.muted = autoplay;
    }
  }, [curtain]);

  const { scrollYProgress: run } = useScroll({ target: ref, offset: ["start end", "end end"] });

  const grow = useTransform(
    run,
    [at(10), at(BEATS.pinned), at(BEATS.grow), at(BEATS.full)],
    [0, ARRIVE, ARRIVE, 1],
    { ease: [easeOut, (t: number) => t, easeInOut] }
  );
  const shrink = useTransform(run, [at(BEATS.exit), 1], [0, 1], { ease: easeOut });
  const scale = useTransform([grow, shrink], ([g, s]: number[]) => cardScale(g, s));
  // The radius is set before the scale is applied, so it is divided back out to
  // keep the corner the same on-screen size as the card grows.
  const radius = useTransform([grow, shrink], ([g, s]: number[]) => (CARD_RADIUS * Math.max(1 - g, s)) / cardScale(g, s));
  const edge = useTransform([grow, shrink], ([g, s]: number[]) => Math.max(1 - g, s));
  // A function rather than a range: given a range, framer hands opacity to the
  // browser as a native scroll animation, and the keyframes it builds have no
  // hold after the last stop, so the heading faded back in under the film.
  const headingOpacity = useTransform(run, (p) => Math.min(1, Math.max(0, 1 - (p - at(BEATS.grow)) / at(40))));
  const headingY = useTransform(run, [at(30), at(BEATS.pinned)], ["0vh", "-6vh"]);
  const controlsOpacity = useTransform(grow, [0.75, 1], [0, 1]);

  const heading = (
    <div className="text-center">
      <p className="lp-eyebrow mb-3 text-foreground/50">The film</p>
      <h2 className="lp-headline text-[clamp(1.9rem,3.4vw,3rem)] text-foreground">InvestWise, in motion.</h2>
    </div>
  );

  const curtainLayer = curtain && <CurtainLayer curtain={curtain} onDone={() => setCurtain(null)} />;

  if (compact) {
    return (
      <section id="film" className="relative px-5 py-20">
        {curtainLayer}
        <FilmTranscript />
        {heading}
        <div className="mx-auto mt-10 max-w-xl overflow-hidden rounded-[22px] shadow-[0_30px_80px_-30px_hsl(0_0%_0%/0.9)] ring-1 ring-white/10">
          <video
            id={VIDEO_ID}
            ref={videoRef}
            src={SRC}
            poster={POSTER}
            controls
            playsInline
            preload="metadata"
            aria-label="The InvestWise launch film"
            aria-describedby={TRANSCRIPT_ID}
            onPlay={() => hold(false)}
            onEnded={onEnded}
            className="block aspect-video w-full bg-background"
          />
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative z-20" style={{ height: `${RUN}vh` }}>
      {curtainLayer}
      <FilmTranscript />
      {/* The `#film` anchor sits at the full-screen beat rather than the
          section's top, so "Watch the film" lands on the film, not its title.
          Scrolled to the top of the screen it puts the section's top edge
          `full - pinned` vh above it. */}
      <div
        id="film"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: `${BEATS.full - BEATS.pinned}vh` }}
        aria-hidden
      />
      <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        <motion.div
          style={{ opacity: headingOpacity, y: headingY }}
          className="pointer-events-none absolute inset-x-0 top-[9vh] px-6"
        >
          {heading}
        </motion.div>

        <motion.div
          style={{
            scale,
            borderRadius: radius,
            // The largest 16:9 box the screen holds.
            width: "min(100%, calc(100svh * 16 / 9))",
            willChange: "transform",
            boxShadow: "0 50px 140px -40px hsl(0 0% 0% / 0.9)",
          }}
          // `isolate` keeps Safari clipping the video to the rounded corners
          // while the card is transformed.
          className="relative isolate aspect-video overflow-hidden bg-background"
        >
          <video
            id={VIDEO_ID}
            ref={videoRef}
            src={SRC}
            poster={POSTER}
            muted
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onEnded={onEnded}
            onPlay={() => {
              hold(false);
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
            aria-label="The InvestWise launch film"
            aria-describedby={TRANSCRIPT_ID}
            className="block h-full w-full cursor-pointer object-cover"
          />

          {/* The card's edge, only while it is a card. */}
          <motion.div
            style={{ opacity: edge, borderRadius: radius }}
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_hsl(0_0%_100%/0.12)]"
            aria-hidden
          />

          {!playing && (held || !autoplay) && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play the film"
              className="lp-cta lp-focus lp-glass absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-foreground"
            >
              <Play className="ml-1 h-7 w-7 fill-current" />
            </button>
          )}

          <Controls
            opacity={controlsOpacity}
            playing={playing}
            muted={muted}
            onTogglePlay={togglePlay}
            onToggleSound={toggleSound}
          />
        </motion.div>
      </div>
    </section>
  );
}

/**
 * The last frame, on a layer above everything, fading out over the dashboard.
 *
 * Portalled to `body` because the section is its own `z-20` stacking context
 * and the dashboard, later in the page at the same z, would paint over it. Out
 * there it is also outside the page's `.dark` wrapper, so it carries its own.
 */
function CurtainLayer({ curtain, onDone }: { curtain: Curtain; onDone: () => void }) {
  const { frame, rect, radius } = curtain;
  return createPortal(
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.9, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
      onAnimationComplete={onDone}
      className="dark pointer-events-none fixed inset-0 z-[300] bg-background"
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL, nothing for next/image to optimise */}
      <img
        src={frame}
        alt=""
        className="absolute"
        style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, borderRadius: radius }}
      />
    </motion.div>,
    document.body
  );
}

function Controls({
  opacity,
  playing,
  muted,
  onTogglePlay,
  onToggleSound,
}: {
  opacity: MotionValue<number>;
  playing: boolean;
  muted: boolean;
  onTogglePlay: () => void;
  onToggleSound: () => void;
}) {
  return (
    <motion.div style={{ opacity }} className="absolute bottom-5 right-5 flex items-center gap-2">
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={playing ? "Pause the film" : "Play the film"}
        className="lp-cta lp-focus lp-glass flex h-10 w-10 items-center justify-center rounded-full text-foreground/85 hover:text-foreground"
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
      </button>
      <button
        type="button"
        onClick={onToggleSound}
        className={cn(
          "lp-cta lp-focus lp-glass flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-semibold",
          muted ? "text-foreground" : "text-foreground/85 hover:text-foreground"
        )}
      >
        {muted ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        {muted ? "Play with sound" : "Mute"}
      </button>
    </motion.div>
  );
}
