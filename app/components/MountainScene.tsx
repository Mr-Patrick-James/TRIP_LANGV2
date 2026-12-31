"use client";

import { memo, useEffect, useRef } from "react";

// ─── PRNG ─────────────────────────────────────────────────────────────────────
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

// ─── Math helpers ─────────────────────────────────────────────────────────────
const lerp  = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const ss    = (t: number) => t * t * (3 - 2 * t);

// ─── Colour keyframe interpolator ─────────────────────────────────────────────
type CS = [number, [number, number, number]];
function pal(stops: CS[], t: number): [number, number, number] {
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
    if (t >= t0 && t <= t1) {
      const f = ss((t - t0) / (t1 - t0));
      return [lerp(c0[0], c1[0], f), lerp(c0[1], c1[1], f), lerp(c0[2], c1[2], f)];
    }
  }
  return stops[stops.length - 1][1];
}
const rgb = (c: [number, number, number], a = 1) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// ─── Sky colours — dark, overcast, brooding ───────────────────────────────────
// t: 0=midnight  0.25=dawn  0.5=dim-noon  0.75=dusk  1=midnight
const ZEN: CS[] = [
  [0.00, [ 4,  4, 14]],
  [0.20, [ 7,  6, 22]],
  [0.26, [80, 42, 28]], // sunrise
  [0.33, [38, 50, 82]], // grey morning
  [0.50, [30, 44, 78]], // overcast noon
  [0.68, [32, 46, 80]],
  [0.74, [78, 36, 20]], // dusk
  [0.82, [ 6,  5, 20]],
  [1.00, [ 4,  4, 14]],
];
const HOR: CS[] = [
  [0.00, [ 8,  7, 26]],
  [0.20, [12, 10, 38]],
  [0.26, [210,120, 50]], // sunrise glow
  [0.33, [ 72, 86,130]],
  [0.50, [ 55, 72,118]],
  [0.68, [ 58, 76,122]],
  [0.74, [200, 95, 32]], // sunset glow
  [0.82, [ 10,  8, 32]],
  [1.00, [ 8,   7, 26]],
];

// ─── Mountain layer colour — changes with time ────────────────────────────────
// Each layer is defined as a gradient from peak colour → base colour
// 6 layers, far→near, each progressively darker/closer
const MT_PEAK: CS[][] = [
  // Layer 0 — farthest, most atmospheric
  [[0.00,[ 6, 5,16]],[0.26,[38,30,42]],[0.33,[22,28,48]],[0.50,[18,24,44]],[0.74,[38,24,16]],[1.0,[ 6, 5,16]]],
  [[0.00,[ 5, 4,14]],[0.26,[30,24,36]],[0.33,[18,24,40]],[0.50,[14,20,38]],[0.74,[32,20,12]],[1.0,[ 5, 4,14]]],
  [[0.00,[ 4, 4,12]],[0.26,[22,19,28]],[0.33,[14,20,32]],[0.50,[11,16,30]],[0.74,[24,15,10]],[1.0,[ 4, 4,12]]],
  [[0.00,[ 3, 3,10]],[0.26,[16,14,20]],[0.33,[ 9,14,24]],[0.50,[ 7,11,22]],[0.74,[18,11, 7]],[1.0,[ 3, 3,10]]],
  [[0.00,[ 2, 2, 8]],[0.26,[11,10,15]],[0.33,[ 6,10,18]],[0.50,[ 5, 8,16]],[0.74,[13, 8, 5]],[1.0,[ 2, 2, 8]]],
  [[0.00,[ 2, 2, 6]],[0.26,[ 7, 6,10]],[0.33,[ 4, 6,12]],[0.50,[ 3, 5,10]],[0.74,[ 8, 5, 3]],[1.0,[ 2, 2, 6]]],
];

function sunVis(t: number) {
  if (t < 0.22) return 0;
  if (t < 0.29) return ss((t - 0.22) / 0.07) * 0.42;
  if (t < 0.65) return 0.32;
  if (t < 0.72) return ss(1 - (t - 0.65) / 0.07) * 0.42;
  return 0;
}

