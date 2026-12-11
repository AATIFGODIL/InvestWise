"use client";

import * as React from "react";

/**
 * The hero's liquid trail, carried over from aatifgodil.com's landing.
 *
 * A pool of SVG circles inside a goo filter (blur, then a hard alpha
 * threshold) makes one mask. The cursor drops circles sized by its speed that
 * shrink as they age. The mask paints a bright violet sheen under heavy film
 * grain. Over the words or a button, its inside — eroded a few px so the
 * violet stays as a rim — fades to a white ground and `twin`: a copy of the hero's lockup in light mode, laid exactly
 * over the real one. Under the trail, just the words turn light mode,
 * the way the portfolio's name turned to its goo twin.
 *
 * Buttons (`[data-liquid-wrap]`) get more: the goo snaps out of the trail and
 * wraps the button, a blob of its own in the same goo, so it necks into the
 * trail and wobbles as it settles. It melts back when you leave.
 *
 * Desktop only (it is mounted on the staged take), paused off screen.
 */

interface Point {
  x: number;
  y: number;
  age: number;
  force: number;
}
const MANUAL_SIZE = 170;
const MANUAL_FADE_SPEED = 0.05;
const MANUAL_LIFETIME = 16 / MANUAL_FADE_SPEED;
const MAX_POINTS = 320;
const FIXED_STEP = 16;
/** How far the goo reaches past a button's edge, px. */
const WRAP_PAD = 9;
/** The wrap's spring: loose enough to overshoot and wobble like liquid. */
const WRAP_K = 0.2;
const WRAP_DAMP = 0.74;

