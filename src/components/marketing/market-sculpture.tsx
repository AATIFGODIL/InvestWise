// InvestWise - A modern stock trading and investment education platform for young investors

"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLYPH_OUTLINE } from "@/components/marketing/glyph-outline";
import { glyphSilhouette } from "@/components/marketing/glyph-silhouette";

/**
 * The sculpture: the InvestWise glyph, extruded.
 *
 * The outline is traced straight out of `public/Investwise.PNG` (see
 * `glyph-outline.ts`), so this is the real mark rather than an approximation of
 * it — the horns, the shoulders and the gap between the legs are the artwork's
 * own. Extruded, bevelled and given a chrome material, it resolves into the
 * logo when it faces you and breaks into abstract geometry as it turns.
 *
 * Two ways in. From anywhere on the page it watches the pointer: it turns to
 * face it and drifts a touch toward it on a soft spring, banking slightly into
 * quick movements. And once the page has settled you can pick it up — but
 * only to turn it. It never leaves its place: it lifts a little when held, a
 * drag spins and tips it, a flick throws it, and it always winds down facing
 * you.
 *
 * Rendering notes:
 *  - No HDR file. The environment is a small procedurally-painted canvas turned
 *    into a cube map, which gives the chrome something to reflect for a few
 *    kilobytes instead of a few megabytes.
 *  - Every input is a ref, never a prop the loop depends on: the render loop
 *    reads them each frame, and a state update per frame would mean a React
 *    render per frame for something no React output depends on.
 *  - The canvas is never scaled *up* by CSS. Its host is sized to the largest
 *    pose the page ever puts it in and scaled down from there, so the buffer is
 *    oversampled at rest instead of interpolated during the loader.
 */

/**
 * `intro` while the loader is up and the glyph is making its entrance,
 * `halting` once the loader's gates have cleared and it holds for a beat,
 * `settled` once it has gone home and the page is assembled.
 */
export type SculpturePhase = "intro" | "halting" | "settled";

