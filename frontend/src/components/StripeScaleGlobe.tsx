"use client";

import { useEffect, useRef, useState } from "react";
import { Sun } from "lucide-react";

type MetricTabId = "archives" | "verbatim" | "bursts" | "commerce";
type AtmospherePreset = "saffron-dusk" | "kitchen-glow" | "midnight-clay" | "terracotta-dawn";

const METRIC_TABS: {
  id: MetricTabId;
  value: string;
  label: string;
  detail: string;
}[] = [
  {
    id: "archives",
    value: "12+",
    label: "Regional winter archives live",
    detail: "Drag to spin the 3D India kitchen globe",
  },
  {
    id: "verbatim",
    value: "100%",
    label: "Verbatim 'thoda sa' preserved",
    detail: "Hover or drag to pulse the 3D spoken-cue starburst",
  },
  {
    id: "bursts",
    value: "4x",
    label: "Targeted keyframes per cue",
    detail: "Move pointer or drag to deflect the 3D starburst",
  },
  {
    id: "commerce",
    value: "3 Apps",
    label: "Quick-commerce basket split",
    detail: "Hover to focus Blinkit, Zepto & Instamart streams",
  },
];

interface AtmosphereTheme {
  label: string;
  coreRgb: string;
  midRgb: string;
  haloRgb: string;
  rayStartRgb: string;
  rayMidRgb: string;
  rayEndRgb: string;
  rayAltRgb: string;
  dot: string;
  dotBright: string;
  arc: string;
  accent2: string;
}

const ATMOSPHERES: Record<AtmospherePreset, AtmosphereTheme> = {
  "saffron-dusk": {
    label: "Saffron Dusk",
    coreRgb: "255, 166, 114",
    midRgb: "232, 132, 118",
    haloRgb: "162, 108, 228",
    rayStartRgb: "255, 184, 136",
    rayMidRgb: "234, 136, 178",
    rayEndRgb: "194, 146, 255",
    rayAltRgb: "255, 206, 158",
    dot: "#e8946d",
    dotBright: "#ffd9c2",
    arc: "#f0b35e",
    accent2: "#ffd9c2",
  },
  "kitchen-glow": {
    label: "Kitchen Glow",
    coreRgb: "255, 192, 102",
    midRgb: "240, 146, 94",
    haloRgb: "214, 112, 148",
    rayStartRgb: "255, 212, 138",
    rayMidRgb: "246, 166, 112",
    rayEndRgb: "255, 224, 172",
    rayAltRgb: "244, 142, 168",
    dot: "#f0b35e",
    dotBright: "#fff0cc",
    arc: "#e8946d",
    accent2: "#fff0cc",
  },
  "midnight-clay": {
    label: "Midnight Clay",
    coreRgb: "240, 179, 94",
    midRgb: "232, 148, 109",
    haloRgb: "162, 108, 228",
    rayStartRgb: "255, 214, 152",
    rayMidRgb: "232, 148, 109",
    rayEndRgb: "204, 182, 255",
    rayAltRgb: "245, 214, 172",
    dot: "#cbbba8",
    dotBright: "#f7efe5",
    arc: "#e8946d",
    accent2: "#f0b35e",
  },
  "terracotta-dawn": {
    label: "Terracotta Dawn",
    coreRgb: "248, 154, 116",
    midRgb: "224, 126, 138",
    haloRgb: "240, 179, 94",
    rayStartRgb: "255, 188, 148",
    rayMidRgb: "242, 146, 132",
    rayEndRgb: "255, 226, 196",
    rayAltRgb: "255, 210, 148",
    dot: "#f2a985",
    dotBright: "#fff5eb",
    arc: "#e8946d",
    accent2: "#f0b35e",
  },
};

const INDIA_NODES = [
  { name: "Delhi", lat: 0.5, lon: -0.02 },
  { name: "Amritsar", lat: 0.55, lon: -0.08 },
  { name: "Mumbai", lat: 0.33, lon: -0.14 },
  { name: "Jaipur", lat: 0.47, lon: -0.06 },
  { name: "Lucknow", lat: 0.47, lon: 0.06 },
  { name: "Pune", lat: 0.32, lon: -0.11 },
  { name: "Ahmedabad", lat: 0.4, lon: -0.15 },
  { name: "Kolkata", lat: 0.39, lon: 0.2 },
  { name: "Hyderabad", lat: 0.3, lon: 0.01 },
  { name: "Bengaluru", lat: 0.22, lon: -0.02 },
  { name: "Chennai", lat: 0.23, lon: 0.05 },
];