// ─── Smooth mountain profile generator ───────────────────────────────────────
// Uses layered sine waves + smoothed peaks — looks far better than perlin on canvas
function buildProfile(
  W: number,
  r: () => number,
  peaks: number,       // how many major peaks
  heightRange: [number, number],  // [min, max] as fraction of canvas H
  roughness: number,   // 0..1  higher = more jagged
  seed2: number        // secondary wave seed
): number[] {
  const pts = new Array(W).fill(0);
  // Major peaks: place them at regular intervals with random offsets
  const peakPositions: number[] = [];
  const peakHeights:   number[] = [];
  for (let i = 0; i < peaks; i++) {
    peakPositions.push((i + 0.3 + r() * 0.4) * (W / peaks));
    peakHeights.push(lerp(heightRange[0], heightRange[1], r()));
  }

  // For each X, sum contributions from each peak using a smooth bell
  for (let x = 0; x < W; x++) {
    let h = 0;
    for (let p = 0; p < peaks; p++) {
      const dx  = (x - peakPositions[p]) / (W / peaks / 1.6);
      const bell = Math.exp(-dx * dx * 0.55);
      h += bell * peakHeights[p];
    }
    // Add secondary roughness with low-amplitude waves
    const r2 = rng(seed2 + x);
    for (let o = 1; o <= 5; o++) {
      h += Math.sin(x * 0.015 * o + r2() * 6.28) * roughness * (heightRange[1] * 0.08 / o);
    }
    pts[x] = h;
  }

  // Smooth the profile with a Gaussian pass
  const smooth = new Array(W).fill(0);
  const kR = 12;
  for (let x = 0; x < W; x++) {
    let sum = 0, weight = 0;
    for (let k = -kR; k <= kR; k++) {
      const ix = clamp(x + k, 0, W - 1) | 0;
      const w  = Math.exp(-(k * k) / (kR * kR * 0.5));
      sum    += pts[ix] * w;
      weight += w;
    }
    smooth[x] = sum / weight;
  }
  return smooth;
}

// ─── Snow cap mask ────────────────────────────────────────────────────────────
// Returns true-ish values for pixels that should show snow
function snowMask(profile: number[], x: number, H: number, snowY: number): boolean {
  const ph = H - profile[x]; // screen Y of peak
  return ph < snowY;
}

// ─── Grass tint helper ────────────────────────────────────────────────────────
// Blends mountain colour toward green for the lower slopes
function grassBlend(
  base: [number, number, number],
  t:   number,         // day cycle
  slopeFrac: number,   // 0 = peak, 1 = base
  sv: number           // sun visibility
): [number, number, number] {
  // Grass is dark olive/forest green, desaturated by overcast
  const brightness = 0.35 + sv * 0.25;
  const g: [number, number, number] = [
    (28  + sv * 15) * brightness,
    (52  + sv * 25) * brightness,
    (22  + sv * 10) * brightness,
  ];
  // Blend: lower slopes get more grass, upper slopes stay rock
  const blend = ss(clamp(slopeFrac * 1.4 - 0.1, 0, 1)) * 0.72;
  return [
    lerp(base[0], g[0], blend),
    lerp(base[1], g[1], blend),
    lerp(base[2], g[2], blend),
  ];
}

// ─── Star field ───────────────────────────────────────────────────────────────
const STARS = Array.from({ length: 220 }, (_, i) => {
  const r = rng(i * 7919 + 3);
  return {
    x: r() * 100,
    y: r() * 65,
    size: r() < 0.08 ? 2.2 : r() < 0.3 ? 1.5 : 0.9,
    phase: r() * Math.PI * 2,
  };
});

