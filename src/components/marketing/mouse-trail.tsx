"use client";

import * as React from "react";
import { glyphSilhouette } from "@/components/marketing/glyph-silhouette";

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
 * It is lit as a raised bead: the goo's edge doubles as a height map for a
 * specular glint along the top, shade along the bottom and a soft drop
 * shadow (`#lp-goo-3d`).
 *
 * The glyph gets a wrap of its own: it reports its outline on screen every
 * frame (`glyphSilhouette`), and while the pointer is on it the goo snaps out
 * round that shape, white inside with the violet rim, behind the glyph.
 *
 * Quote cards at the front of the ring and the "Drag to spin" hint sit above
 * the trail, so the wrap goes round them from behind and a light-mode copy of
 * the one under the cursor is laid over it (`data-liquid-clone`).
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
/** The wrap's core sits just past a button's or card's edge, px; the
 *  breathing circles strung round it reach this much further. */
const WRAP_PAD = 2;
const WRAP_LIQ = 13;
const WRAP_STEP = 9;
const WRAP_CIRCLES = 160;
/** Every wrap's snap — buttons, cards, the glyph: loose, so the goo
 *  overshoots, wobbles out like liquid and settles. Same as the glyph's. */
const SNAP = { damping: 0.38, response: 0.42 };
/** How far the goo reaches past the glyph's outline, px. */
const GLYPH_PAD = 24;
/** Circles strung round the glyph's outline, one every this many px. */
const GLYPH_STEP = 10;
const GLYPH_CIRCLES = 220;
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
  const cloneLayerRef = React.useRef<HTMLDivElement>(null);
  const glyphWrapRef = React.useRef<SVGPathElement>(null);
  const glyphCircleRefs = React.useRef<(SVGCircleElement | null)[]>([]);
  const wrapCircleRefs = React.useRef<(SVGCircleElement | null)[]>([]);

  React.useEffect(() => {
    const container = containerRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;

    const mousePoints: Point[] = [];
    let mousePos: { x: number; y: number } | null = null;
    let pointer: { x: number; y: number } | null = null; // client coords
    let drawn = 0;
    let glyphDrawn = 0;
    let box = container.getBoundingClientRect();

    // The button wrap: centre and size on springs, so it stretches out of
    // the cursor, overshoots a touch and settles.
    const wrap = { cx: 0, cy: 0, w: 0, h: 0 };
    const vel = { cx: 0, cy: 0, w: 0, h: 0 };
    let wrapR = 0;
    // How far out the goo has snapped round the wrapped element: 0..1 on a
    // loose spring, so it overshoots and wobbles.
    let snap = 0;
    let snapVel = 0;
    let wrapDrawn = 0;
    // How much of the white light-mode inside shows: only while the pointer
    // is over the words or a button, fading in and out.
    let light = 0;
    // A wrapped element marked `data-liquid-clone` (a quote card, the drag
    // hint) sits above the trail, so its light-mode self is a copy of it,
    // pinned to its live box every frame and faded with the wrap.
    let targetEl: HTMLElement | null = null;
    let cloneSource: HTMLElement | null = null;
    let cloneEl: HTMLElement | null = null;
    let cloneAmt = 0;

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
      targetEl = null;
      if (pointer) {
        for (const el of section.querySelectorAll<HTMLElement>("[data-liquid-wrap]")) {
          const r = el.getBoundingClientRect();
          if (pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom) {
            if (Number(getComputedStyle(el).opacity) < 0.3) continue;
            target = r;
            targetEl = el;
            break;
          }
        }
      }
      if (target || glyphSilhouette.amount > 0.15) light += (1 - light) * 0.2;
      {
        const omega = (2 * Math.PI) / SNAP.response;
        const h = FIXED_STEP / 1000 / 2;
        for (let s2 = 0; s2 < 2; s2++) {
          const a = -omega * omega * (snap - (target ? 1 : 0)) - 2 * SNAP.damping * omega * snapVel;
          snapVel += a * h;
          snap += snapVel * h;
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
        const radius = targetEl?.dataset.liquidRadius;
        const scale = targetEl && targetEl.offsetWidth ? target.width / targetEl.offsetWidth : 1;
        wrapR = (radius ? Number(radius) * scale : target.height / 2) + WRAP_PAD;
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
      // The liquid round it: circles strung along the rect's rounded outline,
      // each breathing out of step with its neighbours, as round the glyph.
      let wc = 0;
      const amtW = Math.max(0, snap);
      const ww = Math.max(wrap.w, 0);
      const wh = Math.max(wrap.h, 0);
      if (amtW > 0.01 && ww > 4 && wh > 4) {
        const t = performance.now() / 1000;
        const r = Math.min(wrapR, ww / 2, wh / 2);
        const x0 = wrap.cx - ww / 2;
        const y0 = wrap.cy - wh / 2;
        const put = (x: number, y: number) => {
          const el = wrapCircleRefs.current[wc];
          if (!el || wc >= WRAP_CIRCLES) return;
          const wobble = 0.8 + 0.2 * Math.sin(t * 3.4 + wc * 0.5) * Math.sin(t * 1.9 + wc * 0.23);
          el.setAttribute("cx", x.toFixed(1));
          el.setAttribute("cy", y.toFixed(1));
          el.setAttribute("r", (WRAP_LIQ * amtW * wobble).toFixed(1));
          wc++;
        };
        const edge = (ax: number, ay: number, bx: number, by: number) => {
          const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / WRAP_STEP));
          for (let k = 0; k < steps; k++) put(ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps);
        };
        const arc = (cx: number, cy: number, from: number) => {
          const steps = Math.max(1, Math.ceil((r * Math.PI) / 2 / WRAP_STEP));
          for (let k = 0; k < steps; k++) {
            const a = from + ((Math.PI / 2) * k) / steps;
            put(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          }
        };
        edge(x0 + r, y0, x0 + ww - r, y0);
        arc(x0 + ww - r, y0 + r, -Math.PI / 2);
        edge(x0 + ww, y0 + r, x0 + ww, y0 + wh - r);
        arc(x0 + ww - r, y0 + wh - r, 0);
        edge(x0 + ww - r, y0 + wh, x0 + r, y0 + wh);
        arc(x0 + r, y0 + wh - r, Math.PI / 2);
        edge(x0, y0 + wh - r, x0, y0 + r);
        arc(x0 + r, y0 + r, Math.PI);
      }
      for (let k = wc; k < wrapDrawn; k++) wrapCircleRefs.current[k]?.setAttribute("r", "0");
      wrapDrawn = wc;

      if (lightRef.current) lightRef.current.style.opacity = light.toFixed(3);

      // The glyph: the goo snaps out round its own outline, built the way the
      // trail is — a string of circles round it, each breathing a little out
      // of step with its neighbours, merged by the same goo — so the wrap is
      // rounded and liquid, never the outline's corners. It springs out past
      // its size, wobbles, settles, and necks into the trail.
      const gp = glyphWrapRef.current;
      const amt = Math.max(0, glyphSilhouette.amount);
      const pts = glyphSilhouette.points;
      let gc = 0;
      if (gp) {
        if (amt > 0.01 && pts.length > 4) {
          const ox = box.left;
          const oy = box.top;
          const t = performance.now() / 1000;
          let d = "";
          const count = pts.length / 2;
          for (let k = 0; k < count; k++) {
            const ax = pts[k * 2] - ox;
            const ay = pts[k * 2 + 1] - oy;
            const bx = pts[((k + 1) % count) * 2] - ox;
            const by = pts[((k + 1) % count) * 2 + 1] - oy;
            d += `${k ? "L" : "M"}${ax.toFixed(1)} ${ay.toFixed(1)}`;
            const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / GLYPH_STEP));
            for (let s2 = 0; s2 < steps && gc < GLYPH_CIRCLES; s2++) {
              const el = glyphCircleRefs.current[gc];
              if (!el) break;
              const f = s2 / steps;
              const wobble = 0.82 + 0.18 * Math.sin(t * 3.1 + gc * 0.42) * Math.sin(t * 1.7 + gc * 0.19);
              el.setAttribute("cx", (ax + (bx - ax) * f).toFixed(1));
              el.setAttribute("cy", (ay + (by - ay) * f).toFixed(1));
              el.setAttribute("r", (GLYPH_PAD * amt * wobble).toFixed(1));
              gc++;
            }
          }
          gp.setAttribute("d", d + "Z");
          gp.setAttribute("opacity", Math.min(1, amt * 1.6).toFixed(3));
        } else if (gp.getAttribute("d")) {
          gp.setAttribute("d", "");
        }
      }
      for (let k = gc; k < glyphDrawn; k++) glyphCircleRefs.current[k]?.setAttribute("r", "0");
      glyphDrawn = gc;

      // The light copy of a wrapped card or hint.
      const layer = cloneLayerRef.current;
      if (layer) {
        const wanted = targetEl?.hasAttribute("data-liquid-clone") ? targetEl : null;
        if (wanted && wanted !== cloneSource) {
          cloneSource = wanted;
          cloneEl = wanted.cloneNode(true) as HTMLElement;
          cloneEl.removeAttribute("data-liquid-wrap");
          cloneEl.removeAttribute("data-liquid-clone");
          layer.replaceChildren(cloneEl);
          cloneAmt = 0;
        }
        cloneAmt += ((wanted && wanted === cloneSource ? 1 : 0) - cloneAmt) * 0.22;
        if (cloneEl && cloneSource) {
          if (cloneAmt < 0.01 && !wanted) {
            layer.replaceChildren();
            cloneEl = null;
            cloneSource = null;
          } else {
            const r = cloneSource.getBoundingClientRect();
            const w = cloneSource.offsetWidth || r.width;
            const st = cloneEl.style;
            st.position = "absolute";
            st.left = `${(r.left - box.left).toFixed(1)}px`;
            st.top = `${(r.top - box.top).toFixed(1)}px`;
            st.width = "max-content";
            st.whiteSpace = "nowrap";
            st.margin = "0";
            st.transform = `scale(${(r.width / w).toFixed(4)})`;
            st.transformOrigin = "0 0";
            st.transition = "none";
            st.zIndex = "auto";
            st.opacity = cloneAmt.toFixed(3);
          }
        }
      }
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
    <>
      <div
        ref={containerRef}
        className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
        aria-hidden
      >
        <svg className="absolute h-full w-full">
          <defs>
            <filter id="lp-goo" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 50 -15"
                result="goo"
              />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
            {/* The inside: the same goo, eroded, so a rim of the grainy violet
              is left round a white ground. */}
            {/* The trail in 3D: the goo's own edge used as a height map and
                lit from the top left, so it reads as a raised bead of liquid
                — a specular glint along its upper edge, its lower edge
                falling into shade, and a soft drop shadow on the page. */}
            <filter
              id="lp-goo-3d"
              filterUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 50 -15"
                result="goo"
              />
              <feGaussianBlur in="goo" stdDeviation="6" result="bump" />
              <feSpecularLighting
                in="bump"
                surfaceScale="7"
                specularConstant="1.25"
                specularExponent="26"
                lightingColor="#ffffff"
                result="spec"
              >
                <feDistantLight azimuth="235" elevation="38" />
              </feSpecularLighting>
              <feComposite in="spec" in2="goo" operator="in" result="glint" />
              {/* A broad dome on top of the edge glint: a soft highlight that
                  rolls in from the upper edge of a big blob, so a wide wrap
                  reads as a thick drop rather than a flat sheet. */}
              <feGaussianBlur in="goo" stdDeviation="16" result="dome" />
              <feSpecularLighting
                in="dome"
                surfaceScale="14"
                specularConstant="0.9"
                specularExponent="9"
                lightingColor="#ffffff"
                result="domeSpec"
              >
                <feDistantLight azimuth="235" elevation="42" />
              </feSpecularLighting>
              <feComposite in="domeSpec" in2="goo" operator="in" result="domeIn" />
              <feColorMatrix
                in="domeIn"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.45 0"
                result="domeSoft"
              />
              <feOffset in="dome" dx="7" dy="9" result="underAt" />
              <feComposite in="goo" in2="underAt" operator="out" result="under" />
              <feGaussianBlur in="under" stdDeviation="5" result="underSoft" />
              <feComposite in="underSoft" in2="goo" operator="in" result="underIn" />
              <feColorMatrix
                in="underIn"
                mode="matrix"
                values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.35  0 0 0 0.35 0"
                result="underShade"
              />
              <feOffset in="goo" dx="-5" dy="-6" result="lifted" />
              <feComposite in="goo" in2="lifted" operator="out" result="lowEdge" />
              <feGaussianBlur in="lowEdge" stdDeviation="2.5" result="lowSoft" />
              <feComposite in="lowSoft" in2="goo" operator="in" result="lowIn" />
              <feColorMatrix
                in="lowIn"
                mode="matrix"
                values="0 0 0 0 0.07  0 0 0 0 0.04  0 0 0 0 0.28  0 0 0 0.6 0"
                result="shade"
              />
              <feOffset in="goo" dx="0" dy="10" result="dropAt" />
              <feGaussianBlur in="dropAt" stdDeviation="9" result="dropBlur" />
              <feComposite in="dropBlur" in2="goo" operator="out" result="dropOut" />
              <feColorMatrix
                in="dropOut"
                mode="matrix"
                values="0 0 0 0 0.01  0 0 0 0 0.01  0 0 0 0 0.06  0 0 0 0.55 0"
                result="drop"
              />
              <feMerge>
                <feMergeNode in="drop" />
                <feMergeNode in="underShade" />
                <feMergeNode in="shade" />
                <feMergeNode in="domeSoft" />
                <feMergeNode in="glint" />
              </feMerge>
            </filter>
            <filter id="lp-goo-inner" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 50 -15"
                result="goo"
              />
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
              {Array.from({ length: WRAP_CIRCLES }, (_, i) => (
                <circle
                  key={`w${i}`}
                  ref={(el) => {
                    wrapCircleRefs.current[i] = el;
                  }}
                  cx="0"
                  cy="0"
                  r="0"
                  fill="white"
                />
              ))}
              <path ref={glyphWrapRef} d="" fill="white" />
              {Array.from({ length: GLYPH_CIRCLES }, (_, i) => (
                <circle
                  key={`g${i}`}
                  ref={(el) => {
                    glyphCircleRefs.current[i] = el;
                  }}
                  cx="0"
                  cy="0"
                  r="0"
                  fill="white"
                />
              ))}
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
        {/* The light and shade that make it a bead of liquid, over all of it. */}
        <svg className="absolute inset-0 h-full w-full">
          <use href="#lp-trail-shapes" filter="url(#lp-goo-3d)" />
        </svg>
      </div>
      {/* Above the cards and the hint, which sit over the trail. */}
      <div
        ref={cloneLayerRef}
        className="lp-light lp-light-clone pointer-events-none absolute inset-0 z-46"
        aria-hidden
      />
    </>
  );
}