interface StarburstRay {
  ux: number;
  uy: number;
  uz: number;
  length: number;
  dotRadius: number;
  phase: number;
  altColor: boolean;
  brightness: number;
}

function createSeededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildStarburstRays(count: number): StarburstRay[] {
  const rand = createSeededRandom(20261217);
  const rays: StarburstRay[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    // Stratified Fibonacci upper-hemisphere distribution for clean radial dome density
    const t = (i + 0.5) / count;
    const uy = Math.pow(t, 0.84) * 0.985 + 0.015;
    const rHoriz = Math.sqrt(Math.max(0, 1 - uy * uy));
    const theta = i * goldenAngle + (rand() - 0.5) * 0.14;

    const ux = rHoriz * Math.cos(theta);
    const uz = rHoriz * Math.sin(theta);

    // Multi-shell length profile: dense inner crown, lush mid dome, tall outer hero filaments
    const tierRoll = rand();
    let length: number;
    if (tierRoll < 0.24) {
      length = 0.26 + rand() * 0.22;
    } else if (tierRoll < 0.68) {
      length = 0.48 + rand() * 0.28;
    } else {
      length = 0.76 + rand() * 0.23;
    }

    rays.push({
      ux,
      uy,
      uz,
      length,
      dotRadius: 0.95 + Math.pow(rand(), 1.4) * 1.25,
      phase: rand() * Math.PI * 2,
      altColor: rand() > 0.62,
      brightness: 0.7 + rand() * 0.3,
    });
  }

  return rays;
}