// ─── Rain drops ───────────────────────────────────────────────────────────────
const RAIN_N = 700;
interface Drop { x: number; y: number; vy: number; len: number; alpha: number; layer: number }
let _drops: Drop[] | null = null;
function initDrops(): Drop[] {
  const r = rng(42);
  return Array.from({ length: RAIN_N }, () => {
    const layer = r() < 0.33 ? 0 : r() < 0.66 ? 1 : 2;
    return {
      x:     r() * 100,          // 0..100 %
      y:     r() * 100,          // 0..100 %
      vy:    0.12 + r() * 0.18 + layer * 0.08,  // % per frame
      len:   1.2 + r() * 1.6 + layer * 0.8,     // % of canvas height
      alpha: 0.08 + r() * 0.16 + layer * 0.06,
      layer,
    };
  });
}

// ─── Cloud shapes ─────────────────────────────────────────────────────────────
interface Cloud { x: number; y: number; w: number; h: number; speed: number; opacity: number }
function initClouds(r: () => number): Cloud[] {
  return Array.from({ length: 18 }, () => ({
    x:       r() * 130 - 15,
    y:       r() * 32 + 2,
    w:       12 + r() * 28,
    h:       4  + r() * 8,
    speed:   0.0004 + r() * 0.0004,  // % per ms — extremely slow
    opacity: 0.4 + r() * 0.35,
  }));
}