export function MouseTrail({
  sectionRef,
  twin,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  twin?: React.ReactNode;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const circleRefs = React.useRef<(SVGCircleElement | null)[]>([]);
  const wrapRef = React.useRef<SVGRectElement>(null);
  const lightRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    const mousePoints: Point[] = [];
    let mousePos: { x: number; y: number } | null = null;
    let pointer: { x: number; y: number } | null = null; // client coords
    let drawn = 0;
    let box = container.getBoundingClientRect();

    // The button wrap: centre and size on springs, so it stretches out of
    // the cursor, overshoots a touch and settles.
    const wrap = { cx: 0, cy: 0, w: 0, h: 0 };
    const vel = { cx: 0, cy: 0, w: 0, h: 0 };
    let wrapR = 0;
    // How much of the white light-mode inside shows: only while the pointer
    // is over the words or a button, fading in and out.
    let light = 0;

    const onResize = () => {
      box = container.getBoundingClientRect();
    };
    window.addEventListener("resize", onResize);

    const physics = () => {
      for (let i = mousePoints.length - 1; i >= 0; i--) {
        mousePoints[i].age += MANUAL_FADE_SPEED;
        if (mousePoints[i].age >= 1) mousePoints.splice(i, 1);
      }

      let overZone = false;
      if (pointer) {
        const hit = document.elementFromPoint(pointer.x, pointer.y);
        overZone = !!hit?.closest("[data-liquid-zone], [data-liquid-wrap]");
      }
      light += ((overZone ? 1 : 0) - light) * (overZone ? 0.2 : 0.1);

      let target: DOMRect | null = null;
      if (pointer) {
        for (const el of section.querySelectorAll<HTMLElement>("[data-liquid-wrap]")) {
          const r = el.getBoundingClientRect();
          if (pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom) {
            target = r;
            break;
          }
        }
      }
      const spring = (key: keyof typeof wrap, goal: number) => {
        vel[key] = (vel[key] + (goal - wrap[key]) * WRAP_K) * WRAP_DAMP;
        wrap[key] += vel[key];
      };
      if (target) {
        spring("cx", target.left + target.width / 2 - box.left);
        spring("cy", target.top + target.height / 2 - box.top);
        spring("w", target.width + WRAP_PAD * 2);
        spring("h", target.height + WRAP_PAD * 2);
        wrapR = target.height / 2 + WRAP_PAD;
      } else {
        // Drawn back into the cursor, shrinking to nothing.
        if (pointer) {
          spring("cx", pointer.x - box.left);
          spring("cy", pointer.y - box.top);
        }
        spring("w", 0);
        spring("h", 0);
      }
    };

    const clearFrom = (index: number) => {
      for (let i = index; i < drawn; i++) circleRefs.current[i]?.setAttribute("r", "0");
      drawn = index;
    };

    const render = () => {
      let n = 0;
      const circle = (x: number, y: number, r: number) => {
        const el = circleRefs.current[n];
        if (!el) return;
        el.setAttribute("cx", x.toFixed(1));
        el.setAttribute("cy", y.toFixed(1));
        el.setAttribute("r", Math.max(r, 0).toFixed(1));
        n++;
      };
      for (const p of mousePoints) {
        circle(p.x, p.y, (MANUAL_SIZE * (0.2 + p.force * 0.8) * (1 - p.age)) / 2);
      }
      if (n > drawn) drawn = n;
      clearFrom(n);

      const rect = wrapRef.current;
      if (rect) {
        const w = Math.max(wrap.w, 0);
        const h = Math.max(wrap.h, 0);
        rect.setAttribute("x", (wrap.cx - w / 2).toFixed(1));
        rect.setAttribute("y", (wrap.cy - h / 2).toFixed(1));
        rect.setAttribute("width", w.toFixed(1));
        rect.setAttribute("height", h.toFixed(1));
        rect.setAttribute("rx", Math.min(wrapR, w / 2, h / 2).toFixed(1));
      }
      if (lightRef.current) lightRef.current.style.opacity = light.toFixed(3);
    };

    // Input
    let force = 0;
    let lastMove = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      box = container.getBoundingClientRect();
      const inside =
        e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
      pointer = inside ? { x: e.clientX, y: e.clientY } : null;
      // The mark stays untouched: no trail is laid over it.
      const quiet = (e.target as Element | null)?.closest?.("[data-liquid-quiet]");
      if (!inside || quiet) {
        mousePos = null;
        return;
      }
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      const now = performance.now();
      if (mousePos) {
        const dx = x - mousePos.x;
        const dy = y - mousePos.y;
        const dist = Math.hypot(dx, dy);
        const elapsed = Math.max(now - lastMove, 1);
        const was = force;
        force += (Math.min((dist / elapsed) * (16 / 60), 1) - force) * 0.5;
        const sinceLast = Math.min(elapsed / MANUAL_LIFETIME, 0.25);
        const steps = Math.max(Math.ceil(dist / 5), 1);
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          mousePoints.push({
            x: mousePos.x + dx * t,
            y: mousePos.y + dy * t,
            age: (1 - t) * sinceLast,
            force: was + (force - was) * t,
          });
        }
      } else {
        force = 0;
        mousePoints.push({ x, y, age: 0, force: 0 });
        // A wrap starts from where the cursor is, not where it last ended.
        if (wrap.w < 1) {
          wrap.cx = x;
          wrap.cy = y;
        }
      }
      lastMove = now;
      if (mousePoints.length > MAX_POINTS) mousePoints.splice(0, mousePoints.length - MAX_POINTS);
      mousePos = { x, y };
    };
    const onLeave = () => {
      pointer = null;
      mousePos = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    // Loop, only while on screen.
    let raf = 0;
    let running = false;
    let last = 0;
    let acc = 0;
    let lastScrollY = window.scrollY;
    const loop = (time: number) => {
      if (!running) return;
      if (!last) last = time;
      acc += Math.min(time - last, 200);
      last = time;
      if (window.scrollY !== lastScrollY) {
        lastScrollY = window.scrollY;
        box = container.getBoundingClientRect();
      }
      while (acc >= FIXED_STEP) {
        physics();
        acc -= FIXED_STEP;
      }
      render();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(container);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [sectionRef]);

  const masked: React.CSSProperties = {
    maskImage: "url(#lp-liquid-mask)",
    WebkitMaskImage: "url(#lp-liquid-mask)",
  };
  const inner: React.CSSProperties = {
    maskImage: "url(#lp-liquid-inner)",
    WebkitMaskImage: "url(#lp-liquid-inner)",
  };

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 z-25 overflow-hidden" aria-hidden>
      <svg className="absolute h-full w-full">
        <defs>
          <filter id="lp-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 50 -15" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
          {/* The inside: the same goo, eroded, so a rim of the grainy violet
              is left round a white ground. */}
          <filter id="lp-goo-inner">
            <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 50 -15" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" result="shape" />
            <feMorphology in="shape" operator="erode" radius="5" />
          </filter>
          <g id="lp-trail-shapes">
            {Array.from({ length: MAX_POINTS }, (_, i) => (
              <circle
                key={i}
                ref={(el) => {
                  circleRefs.current[i] = el;
                }}
                cx="0"
                cy="0"
                r="0"
                fill="white"
              />
            ))}
            <rect ref={wrapRef} x="0" y="0" width="0" height="0" fill="white" />
          </g>
          <mask id="lp-liquid-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <use href="#lp-trail-shapes" filter="url(#lp-goo)" />
          </mask>
          <mask id="lp-liquid-inner" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <use href="#lp-trail-shapes" filter="url(#lp-goo-inner)" />
          </mask>
        </defs>
      </svg>
      {/* Bright violet sheen under heavy grain: see `.lp-trail-paint`. */}
      <div className="lp-trail-paint absolute inset-0 overflow-hidden" style={masked} />
      {twin && (
        <>
          {/* White inside the rim, so the light-mode lockup reads. */}
          <div ref={lightRef} className="absolute inset-0" style={{ opacity: 0 }}>
            <div className="lp-light-ground absolute inset-0" style={inner} />
            <div className="lp-light absolute inset-0" style={inner} inert>
              {twin}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