export function StripeScaleGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTab, setActiveTab] = useState<MetricTabId>("bursts");
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>("saffron-dusk");
  const [showLightMenu, setShowLightMenu] = useState(false);

  const pointerRef = useRef({
    nx: 0.5,
    ny: 0.5,
    targetNx: 0.5,
    targetNy: 0.5,
    hovering: false,
    dragging: false,
    lastX: 0,
    rotOffset: 0,
    targetRotOffset: 0,
    tiltX: 0.12,
    targetTiltX: 0.12,
    interactEnergy: 0,
    targetEnergy: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();
    let elapsed = 0;

    // 500 3D rays for the Stripe-style radial starburst dome
    const starburstRays = buildStarburstRays(500);

    // Dense 1,350-point Fibonacci sphere for the 3D India Kitchen Globe
    const numPoints = 1350;
    const spherePts: { lat: number; lon: number }[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2;
      spherePts.push({ lat: Math.asin(y), lon: golden * i });
    }

    const arcPairs: [number, number][] = [
      [0, 2],
      [1, 7],
      [3, 9],
      [4, 10],
      [6, 8],
      [5, 7],
      [0, 10],
      [2, 7],
    ];

    function project3D(
      lat: number,
      lon: number,
      rotY: number,
      tiltX: number,
      r: number,
      cx: number,
      cy: number,
    ) {
      const theta = lon + rotY;
      const x0 = r * Math.cos(lat) * Math.sin(theta);
      const y0 = -r * Math.sin(lat);
      const z0 = r * Math.cos(lat) * Math.cos(theta);
      const cosT = Math.cos(tiltX);
      const sinT = Math.sin(tiltX);
      return {
        x: cx + x0,
        y: cy + (y0 * cosT - z0 * sinT),
        z: y0 * sinT + z0 * cosT,
      };
    }

    function drawHorizonAura(
      w: number,
      h: number,
      theme: AtmosphereTheme,
      pState: typeof pointerRef.current,
    ) {
      const shiftX = (pState.nx - 0.5) * w * 0.08 * pState.interactEnergy;
      const ox = w * 0.5 + shiftX;
      const oy = h * 1.04;

      // Broad luminous outer atmospheric halo
      const haloR = Math.max(w * 0.62, h * 1.18);
      const haloGrad = ctx!.createRadialGradient(ox, oy, 10, w * 0.5, h * 0.96, haloR);
      haloGrad.addColorStop(0, `rgba(${theme.coreRgb}, 0.42)`);
      haloGrad.addColorStop(0.28, `rgba(${theme.midRgb}, 0.24)`);
      haloGrad.addColorStop(0.58, `rgba(${theme.haloRgb}, 0.14)`);
      haloGrad.addColorStop(0.84, `rgba(${theme.haloRgb}, 0.04)`);
      haloGrad.addColorStop(1, "rgba(27, 20, 16, 0)");
      ctx!.fillStyle = haloGrad;
      ctx!.fillRect(0, 0, w, h);

      // Focused warm solar heart at bottom center
      const coreR = Math.min(w * 0.34, h * 0.62);
      const coreGrad = ctx!.createRadialGradient(ox, h * 1.02, 2, ox, h * 1.02, coreR);
      coreGrad.addColorStop(0, `rgba(${theme.coreRgb}, 0.56)`);
      coreGrad.addColorStop(0.45, `rgba(${theme.midRgb}, 0.22)`);
      coreGrad.addColorStop(1, "rgba(27, 20, 16, 0)");
      ctx!.save();
      ctx!.globalCompositeOperation = "screen";
      ctx!.fillStyle = coreGrad;
      ctx!.fillRect(0, 0, w, h);

      // Razor-thin luminous horizon rim grounding the starburst
      const rimGrad = ctx!.createLinearGradient(w * 0.14, h, w * 0.86, h);
      rimGrad.addColorStop(0, "rgba(27, 20, 16, 0)");
      rimGrad.addColorStop(0.32, `rgba(${theme.haloRgb}, 0.28)`);
      rimGrad.addColorStop(0.5, `rgba(${theme.coreRgb}, 0.72)`);
      rimGrad.addColorStop(0.68, `rgba(${theme.haloRgb}, 0.28)`);
      rimGrad.addColorStop(1, "rgba(27, 20, 16, 0)");
      ctx!.strokeStyle = rimGrad;
      ctx!.lineWidth = 1.5;
      ctx!.beginPath();
      ctx!.moveTo(w * 0.14, h - 0.75);
      ctx!.lineTo(w * 0.86, h - 0.75);
      ctx!.stroke();
      ctx!.restore();
    }

    function drawStripeStarburst(
      w: number,
      h: number,
      theme: AtmosphereTheme,
      pState: typeof pointerRef.current,
      timeSec: number,
      acousticMode: boolean,
    ) {
      const originX = w * 0.5 + (pState.nx - 0.5) * 26 * pState.interactEnergy;
      const originY = h * 1.02;
      const rx = Math.min(w * 0.49, h * 1.32);
      const ry = h * 0.93;

      const rotY = pState.rotOffset + (prefersReducedMotion ? 0 : timeSec * 0.065);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const pitch = (pState.tiltX - 0.12) * 0.65;
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const mouseX = pState.nx * w;
      const mouseY = pState.ny * h;
      const perspDist = Math.max(w, h) * 1.15;

      const projected: {
        tx: number;
        ty: number;
        sx: number;
        sy: number;
        z: number;
        depthNorm: number;
        dotR: number;
        alpha: number;
        alt: boolean;
        hoverBoost: number;
      }[] = [];

      for (const ray of starburstRays) {
        // Rotate around Y axis
        const x1 = ray.ux * cosY + ray.uz * sinY;
        const z1 = -ray.ux * sinY + ray.uz * cosY;
        const y1 = ray.uy;

        // Subtle vertical pitch
        const y2 = y1 * cosP - z1 * sinP;
        const z2 = y1 * sinP + z1 * cosP;

        if (y2 < -0.02) continue;

        let lenFactor = ray.length;
        if (!prefersReducedMotion) {
          if (acousticMode) {
            // Verbatim mode: harmonic Hinglish cadence waves rippling across dome elevation
            const wave = Math.sin(ray.uy * 11 - timeSec * 2.4 + ray.phase * 0.35);
            lenFactor *= 0.86 + wave * 0.14;
          } else {
            // Bursts mode: calm, organic breathing along each filament
            lenFactor *= 0.97 + Math.sin(timeSec * 0.9 + ray.phase) * 0.03;
          }
        }

        const pz = z2 * lenFactor;
        const scale = perspDist / (perspDist - pz * rx * 0.42);
        let tx = originX + x1 * lenFactor * rx * scale;
        let ty = originY - y2 * lenFactor * ry * scale;

        // Subtle spotlight deflection & lengthening near pointer
        let hoverBoost = 0;
        if (pState.interactEnergy > 0.01) {
          const dx = tx - mouseX;
          const dy = ty - mouseY;
          const dist = Math.hypot(dx, dy);
          const influenceR = 160;
          if (dist < influenceR) {
            const falloff = Math.pow(1 - dist / influenceR, 2) * pState.interactEnergy;
            hoverBoost = falloff;
            const outDx = tx - originX;
            const outDy = ty - originY;
            const outLen = Math.max(Math.hypot(outDx, outDy), 1);
            tx += (outDx / outLen) * falloff * 22 + (dx / Math.max(dist, 1)) * falloff * 14;
            ty += (outDy / outLen) * falloff * 22 + (dy / Math.max(dist, 1)) * falloff * 14;
          }
        }

        if (ty < 4 || tx < -20 || tx > w + 20) continue;

        const depthNorm = Math.max(0, Math.min(1, (z2 + 1) * 0.5));
        const alpha = (0.22 + depthNorm * 0.68) * ray.brightness;
        const dotR = ray.dotRadius * (0.68 + depthNorm * 0.52) * scale + hoverBoost * 0.85;

        // Slight inner radius offset keeps bottom core luminous without muddying lines
        const innerOffset = 0.04;
        const sx = originX + (tx - originX) * innerOffset;
        const sy = originY + (ty - originY) * innerOffset;

        projected.push({
          tx,
          ty,
          sx,
          sy,
          z: z2,
          depthNorm,
          dotR,
          alpha,
          alt: ray.altColor,
          hoverBoost,
        });
      }

      // Painter's algorithm: far filaments first, crisp foreground filaments on top
      projected.sort((a, b) => a.z - b.z);

      for (const p of projected) {
        const endRgb = p.alt ? theme.rayAltRgb : theme.rayEndRgb;
        const grad = ctx!.createLinearGradient(p.sx, p.sy, p.tx, p.ty);
        grad.addColorStop(0, `rgba(${theme.rayStartRgb}, ${(p.alpha * 0.1).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(${theme.rayMidRgb}, ${(p.alpha * 0.44).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${endRgb}, ${Math.min(0.95, p.alpha * 0.88 + p.hoverBoost * 0.2).toFixed(3)})`);

        ctx!.strokeStyle = grad;
        ctx!.lineWidth = p.depthNorm > 0.68 ? 0.95 : 0.65;
        ctx!.beginPath();
        ctx!.moveTo(p.sx, p.sy);
        ctx!.lineTo(p.tx, p.ty);
        ctx!.stroke();

        // Soft halo on bright foreground tips
        if (p.depthNorm > 0.62 || p.hoverBoost > 0.15) {
          ctx!.fillStyle = `rgba(${endRgb}, ${(p.alpha * 0.18 + p.hoverBoost * 0.2).toFixed(3)})`;
          ctx!.beginPath();
          ctx!.arc(p.tx, p.ty, p.dotR * 2.5, 0, Math.PI * 2);
          ctx!.fill();
        }

        // Razor-sharp glowing dot at ray tip
        ctx!.fillStyle = `rgba(${endRgb}, ${Math.min(1, p.alpha * 1.1 + p.hoverBoost * 0.25).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(p.tx, p.ty, p.dotR, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function drawIndiaGlobe(
      w: number,
      h: number,
      theme: AtmosphereTheme,
      pState: typeof pointerRef.current,
      timeSec: number,
    ) {
      const radius = Math.min(w * 0.3, h * 0.82);
      const cx = w * 0.5;
      const cy = h * 0.9;
      const rot = pState.rotOffset + (prefersReducedMotion ? 0 : timeSec * 0.08);

      for (const pt of spherePts) {
        const p = project3D(pt.lat, pt.lon, rot, pState.tiltX, radius, cx, cy);
        if (p.z < -radius * 0.08 || p.y > h + 4) continue;
        const depth = (p.z + radius) / (2 * radius);
        ctx!.globalAlpha = 0.15 + depth * 0.78;
        ctx!.fillStyle = p.z > radius * 0.55 ? theme.dotBright : theme.dot;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.z > 0 ? 1.55 : 1.0, 0, Math.PI * 2);
        ctx!.fill();
      }

      for (let aIdx = 0; aIdx < arcPairs.length; aIdx++) {
        const [i1, i2] = arcPairs[aIdx];
        const c1 = INDIA_NODES[i1];
        const c2 = INDIA_NODES[i2];
        const steps = 28;
        ctx!.globalAlpha = 0.82;
        ctx!.strokeStyle = aIdx % 2 === 0 ? theme.arc : theme.accent2;
        ctx!.lineWidth = 1.6;
        ctx!.beginPath();
        let started = false;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const lat = c1.lat + (c2.lat - c1.lat) * t;
          const lon = c1.lon + (c2.lon - c1.lon) * t;
          const lift = Math.sin(t * Math.PI) * radius * 0.28;
          const p = project3D(lat, lon, rot, pState.tiltX, radius + lift, cx, cy);
          if (p.z > -radius * 0.05 && p.y <= h) {
            if (!started) {
              ctx!.moveTo(p.x, p.y);
              started = true;
            } else {
              ctx!.lineTo(p.x, p.y);
            }
          }
        }
        ctx!.stroke();
      }

      for (const city of INDIA_NODES) {
        const cp = project3D(city.lat, city.lon, rot, pState.tiltX, radius * 1.01, cx, cy);
        if (cp.z > 0 && cp.y <= h) {
          ctx!.globalAlpha = 0.26;
          ctx!.fillStyle = theme.accent2;
          ctx!.beginPath();
          ctx!.arc(cp.x, cp.y, 6.5, 0, Math.PI * 2);
          ctx!.fill();

          ctx!.globalAlpha = 0.96;
          ctx!.beginPath();
          ctx!.arc(cp.x, cp.y, 2.8, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;
    }

    function drawCommerceFountain(
      w: number,
      h: number,
      theme: AtmosphereTheme,
      pState: typeof pointerRef.current,
      timeSec: number,
    ) {
      const originX = w * 0.5 + (pState.nx - 0.5) * 20 * pState.interactEnergy;
      const originY = h * 1.02;
      const hubs = [
        { label: "Blinkit", x: w * 0.22, y: h * 0.34, rgb: theme.rayAltRgb },
        { label: "Zepto", x: w * 0.5, y: h * 0.24, rgb: theme.rayEndRgb },
        { label: "Instamart", x: w * 0.78, y: h * 0.34, rgb: theme.rayStartRgb },
      ];

      hubs.forEach((hub, hIdx) => {
        const strands = 26;
        for (let s = 0; s < strands; s++) {
          const frac = (s / (strands - 1)) - 0.5;
          const spreadX = frac * w * 0.16;
          const cp1x = originX + (hub.x - originX) * 0.32 + spreadX * 1.25;
          const cp1y = originY - h * 0.38;
          const cp2x = hub.x + spreadX * 0.42;
          const cp2y = hub.y + h * 0.22;

          const grad = ctx!.createLinearGradient(originX, originY, hub.x, hub.y);
          grad.addColorStop(0, `rgba(${theme.rayStartRgb}, 0.08)`);
          grad.addColorStop(0.55, `rgba(${hub.rgb}, 0.35)`);
          grad.addColorStop(1, `rgba(${hub.rgb}, 0.72)`);

          ctx!.strokeStyle = grad;
          ctx!.lineWidth = s % 4 === 0 ? 1.05 : 0.65;
          ctx!.beginPath();
          ctx!.moveTo(originX, originY);
          ctx!.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, hub.x, hub.y);
          ctx!.stroke();

          if (!prefersReducedMotion && s % 3 === 0) {
            const t = ((timeSec * 0.28 + s * 0.11 + hIdx * 0.33) % 1);
            const u = 1 - t;
            const px =
              u * u * u * originX +
              3 * u * u * t * cp1x +
              3 * u * t * t * cp2x +
              t * t * t * hub.x;
            const py =
              u * u * u * originY +
              3 * u * u * t * cp1y +
              3 * u * t * t * cp2y +
              t * t * t * hub.y;

            ctx!.fillStyle = `rgba(${hub.rgb}, ${(Math.sin(t * Math.PI) * 0.9).toFixed(3)})`;
            ctx!.beginPath();
            ctx!.arc(px, py, 1.65, 0, Math.PI * 2);
            ctx!.fill();
          }
        }

        // Hub glow & node
        const hubGlow = ctx!.createRadialGradient(hub.x, hub.y, 2, hub.x, hub.y, 28);
        hubGlow.addColorStop(0, `rgba(${hub.rgb}, 0.55)`);
        hubGlow.addColorStop(1, "rgba(27, 20, 16, 0)");
        ctx!.fillStyle = hubGlow;
        ctx!.beginPath();
        ctx!.arc(hub.x, hub.y, 28, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.fillStyle = `rgb(${hub.rgb})`;
        ctx!.beginPath();
        ctx!.arc(hub.x, hub.y, 3.6, 0, Math.PI * 2);
        ctx!.fill();

        ctx!.font = "600 12px system-ui, -apple-system, sans-serif";
        ctx!.textAlign = "center";
        ctx!.fillStyle = "rgba(247, 239, 229, 0.88)";
        ctx!.fillText(hub.label, hub.x, hub.y - 14);
      });
    }

    function render(now: number) {
      if (!canvas || !ctx) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0 && (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr))) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const pState = pointerRef.current;
      const theme = ATMOSPHERES[atmosphere];

      pState.nx += (pState.targetNx - pState.nx) * 0.11;
      pState.ny += (pState.targetNy - pState.ny) * 0.11;
      pState.tiltX += (pState.targetTiltX - pState.tiltX) * 0.11;
      pState.rotOffset += (pState.targetRotOffset - pState.rotOffset) * 0.11;
      pState.interactEnergy += (pState.targetEnergy - pState.interactEnergy) * 0.09;

      drawHorizonAura(w, h, theme, pState);

      if (activeTab === "bursts" || activeTab === "verbatim") {
        drawStripeStarburst(w, h, theme, pState, elapsed, activeTab === "verbatim");
      } else if (activeTab === "archives") {
        drawIndiaGlobe(w, h, theme, pState, elapsed);
      } else {
        drawCommerceFountain(w, h, theme, pState, elapsed);
      }

      if (isVisible && !prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isVisible = entry ? entry.isIntersecting : true;
              if (isVisible && !rafId && !prefersReducedMotion) {
                lastTime = performance.now();
                rafId = window.requestAnimationFrame(render);
              }
            },
            { threshold: 0.05 },
          )
        : null;

    observer?.observe(canvas);

    function ensureAnimating() {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    }

    (canvas as HTMLCanvasElement & { _wake?: () => void })._wake = ensureAnimating;
    rafId = window.requestAnimationFrame(render);

    return () => {
      observer?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeTab, atmosphere]);

  function wakeCanvas() {
    const c = canvasRef.current as (HTMLCanvasElement & { _wake?: () => void }) | null;
    c?._wake?.();
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const p = pointerRef.current;
    p.dragging = true;
    p.hovering = true;
    p.targetEnergy = 1;
    p.lastX = e.clientX;
    p.targetNx = (e.clientX - rect.left) / rect.width;
    p.targetNy = (e.clientY - rect.top) / rect.height;
    e.currentTarget.setPointerCapture(e.pointerId);
    wakeCanvas();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const p = pointerRef.current;
    p.hovering = true;
    p.targetEnergy = 1;
    p.targetNx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    p.targetNy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    p.targetTiltX = 0.12 + (p.targetNy - 0.5) * 0.4;

    if (p.dragging) {
      const dx = e.clientX - p.lastX;
      p.targetRotOffset += dx * 0.008;
      p.lastX = e.clientX;
    }
    wakeCanvas();
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    pointerRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    wakeCanvas();
  }

  function handlePointerLeave() {
    const p = pointerRef.current;
    p.hovering = false;
    p.dragging = false;
    p.targetEnergy = 0;
    p.targetNx = 0.5;
    p.targetNy = 0.5;
    p.targetTiltX = 0.12;
    wakeCanvas();
  }

  const activeInfo = METRIC_TABS.find((t) => t.id === activeTab) ?? METRIC_TABS[0];

  return (
    <section className="stripe-rail-section globe-section" aria-label="Scale and kitchen coverage">
      <div className="globe-header">
        <div>
          <span className="eyebrow">SCALE OF INDIAN HOME KITCHENS</span>
          <h2 className="two-tone-heading">
            The living archive of winter cooking.{" "}
            <span>Interactive 3D kitchen scale across India.</span>
          </h2>
        </div>

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => setShowLightMenu((v) => !v)}
            aria-expanded={showLightMenu}
          >
            <Sun size={14} aria-hidden="true" />
            {ATMOSPHERES[atmosphere].label}
          </button>
          {showLightMenu && (
            <div className="atmosphere-menu" role="menu">
              {(Object.keys(ATMOSPHERES) as AtmospherePreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="menuitem"
                  className={`atmosphere-item ${atmosphere === key ? "active" : ""}`}
                  onClick={() => {
                    setAtmosphere(key);
                    setShowLightMenu(false);
                  }}
                >
                  {ATMOSPHERES[key].label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4-column Stripe-style metric tab strip */}
      <div className="metric-tab-grid" role="tablist" aria-label="Platform scale metrics">
        {METRIC_TABS.map((tab) => {
          const isSelected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`metric-tab ${isSelected ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="metric-value">{tab.value}</span>
              <span className="metric-label">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="globe-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="globe-canvas interactive-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
        />
        <div className="globe-caption-pill">{activeInfo.detail}</div>
      </div>
    </section>
  );
}