function drawCloud(
  ctx:  CanvasRenderingContext2D,
  c:    Cloud,
  W:    number,
  H:    number,
  col: [number, number, number],
  opacity: number
) {
  const cx = c.x / 100 * W;
  const cy = c.y / 100 * H;
  const cw = c.w / 100 * W;
  const ch = c.h / 100 * H;

  ctx.save();
  ctx.globalAlpha = opacity * c.opacity;

  // Build cloud shape from multiple ellipses
  const puffs: [number, number, number, number][] = [
    [cx,          cy + ch * 0.3, cw * 0.50, ch * 0.42],
    [cx - cw*0.22,cy + ch * 0.1, cw * 0.32, ch * 0.46],
    [cx + cw*0.20,cy + ch * 0.08,cw * 0.28, ch * 0.42],
    [cx + cw*0.05,cy - ch * 0.05,cw * 0.24, ch * 0.38],
    [cx - cw*0.08,cy,             cw * 0.20, ch * 0.36],
  ];

  const gradient = ctx.createLinearGradient(cx, cy - ch * 0.2, cx, cy + ch * 0.8);
  gradient.addColorStop(0, rgb([
    Math.min(255, col[0] + 18),
    Math.min(255, col[1] + 18),
    Math.min(255, col[2] + 22),
  ], 1));
  gradient.addColorStop(0.6, rgb(col, 0.9));
  gradient.addColorStop(1,   rgb([
    Math.max(0, col[0] - 10),
    Math.max(0, col[1] - 10),
    Math.max(0, col[2] - 8),
  ], 0.6));

  for (const [px, py, rx, ry] of puffs) {
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Dark underside
  ctx.globalAlpha = opacity * c.opacity * 0.5;
  const ug = ctx.createLinearGradient(cx, cy + ch * 0.2, cx, cy + ch * 0.9);
  ug.addColorStop(0, "rgba(0,0,0,0)");
  ug.addColorStop(1, `rgba(0,0,8,0.65)`);
  for (const [px, py, rx, ry] of puffs) {
    ctx.beginPath();
    ctx.ellipse(px, py + ry * 0.3, rx * 0.9, ry * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = ug;
    ctx.fill();
  }

  ctx.restore();
}

// ─── Lightning ────────────────────────────────────────────────────────────────
interface Bolt { x: number; segs: [number, number][]; life: number; dur: number }
let _bolts: Bolt[] = [];
let _nextBolt = 4000 + rng(1)() * 8000;

function spawnBolt(elapsed: number) {
  const r    = rng(elapsed | 0);
  const bx   = 10 + r() * 80;
  const segs: [number, number][] = [[bx, 0]];
  let cx = bx, cy = 0;
  while (cy < 70) {
    cx += (r() - 0.5) * 5;
    cy += 3 + r() * 5;
    segs.push([cx | 0, cy | 0]);
  }
  _bolts.push({ x: bx, segs, life: 0, dur: 180 + r() * 200 });
  _nextBolt = elapsed + 3500 + r() * 9000;
}

// ─── Main component ───────────────────────────────────────────────────────────
export const MountainScene = memo(function MountainScene({
  onLightning,
  onNightChange,
}: {
  onLightning?: () => void;
  onNightChange?: (night: boolean) => void;
} = {}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cbRef = useRef({ onLightning, onNightChange });
  useEffect(() => {
    cbRef.current = { onLightning, onNightChange };
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Reset module-level bolt state so remounts start clean
    _bolts = [];
    _nextBolt = 4000 + rng(1)() * 8000;

    // ── Build static assets once ─────────────────────────────────────
    if (!_drops) _drops = initDrops();
    const drops = _drops;

    const rCloud = rng(555);
    const clouds = initClouds(rCloud);

    // Pre-build mountain profiles at a reference width
    // We'll rescale them on draw
    const REF_W = 1200;
    const rMt   = rng(314);

    // 6 layers, far→near
    // [ peaks, heightRange as % of H, roughness, seed ]
    const LAYER_DEF = [
      { peaks: 5, hRange: [0.52, 0.72] as [number,number], rough: 0.4,  seed: 1001 },
      { peaks: 6, hRange: [0.45, 0.65] as [number,number], rough: 0.5,  seed: 2002 },
      { peaks: 7, hRange: [0.40, 0.60] as [number,number], rough: 0.55, seed: 3003 },
      { peaks: 6, hRange: [0.35, 0.56] as [number,number], rough: 0.6,  seed: 4004 },
      { peaks: 5, hRange: [0.30, 0.50] as [number,number], rough: 0.65, seed: 5005 },
      { peaks: 4, hRange: [0.22, 0.40] as [number,number], rough: 0.7,  seed: 6006 },
    ];

    const profiles = LAYER_DEF.map(d =>
      buildProfile(REF_W, rMt, d.peaks, d.hRange, d.rough, d.seed)
    );

    // ── Resize ───────────────────────────────────────────────────────
    // Cap pixel ratio so high-DPR phones don't render a huge canvas every frame
    const dprCap = () => Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
    const resize = () => {
      const d = dprCap();
      canvas.width  = Math.round(canvas.offsetWidth  * d);
      canvas.height = Math.round(canvas.offsetHeight * d);
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Animate ──────────────────────────────────────────────────────
    const CYCLE   = 55000;
    let   start   = -1;
    let   lastTs  = -1;
    let   lastNight: boolean | null = null;
    let   rafId   = 0;

    function draw(ts: number) {
      if (!canvas || !ctx) return;
      if (start < 0) start = ts;
      // Frame delta so bolts fade at the same speed on 60/120/144Hz displays
      const dtMs    = lastTs < 0 ? 16 : Math.min(50, ts - lastTs);
      lastTs        = ts;
      const elapsed = ts - start;
      const t       = (elapsed % CYCLE) / CYCLE;

      // Day/night for the UI theme follows the actual scene sky
      const night = t < 0.22 || t > 0.72;
      if (night !== lastNight) {
        lastNight = night;
        cbRef.current.onNightChange?.(night);
      }

      const W = canvas.width;
      const H = canvas.height;
      const dpr = dprCap();

      ctx.clearRect(0, 0, W, H);

      // ── Sky gradient ─────────────────────────────────────────────
      const zenCol = pal(ZEN, t);
      const horCol = pal(HOR, t);
      const skyGr  = ctx.createLinearGradient(0, 0, 0, H * 0.78);
      skyGr.addColorStop(0, rgb(zenCol));
      skyGr.addColorStop(1, rgb(horCol));
      ctx.fillStyle = skyGr;
      ctx.fillRect(0, 0, W, H);

      // ── Stars ────────────────────────────────────────────────────
      const starOpacity =
        t < 0.07 ? ss(1 - t / 0.07) :
        t < 0.20 ? ss(1 - (t - 0.07) / 0.13) :
        t < 0.60 ? 0 :
        t < 0.72 ? ss((t - 0.60) / 0.12) : 1;

      if (starOpacity > 0.01) {
        STARS.forEach(s => {
          const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 0.0015 + s.phase);
          const a = starOpacity * twinkle;
          ctx.beginPath();
          ctx.arc(s.x / 100 * W, s.y / 100 * H * 0.75, s.size * dpr, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(210,218,255,${a})`;
          ctx.fill();
        });
      }

      // ── Sun ──────────────────────────────────────────────────────
      const sv = sunVis(t);
      const sunAng = (t - 0.25) * Math.PI * 2;
      const sunX   = (0.5 + Math.cos(sunAng) * 0.42) * W;
      const sunY   = H * 0.75 * (1 - Math.max(0, Math.sin(sunAng)) * 0.9);

      if (sv > 0.01) {
        // corona
        const corona = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 80 * dpr);
        corona.addColorStop(0,   `rgba(255,220,120,${0.22 * sv})`);
        corona.addColorStop(0.4, `rgba(255,160,40,${0.10 * sv})`);
        corona.addColorStop(1,   "rgba(255,100,20,0)");
        ctx.fillStyle = corona;
        ctx.beginPath(); ctx.arc(sunX, sunY, 80 * dpr, 0, Math.PI * 2); ctx.fill();
        // disc
        const disc = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 22 * dpr);
        disc.addColorStop(0,   `rgba(255,248,200,${sv})`);
        disc.addColorStop(0.6, `rgba(255,220,80,${sv})`);
        disc.addColorStop(1,   `rgba(255,150,20,${sv * 0.6})`);
        ctx.fillStyle = disc;
        ctx.beginPath(); ctx.arc(sunX, sunY, 22 * dpr, 0, Math.PI * 2); ctx.fill();

        // horizon glow
        if (sunY > H * 0.5) {
          const hglow = ctx.createRadialGradient(sunX, H * 0.78, 0, sunX, H * 0.78, W * 0.55);
          hglow.addColorStop(0,   `rgba(255,130,30,${0.45 * sv})`);
          hglow.addColorStop(0.4, `rgba(255,60,10,${0.18 * sv})`);
          hglow.addColorStop(1,   "rgba(255,30,0,0)");
          ctx.fillStyle = hglow;
          ctx.fillRect(0, 0, W, H * 0.78);
        }
      }

      // ── Moon ─────────────────────────────────────────────────────
      const mv     = clamp(1 - sv * 2.4, 0, 1);
      const moonAng = sunAng + Math.PI;
      const moonX   = (0.5 + Math.cos(moonAng) * 0.42) * W;
      const moonY   = H * 0.75 * (1 - Math.max(0, Math.sin(moonAng)) * 0.9);

      if (mv > 0.01) {
        const mr = 14 * dpr;
        // halo
        const mh = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, mr * 4);
        mh.addColorStop(0, `rgba(180,200,255,${0.12 * mv})`);
        mh.addColorStop(1, "rgba(180,200,255,0)");
        ctx.fillStyle = mh;
        ctx.beginPath(); ctx.arc(moonX, moonY, mr * 4, 0, Math.PI * 2); ctx.fill();
        // disc
        ctx.fillStyle = `rgba(215,222,255,${mv})`;
        ctx.beginPath(); ctx.arc(moonX, moonY, mr, 0, Math.PI * 2); ctx.fill();
        // crescent cut
        ctx.fillStyle = rgb(zenCol, mv * 0.90);
        ctx.beginPath(); ctx.arc(moonX + mr * 0.4, moonY - mr * 0.08, mr * 0.84, 0, Math.PI * 2); ctx.fill();
      }

      // ── Clouds ───────────────────────────────────────────────────
      const cloudBrightness = 12 + sv * 20 + mv * 8;
      const cloudCol: [number, number, number] = [cloudBrightness, cloudBrightness, cloudBrightness + 5];
      const cloudOpa = 0.55 + sv * 0.1; // slightly more visible in day but always present

      clouds.forEach(c => {
        // Drift: speed is % per ms, multiply by elapsed to get total offset
        const drift = (c.speed * elapsed) % 115;
        const dc = { ...c, x: (c.x + drift) % 115 - 10 };
        drawCloud(ctx, dc, W, H * 0.72, cloudCol, cloudOpa);
      });

      // ── Mountains ────────────────────────────────────────────────
      // Draw from farthest (0) to nearest (5)
      // Each layer: fill with gradient from peak colour to base, with
      //   - Grass blended onto lower slopes
      //   - Snow caps at high points
      //   - Atmospheric haze toward far layers

      const mountainBottom = H; // mountains fill to bottom

      LAYER_DEF.forEach((_, li) => {
        const profile = profiles[li];
        const layerFrac = li / (LAYER_DEF.length - 1); // 0=far, 1=near

        const peakCol  = pal(MT_PEAK[li], t);
        const baseCol: [number, number, number] = [
          peakCol[0] * 0.5,
          peakCol[1] * 0.5,
          peakCol[2] * 0.6,
        ];

        // Atmospheric tint: far layers blend toward horizon colour
        const atmBlend = ss(1 - layerFrac) * 0.55;
        const finalPeak: [number, number, number] = [
          lerp(peakCol[0], horCol[0], atmBlend),
          lerp(peakCol[1], horCol[1], atmBlend),
          lerp(peakCol[2], horCol[2], atmBlend),
        ];
        const finalBase: [number, number, number] = [
          lerp(baseCol[0], horCol[0], atmBlend * 0.7),
          lerp(baseCol[1], horCol[1], atmBlend * 0.7),
          lerp(baseCol[2], horCol[2], atmBlend * 0.7),
        ];

        // Map profile (REF_W) to canvas width
        const scaleX  = W / REF_W;

        // Build the mountain path
        ctx.beginPath();
        ctx.moveTo(0, H);

        for (let px = 0; px <= W; px++) {
          const srcX = clamp(px / scaleX, 0, REF_W - 1) | 0;
          const ph   = profile[srcX]; // 0..1 fraction of H
          const sy   = H * (1 - ph);
          if (px === 0) ctx.lineTo(0, sy);
          else ctx.lineTo(px, sy);
        }
        ctx.lineTo(W, H);
        ctx.closePath();

        // Vertical gradient: peak colour at top, base at bottom
        const minScreenY = profile.reduce((m, v) => Math.min(m, H * (1 - v)), H);
        const gr = ctx.createLinearGradient(0, minScreenY, 0, mountainBottom);
        gr.addColorStop(0, rgb(finalPeak));
        gr.addColorStop(1, rgb(finalBase));
        ctx.fillStyle = gr;
        ctx.fill();

        // ── Grass overlay on lower slopes (near/mid layers only) ──
        if (li >= 2) {
          const grassIntensity = (li - 2) / 3 * (0.4 + sv * 0.25);
          if (grassIntensity > 0.02) {
            ctx.save();
            ctx.clip(); // clip to mountain shape already drawn

            // Re-draw just the lower 40% of the mountain in grass tone
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let px = 0; px <= W; px++) {
              const srcX = clamp(px / scaleX, 0, REF_W - 1) | 0;
              const ph   = profile[srcX];
              // Grass starts at 60% of peak height
              const grassY = H * (1 - ph * 0.62);
              if (px === 0) ctx.lineTo(0, grassY);
              else ctx.lineTo(px, grassY);
            }
            ctx.lineTo(W, H); ctx.closePath();

            const grassBr  = 0.30 + sv * 0.20;
            const grassCol: [number, number, number] = [
              (22 + sv * 12) * grassBr,
              (48 + sv * 22) * grassBr,
              (18 + sv *  8) * grassBr,
            ];
            const gg2 = ctx.createLinearGradient(0, H * 0.5, 0, H);
            gg2.addColorStop(0,   rgb(grassCol, 0));
            gg2.addColorStop(0.3, rgb(grassCol, grassIntensity * 0.6));
            gg2.addColorStop(1,   rgb(grassCol, grassIntensity));
            ctx.fillStyle = gg2;
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
          }
        }

        // ── Snow caps REMOVED — dark theme, no white spots ────────

        // ── Soft mist in valleys between layers ───────────────────
        if (li < LAYER_DEF.length - 1) {
          const mistOpa = 0.08 + (1 - layerFrac) * 0.10;
          const mistGr  = ctx.createLinearGradient(0, H * 0.6, 0, H);
          mistGr.addColorStop(0, rgb(horCol, 0));
          mistGr.addColorStop(0.5, rgb(horCol, mistOpa));
          mistGr.addColorStop(1,   rgb(horCol, mistOpa * 1.4));
          ctx.fillStyle = mistGr;
          ctx.fillRect(0, 0, W, H);
        }
      });

      // ── Ground / valley floor ────────────────────────────────────
      const gndCol = pal(MT_PEAK[5], t);
      const gndGr  = ctx.createLinearGradient(0, H * 0.78, 0, H);
      gndGr.addColorStop(0, rgb(gndCol, 0.8));
      gndGr.addColorStop(1, rgb([gndCol[0]*0.4|0, gndCol[1]*0.4|0, gndCol[2]*0.5|0], 1));
      ctx.fillStyle = gndGr;
      ctx.fillRect(0, H * 0.78, W, H * 0.22);

      // ── Ground puddle ripples ────────────────────────────────────
      ctx.save();
      ctx.strokeStyle = "rgba(80,100,150,1)";
      ctx.lineWidth   = 1 * dpr;
      for (let i = 0; i < 12; i++) {
        const rx = ((elapsed * 0.03 + i * 173.1) % W);
        const ry = H * 0.90 + Math.sin(elapsed * 0.002 + i) * H * 0.025;
        const phase = (elapsed * 0.0015 + i * 0.7) % 1;
        const radius = phase * 8 * dpr;
        ctx.globalAlpha = 0.055 * (1 - phase);
        ctx.beginPath(); ctx.ellipse(rx, ry, radius * 2.5, radius * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // ── Lightning ────────────────────────────────────────────────
      if (elapsed > _nextBolt) {
        spawnBolt(elapsed);
        cbRef.current.onLightning?.();
      }

      _bolts.forEach((b, bi) => {
        b.life += dtMs;
        const prog  = b.life / b.dur;
        const alpha = prog < 0.15 ? prog / 0.15 : prog < 0.45 ? 1 : 1 - (prog - 0.45) / 0.55;

        if (alpha > 0.01) {
          // Screen flash
          if (prog < 0.1) {
            ctx.fillStyle = `rgba(210,225,255,${(prog / 0.1) * 0.07})`;
            ctx.fillRect(0, 0, W, H);
          }
          // Bolt glow
          ctx.save();
          ctx.strokeStyle = `rgba(180,200,255,${alpha * 0.3})`;
          ctx.lineWidth   = 5 * dpr;
          ctx.shadowColor = `rgba(160,190,255,${alpha})`;
          ctx.shadowBlur  = 18 * dpr;
          ctx.beginPath();
          b.segs.forEach(([sx, sy], i) => {
            const bx = sx / 100 * W, by = sy / 100 * H * 0.78;
            i === 0 ? ctx.moveTo(bx, by) : ctx.lineTo(bx, by);
          });
          ctx.stroke();
          // Core
          ctx.strokeStyle = `rgba(230,240,255,${alpha * 0.9})`;
          ctx.lineWidth   = 1.2 * dpr;
          ctx.shadowBlur  = 6 * dpr;
          ctx.stroke();
          ctx.restore();
        }
      });
      _bolts = _bolts.filter(b => b.life < b.dur);

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="absolute inset-0 w-full h-full"
      style={{ display: "block" }}
    />
  );
});