type Props = {
  /** Read every frame. Drives the loader choreography. */
  phaseRef: React.MutableRefObject<SculpturePhase>;
  /** 0→1 scroll position, read every frame. */
  progressRef?: React.MutableRefObject<number>;
  /** Full turns across the whole of `progress`, once settled. */
  turns?: number;
  /**
   * Written every frame with the glyph's spin velocity (rad/ms), so something
   * outside the canvas — the hero's ring of quotes — can move with it.
   */
  velocityRef?: React.MutableRefObject<number>;
  /** Fired once, the first time the reader picks the glyph up. */
  onGrab?: () => void;
  /**
   * Read every frame. While false the loop keeps ticking but skips the draw,
   * so a copy that is mounted but out of sight costs next to nothing.
   */
  activeRef?: React.MutableRefObject<boolean>;
  /** `none` by default; `pan-y` lets a vertical swipe over it still scroll the page. */
  touchAction?: "none" | "pan-y";
  /**
   * A soft black glyph-shaped shadow on the floor beneath it, following its
   * turn and lift. On by default; off where the floor is out of frame.
   */
  shadow?: boolean;
  /**
   * Answers the hero's liquid trail without ever changing its colour: hovered
   * it pops toward you, a stroke across it leans it away and sets it
   * wobbling, and the faster the stroke the more it squashes and stretches
   * like something liquid before it settles.
   */
  trailReactive?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * The entrance. The glyph starts turned away, tipped back, a little low and a
 * little small, and a spring carries all four to rest together: it turns to
 * face you as it rises into place. A soft spring with a hint of overshoot, so
 * it arrives like a placed object rather than a tween.
 */
const INTRO_FROM = { yaw: -1.25, pitch: 0.42, y: -0.42, scale: 0.84 };
const INTRO_SPRING = { damping: 0.82, response: 1.05 };
/** A beat of stillness before it moves, so the first frame reads as a pose. */
const INTRO_DELAY = 0.12;
/** The fade up, in seconds, from the start. */
const INTRO_FADE = 0.55;
/** The highlight's pass across the chrome: start and end, in seconds. */
const SHEEN = [0.55, 1.75] as const;
/**
 * Looking at the pointer. Wherever it is on the page the glyph turns to face
 * it, saturating smoothly (tanh) over LOOK_RANGE px so it never cranks round
 * past a three-quarter view, and drifts a touch toward it as well.
 */
const LOOK_RANGE = 640;
const LOOK = { yaw: 0.52, pitch: 0.34, shift: 0.14 };
/** Soft and a little loose, so it glides after the pointer rather than snapping to it. */
const LOOK_SPRING = { damping: 0.84, response: 0.6 };
/** Extrusion depth, so the silhouette reads as a solid rather than a cut-out. */
const DEPTH = 0.34;

/** Radians of turn per px of drag: a full turn across ~560px, 1:1 under the hand. */
const DRAG_GAIN = (Math.PI * 2) / 560;
/** How far it may be tipped toward or away from you before it resists. */
const PITCH_LIMIT = 0.55;
/**
 * Apple's projection: where a flick would come to rest under scroll-style
 * deceleration. `(v/1000)·d/(1−d)` with v in rad/s is `v·d/(1−d)` in rad/ms.
 */
const DECELERATION = 0.997;
/** Under the hand: stiff enough to feel attached, soft enough to have weight. */
const DRAG_FOLLOW = { damping: 1, response: 0.13 };
/** Yaw spring after release: lands facing you with a small, satisfying overshoot. */
const YAW_SPRING = { damping: 0.74, response: 0.95 };
/** Picked up, it lifts toward you a little; let go, it drops back with a bounce. */
const GRAB_SCALE = 1.07;
const GRAB_SPRING = { damping: 0.58, response: 0.42 };
/** Pitch spring: Apple's rotation values — a little bounce, because it was thrown. */
const PITCH_SPRING = { damping: 0.8, response: 0.4 };

/** The trail's nudge: loose, so a stroke sets it wobbling before it settles. */
const NUDGE_SPRING = { damping: 0.42, response: 0.62 };
/** Radians of lean per px/ms of stroke speed, and the most a stroke can add. */
const NUDGE_GAIN = 0.09;
const NUDGE_MAX = 0.32;
/** Hovered, it comes toward you a little, with a bounce. */
const HOVER_SCALE = 1.05;
const HOVER_SPRING = { damping: 0.55, response: 0.45 };
/** Squash and stretch: very loose, so it jiggles a few times. */
const JELLY_SPRING = { damping: 0.28, response: 0.32 };
const JELLY_GAIN = 0.035;
const JELLY_MAX = 0.11;
/** How the trail snaps round it while the pointer is on it: loose, so the goo
 *  overshoots and wobbles out like liquid before it settles. */
const WRAP_SPRING = { damping: 0.38, response: 0.42 };
/** The outline's centre in its traced coordinates, where `center()` puts the origin. */
const OUTLINE_CENTER = (() => {
  const xs = GLYPH_OUTLINE.map(([x]) => x);
  const ys = GLYPH_OUTLINE.map(([, y]) => y);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
})();

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/** Progressive resistance past a bound, rather than a hard stop. */
function rubberband(value: number, limit: number) {
  const over = Math.abs(value) - limit;
  if (over <= 0) return value;
  const eased = (over * limit * 0.55) / (limit + 0.55 * over);
  return Math.sign(value) * (limit + eased);
}

/**
 * One step of a damped spring in Apple's terms. Returns [position, velocity];
 * velocity is per second.
 */
function stepSpring(
  x: number,
  v: number,
  target: number,
  { damping, response }: { damping: number; response: number },
  dt: number
): [number, number] {
  const omega = (2 * Math.PI) / response;
  const k = omega * omega;
  const c = 2 * damping * omega;
  // Sub-step so a dropped frame can't make a stiff spring explode.
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const a = -k * (x - target) - c * v;
    v += a * h;
    x += v * h;
  }
  return [x, v];
}

/** A tiny painted cube map — enough for the chrome to have highlights. */
function buildEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#170e36");
  gradient.addColorStop(0.4, "#5442f1");
  gradient.addColorStop(0.62, "#b6a2ff");
  gradient.addColorStop(1, "#05030f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  // Two blown-out spots, to read as a key and a rim light in the reflection.
  const key = ctx.createRadialGradient(72, 58, 4, 72, 58, 70);
  key.addColorStop(0, "rgba(255,255,255,0.98)");
  key.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = key;
  ctx.fillRect(0, 0, 256, 256);

  const rim = ctx.createRadialGradient(198, 180, 3, 198, 180, 58);
  rim.addColorStop(0, "rgba(214,198,255,0.8)");
  rim.addColorStop(1, "rgba(214,198,255,0)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromEquirectangular(texture).texture;
  pmrem.dispose();
  texture.dispose();
  return envMap;
}

/** Where the floor shadow sits, how flat it lies, and how dark it gets. */
const SHADOW = { y: -1.42, squash: 0.24, opacity: 0.7 };
/** The shadow plane's size in glyph units: the glyph's 1.35 × 2 plus room for the blur. */
const SHADOW_TEX = { w: 2.1, h: 2.8 };

/** The glyph's silhouette, filled black and blurred, on a transparent canvas. */
function buildShadowTexture(): THREE.CanvasTexture {
  const pxPerUnit = 128;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(SHADOW_TEX.w * pxPerUnit);
  canvas.height = Math.round(SHADOW_TEX.h * pxPerUnit);
  const ctx = canvas.getContext("2d")!;
  ctx.filter = "blur(10px)";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  GLYPH_OUTLINE.forEach(([x, y], i) => {
    const px = canvas.width / 2 + x * pxPerUnit;
    const py = canvas.height / 2 - y * pxPerUnit;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The traced outline, extruded into a solid with softened edges. */
function buildGlyphGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  GLYPH_OUTLINE.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelOffset: 0,
    bevelSegments: 5,
    curveSegments: 8,
  });
  // Centre on the extrusion's own bounds, so it turns about its middle rather
  // than about wherever the traced coordinates happened to put the origin.
  geometry.center();
  return geometry;
}

export function MarketSculpture({
  phaseRef,
  progressRef,
  turns = 0.6,
  velocityRef,
  onGrab,
  activeRef,
  touchAction = "none",
  shadow: withShadow = true,
  trailReactive = false,
  className,
  style,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  // The effect below must run exactly once — it owns a WebGL context — so the
  // callback is read through a ref instead of closed over.
  const onGrabRef = useRef(onGrab);
  onGrabRef.current = onGrab;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    // A lost context, a blocked GPU, anything — the page must survive it. The
    // sculpture is decoration and is never allowed to take the hero down.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, host.clientWidth / host.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 6.4);

    const envMap = buildEnvironment(renderer);
    scene.environment = envMap;

    const geometry = buildGlyphGeometry();
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#9c8bff"),
      metalness: 0.96,
      roughness: 0.14,
      envMapIntensity: 1.7,
      // Only for the entrance's fade up; at rest it sits at opacity 1.
      transparent: true,
      opacity: phaseRef.current === "settled" ? 1 : 0,
    });

    const glyph = new THREE.Mesh(geometry, material);
    const pivot = new THREE.Group();
    pivot.add(glyph);
    scene.add(pivot);

    const key = new THREE.DirectionalLight(0xffffff, 2.3);
    key.position.set(3, 4, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x7c5cff, 1.5);
    fill.position.set(-4, -2, -3);
    scene.add(fill);
    scene.add(new THREE.AmbientLight(0x2b1f5e, 1.2));

    // The sheen: a white light that crosses in front of the face once during
    // the entrance, so a highlight travels over the chrome as it arrives.
    const sheen = new THREE.PointLight(0xffffff, 0, 0, 0);
    sheen.position.set(-4, 1.2, 2.4);
    scene.add(sheen);

    // The floor shadow: the glyph's own silhouette, blurred, laid on the floor
    // below it and seen from a little above (squashed in Y). The plane turns
    // with the glyph, so the shadow narrows edge-on and widens face-on.
    const shadowTexture = withShadow ? buildShadowTexture() : null;
    const shadowMaterial = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    });
    const shadowFloor = new THREE.Group();
    shadowFloor.position.set(0, SHADOW.y, -0.2);
    shadowFloor.scale.y = SHADOW.squash;
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(SHADOW_TEX.w, SHADOW_TEX.h), shadowMaterial);
    shadowPlane.renderOrder = -1;
    shadowFloor.add(shadowPlane);
    if (withShadow) scene.add(shadowFloor);

    // ── Looking at the pointer ──────────────────────────────────────────────
    // Targets only; springs in the loop carry the glyph to them. Set to rest
    // while it's held, and when the pointer leaves the page.
    let lookYawTarget = 0;
    let lookPitchTarget = 0;
    let dragging = false;

    // The trail crossing it: a raycast against the glyph itself, so only a
    // stroke over the mark (not its empty canvas) counts.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let nudgeYaw: [number, number] = [0, 0];
    let nudgePitch: [number, number] = [0, 0];
    let nudgeRoll: [number, number] = [0, 0];
    let jelly: [number, number] = [0, 0];
    let hover: [number, number] = [1, 0];
    let hovering = false;
    let wrap: [number, number] = [0, 0];
    const projected = new THREE.Vector3();
    let lastMove: { x: number; y: number; t: number } | null = null;

    const onTrail = (event: PointerEvent, rect: DOMRect) => {
      const now = event.timeStamp;
      const prev = lastMove;
      lastMove = { x: event.clientX, y: event.clientY, t: now };
      if (event.pointerType === "touch" || phaseRef.current !== "settled") return;
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      hovering = raycaster.intersectObject(glyph, false).length > 0;
      if (!hovering || !prev) return;
      const dtMs = Math.max(now - prev.t, 1);
      const vx = clamp((event.clientX - prev.x) / dtMs, 3);
      const vy = clamp((event.clientY - prev.y) / dtMs, 3);
      const speed = Math.hypot(vx, vy);
      // A fast stroke sets it jiggling: squashed along the stroke's line.
      jelly[1] = clamp(jelly[1] + speed * JELLY_GAIN * 10, 2.4);
      // Pushed the way the stroke goes: it turns and tips away from it.
      nudgeYaw[1] = clamp(nudgeYaw[1] + vx * NUDGE_GAIN * 6, NUDGE_MAX * 8);
      nudgePitch[1] = clamp(nudgePitch[1] + vy * NUDGE_GAIN * 4, NUDGE_MAX * 6);
      nudgeRoll[1] = clamp(nudgeRoll[1] - vx * NUDGE_GAIN * 2.5, NUDGE_MAX * 4);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (trailReactive && !dragging) onTrail(event, host.getBoundingClientRect());
      if (dragging) return;
      const rect = host.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      lookYawTarget = Math.tanh(dx / LOOK_RANGE);
      lookPitchTarget = Math.tanh(dy / LOOK_RANGE);
    };
    const onPointerLeave = () => {
      hovering = false;
      lookYawTarget = 0;
      lookPitchTarget = 0;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    // ── Rotation ───────────────────────────────────────────────────────────
    // The glyph never leaves its place: a drag only turns it. Sideways travel
    // spins it about its vertical axis and vertical travel tips it, with
    // rubber-band resistance past PITCH_LIMIT. The pointer sets a target and a
    // stiff spring follows it, so it moves with the hand but has weight. It
    // lifts a little while held. On release the yaw is thrown — Apple's
    // momentum projection picks where it would come to rest, that is rounded
    // to the nearest whole turn so it always ends facing you, and a spring
    // carries it there from the hand's own velocity, overshooting slightly.
    let yaw = 0;
    let yawVel = 0; // rad/s
    let yawTarget = 0;
    let pitch = 0;
    let pitchVel = 0; // rad/s
    let grabYaw = 0;
    let grabPitch = 0;
    let grabX = 0;
    let grabY = 0;
    let pointerId = -1;
    let grabbedOnce = false;
    /** Where the hand has put it; the drag spring follows these. */
    let dragYaw = 0;
    let dragPitch = 0;
    /** Recent samples, for release velocity. */
    let history: { t: number; yaw: number; pitch: number }[] = [];

    const onPointerDown = (event: PointerEvent) => {
      if (phaseRef.current !== "settled" || event.button !== 0) return;
      dragging = true;
      pointerId = event.pointerId;
      grabX = event.clientX;
      grabY = event.clientY;
      // Start from the presentation value, so grabbing it mid-spin never jumps.
      grabYaw = yaw;
      grabPitch = pitch;
      dragYaw = yaw;
      dragPitch = pitch;
      history = [{ t: event.timeStamp, yaw, pitch }];
      lookYawTarget = 0;
      lookPitchTarget = 0;
      host.setPointerCapture(event.pointerId);
      host.style.cursor = "grabbing";
      event.preventDefault();
      if (!grabbedOnce) {
        grabbedOnce = true;
        onGrabRef.current?.();
      }
    };

    const onDragMove = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragYaw = grabYaw + (event.clientX - grabX) * DRAG_GAIN;
      dragPitch = rubberband(grabPitch + (event.clientY - grabY) * DRAG_GAIN, PITCH_LIMIT);
      history.push({ t: event.timeStamp, yaw: dragYaw, pitch: dragPitch });
      // Only the last ~100ms matter for the throw.
      while (history.length > 2 && event.timeStamp - history[0].t > 100) history.shift();
    };

    const endDrag = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== pointerId) return;
      dragging = false;
      pointerId = -1;
      host.style.cursor = "";

      const first = history[0];
      const last = history[history.length - 1];
      const span = Math.max(last.t - first.t, 16);
      // A pause before letting go means no throw — the samples are stale.
      const stale = event.timeStamp - last.t > 80;
      const vYawMs = stale ? 0 : (last.yaw - first.yaw) / span;
      const vPitchMs = stale ? 0 : (last.pitch - first.pitch) / span;

      // Blend the hand's speed with the spring's own, so a release mid-catch-up
      // doesn't lose momentum the glyph visibly had.
      yawVel = Math.abs(vYawMs * 1000) > Math.abs(yawVel) ? vYawMs * 1000 : yawVel;
      pitchVel = vPitchMs * 1000;
      const projected = dragYaw + (vYawMs * DECELERATION) / (1 - DECELERATION);
      yawTarget = Math.round(projected / (Math.PI * 2)) * Math.PI * 2;
    };

    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onDragMove);
    host.addEventListener("pointerup", endDrag);
    host.addEventListener("pointercancel", endDrag);

    // ── Loop ───────────────────────────────────────────────────────────────
    let frame = 0;
    let previous = performance.now();
    const introStart = previous;
    // The entrance's springs: [position, velocity] for each of the four.
    let introYaw: [number, number] = [INTRO_FROM.yaw, 0];
    let introPitch: [number, number] = [INTRO_FROM.pitch, 0];
    let introY: [number, number] = [INTRO_FROM.y, 0];
    let introScale: [number, number] = [INTRO_FROM.scale, 0];
    let lastYaw = 0;
    // Looking at the pointer, and the slight lift while held: [position, velocity].
    let lookYaw: [number, number] = [0, 0];
    let lookPitch: [number, number] = [0, 0];
    let grabScale: [number, number] = [1, 0];

    const render = (now: number) => {
      if (activeRef && !activeRef.current) {
        previous = now;
        frame = requestAnimationFrame(render);
        return;
      }
      const dtMs = Math.min(now - previous, 64);
      previous = now;
      const dt = dtMs / 1000;
      const phase = phaseRef.current;

      if (phase !== "settled") {
        const t = (now - introStart) / 1000;
        if (t > INTRO_DELAY) {
          introYaw = stepSpring(introYaw[0], introYaw[1], 0, INTRO_SPRING, dt);
          introPitch = stepSpring(introPitch[0], introPitch[1], 0, INTRO_SPRING, dt);
          introY = stepSpring(introY[0], introY[1], 0, INTRO_SPRING, dt);
          introScale = stepSpring(introScale[0], introScale[1], 1, INTRO_SPRING, dt);
        }
        // Handed straight to the resting springs, so settling mid-entrance
        // carries on from the same place at the same speed.
        [yaw, yawVel] = introYaw;
        [pitch, pitchVel] = introPitch;
        yawTarget = 0;

        material.opacity = Math.min(1, t / INTRO_FADE);
        const s = Math.min(1, Math.max(0, (t - SHEEN[0]) / (SHEEN[1] - SHEEN[0])));
        const eased = s * s * (3 - 2 * s);
        sheen.position.x = -4 + eased * 8;
        sheen.intensity = Math.sin(Math.PI * s) * 5.5;
      } else if (dragging) {
        [yaw, yawVel] = stepSpring(yaw, yawVel, dragYaw, DRAG_FOLLOW, dt);
        [pitch, pitchVel] = stepSpring(pitch, pitchVel, dragPitch, DRAG_FOLLOW, dt);
      } else {
        [yaw, yawVel] = stepSpring(yaw, yawVel, yawTarget, YAW_SPRING, dt);
        [pitch, pitchVel] = stepSpring(pitch, pitchVel, 0, PITCH_SPRING, dt);
      }

      lookYaw = stepSpring(lookYaw[0], lookYaw[1], lookYawTarget, LOOK_SPRING, dt);
      lookPitch = stepSpring(lookPitch[0], lookPitch[1], lookPitchTarget, LOOK_SPRING, dt);
      grabScale = stepSpring(grabScale[0], grabScale[1], dragging ? GRAB_SCALE : 1, GRAB_SPRING, dt);
      if (trailReactive) {
        nudgeYaw = stepSpring(nudgeYaw[0], nudgeYaw[1], 0, NUDGE_SPRING, dt);
        nudgePitch = stepSpring(nudgePitch[0], nudgePitch[1], 0, NUDGE_SPRING, dt);
        nudgeRoll = stepSpring(nudgeRoll[0], nudgeRoll[1], 0, NUDGE_SPRING, dt);
        nudgeYaw[0] = clamp(nudgeYaw[0], NUDGE_MAX);
        nudgePitch[0] = clamp(nudgePitch[0], NUDGE_MAX * 0.8);
        nudgeRoll[0] = clamp(nudgeRoll[0], NUDGE_MAX * 0.5);
        jelly = stepSpring(jelly[0], jelly[1], 0, JELLY_SPRING, dt);
        jelly[0] = clamp(jelly[0], JELLY_MAX);
        hover = stepSpring(hover[0], hover[1], hovering && !dragging ? HOVER_SCALE : 1, HOVER_SPRING, dt);
        wrap = stepSpring(wrap[0], wrap[1], hovering && !dragging ? 1 : 0, WRAP_SPRING, dt);
      }

      if (velocityRef) velocityRef.current = dtMs > 0 ? (yaw - lastYaw) / dtMs : 0;
      lastYaw = yaw;

      const progress = progressRef?.current ?? 0;
      // A slow idle sway (a ~26s cycle, far from the 0.2 Hz band) keeps it
      // alive at rest without ever turning it far enough to lose the mark.
      const sway = phase === "settled" && !dragging ? Math.sin(now / 4200) * 0.12 : 0;

      // The entrance's rise and grow ease back to rest once it has settled.
      if (phase === "settled") {
        introY = stepSpring(introY[0], introY[1], 0, INTRO_SPRING, dt);
        introScale = stepSpring(introScale[0], introScale[1], 1, INTRO_SPRING, dt);
        material.opacity = 1;
        sheen.intensity = 0;
      }
      pivot.position.x = lookYaw[0] * LOOK.shift;
      pivot.position.y = introY[0] - lookPitch[0] * LOOK.shift * 0.6;
      const base = introScale[0] * grabScale[0] * hover[0];
      pivot.scale.set(base * (1 + jelly[0]), base * (1 - jelly[0] * 0.75), base * (1 + jelly[0] * 0.4));

      if (withShadow) {
        // Lifted in the hand means a wider, fainter shadow. It fades in with
        // the glyph itself during the entrance.
        const lift = Math.max(0, grabScale[0] - 1) / (GRAB_SCALE - 1);
        shadowFloor.position.x = pivot.position.x * 0.6;
        shadowPlane.rotation.y = yaw + lookYaw[0] * LOOK.yaw + sway;
        const spread = 1 + lift * 0.35;
        shadowPlane.scale.set(spread * introScale[0], spread * introScale[0], 1);
        shadowMaterial.opacity = SHADOW.opacity * material.opacity * (1 - Math.min(lift, 1) * 0.4);
      }
      pivot.rotation.y = yaw + lookYaw[0] * LOOK.yaw + sway + progress * Math.PI * 2 * turns + nudgeYaw[0];
      pivot.rotation.x = pitch + lookPitch[0] * LOOK.pitch + Math.sin(now / 3600) * 0.05 + nudgePitch[0];
      // A little roll into any quick movement — following the pointer or spun
      // by hand — so it banks like something with mass.
      pivot.rotation.z = -lookYaw[0] * 0.06 - clamp(lookYaw[1] * 0.05 + yawVel * 0.004, 0.22) + nudgeRoll[0];

      renderer.render(scene, camera);

      // Hand the trail the glyph's outline as it is on screen this frame.
      if (trailReactive) {
        glyphSilhouette.amount = wrap[0];
        if (wrap[0] > 0.005 || wrap[1] > 0.005) {
          glyph.updateMatrixWorld();
          const r = host.getBoundingClientRect();
          const pts = glyphSilhouette.points;
          pts.length = 0;
          for (const [x, y] of GLYPH_OUTLINE) {
            projected
              .set(x - OUTLINE_CENTER[0], y - OUTLINE_CENTER[1], 0)
              .applyMatrix4(glyph.matrixWorld)
              .project(camera);
            pts.push(r.left + ((projected.x + 1) / 2) * r.width, r.top + ((1 - projected.y) / 2) * r.height);
          }
        }
      }
      frame = requestAnimationFrame(render);
    };
    render(previous);

    const resize = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = host;
      if (!clientWidth || !clientHeight) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
    });
    resize.observe(host);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onDragMove);
      host.removeEventListener("pointerup", endDrag);
      host.removeEventListener("pointercancel", endDrag);
      geometry.dispose();
      material.dispose();
      shadowPlane.geometry.dispose();
      shadowMaterial.dispose();
      shadowTexture?.dispose();
      envMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [phaseRef, progressRef, turns, velocityRef, activeRef, withShadow, trailReactive]);

  return (
    // `touch-action: none` so a drag is a drag rather than the browser deciding
    // it was the start of a scroll and taking the pointer away mid-gesture.
    <div
      ref={hostRef}
      className={className}
      style={{ ...style, touchAction, userSelect: "none" }}
      aria-hidden
    />
  );
}
