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
    detail: "Drag or hover to spin the 3D India kitchen globe & arcs",
  },
  {
    id: "verbatim",
    value: "100%",
    label: "Verbatim 'thoda sa' preserved",
    detail: "Touch or move pointer to ripple the 3D spoken-cue wave",
  },
  {
    id: "bursts",
    value: "4x",
    label: "Targeted keyframes per cue",
    detail: "Stripe-style 3D needle-wave — hover or drag to bend the ribbon",
  },
  {
    id: "commerce",
    value: "3 Apps",
    label: "Quick-commerce basket split",
    detail: "Interactive 3D particle streams converging across Blinkit, Zepto & Instamart",
  },
];

const ATMOSPHERES: Record<
  AtmospherePreset,
  {
    label: string;
    horizon: string;
    midGlow: string;
    dot: string;
    dotBright: string;
    arc: string;
    accent2: string;
  }
> = {
  "saffron-dusk": {
    label: "Saffron Dusk",
    horizon: "rgba(232, 148, 109, 0.36)",
    midGlow: "rgba(240, 179, 94, 0.16)",
    dot: "#e8946d",
    dotBright: "#ffd2b8",
    arc: "#f0b35e",
    accent2: "#69c291",
  },
  "kitchen-glow": {
    label: "Kitchen Glow",
    horizon: "rgba(240, 179, 94, 0.38)",
    midGlow: "rgba(232, 148, 109, 0.18)",
    dot: "#f0b35e",
    dotBright: "#fff0cc",
    arc: "#e8946d",
    accent2: "#69c291",
  },
  "midnight-clay": {
    label: "Midnight Clay",
    horizon: "rgba(105, 194, 145, 0.28)",
    midGlow: "rgba(232, 148, 109, 0.14)",
    dot: "#cbbba8",
    dotBright: "#f7efe5",
    arc: "#69c291",
    accent2: "#f0b35e",
  },
  "terracotta-dawn": {
    label: "Terracotta Dawn",
    horizon: "rgba(232, 148, 109, 0.42)",
    midGlow: "rgba(105, 194, 145, 0.15)",
    dot: "#f2a985",
    dotBright: "#fff5eb",
    arc: "#69c291",
    accent2: "#f0b35e",
  },
};

// Indian cities in radians relative to center India so arcs face front cleanly
const INDIA_NODES = [
  { name: "Delhi", lat: 0.50, lon: -0.02 },
  { name: "Amritsar", lat: 0.55, lon: -0.08 },
  { name: "Mumbai", lat: 0.33, lon: -0.14 },
  { name: "Jaipur", lat: 0.47, lon: -0.06 },
  { name: "Lucknow", lat: 0.47, lon: 0.06 },
  { name: "Pune", lat: 0.32, lon: -0.11 },
  { name: "Ahmedabad", lat: 0.40, lon: -0.15 },
  { name: "Kolkata", lat: 0.39, lon: 0.20 },
  { name: "Hyderabad", lat: 0.30, lon: 0.01 },
  { name: "Bengaluru", lat: 0.22, lon: -0.02 },
  { name: "Chennai", lat: 0.23, lon: 0.05 },
];

export function StripeScaleGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTab, setActiveTab] = useState<MetricTabId>("bursts");
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>("saffron-dusk");
  const [showLightMenu, setShowLightMenu] = useState(false);

  // Interactive pointer / drag state (smooth spring physics)
  const pointerRef = useRef({
    nx: 0.5, // normalized 0..1 inside canvas
    ny: 0.5,
    hovering: false,
    dragging: false,
    lastX: 0,
    lastY: 0,
    rotOffset: 0,
    rotVelocity: 0.0035,
    tiltX: 0.18,
    targetTiltX: 0.18,
    rippleStrength: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let time = 0;

    // Dense 1,350-point Fibonacci sphere for crisp, sharp Stripe-style globe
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

      // Apply pitch tilt around X axis
      const cosT = Math.cos(tiltX);
      const sinT = Math.sin(tiltX);
      const y1 = y0 * cosT - z0 * sinT;
      const z1 = y0 * sinT + z0 * cosT;
      return { x: cx + x0, y: cy + y1, z: z1 };
    }

    function render() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const pState = pointerRef.current;
      const theme = ATMOSPHERES[atmosphere];

      // Spring-ease tilt and rotational velocity back smoothly
      pState.tiltX += (pState.targetTiltX - pState.tiltX) * 0.08;
      if (!pState.dragging && !reducedMotion) {
        pState.rotOffset += pState.rotVelocity;
        pState.rotVelocity += (0.0032 - pState.rotVelocity) * 0.04;
      }
      pState.rippleStrength *= 0.94;

      // Crisp bottom-up warm horizon glow (matching Stripe's sunset band!)
      const horizonGrad = ctx.createRadialGradient(
        w * pState.nx,
        h * 1.05,
        10,
        w * 0.5,
        h * 1.02,
        Math.max(w * 0.65, h * 1.15),
      );
      horizonGrad.addColorStop(0, theme.horizon);
      horizonGrad.addColorStop(0.55, theme.midGlow);
      horizonGrad.addColorStop(1, "rgba(27, 20, 16, 0)");
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, 0, w, h);

      if (activeTab === "bursts" || activeTab === "verbatim") {
        // ============================================================
        // STRIPE SCREENSHOT 2: 3D Sweeping Needle-Wave Topographic Ribbon
        // Interactive: ripples & bends dynamically toward pointer/touch!
        // ============================================================
        const numRibbons = activeTab === "bursts" ? 3 : 2;
        const cols = 104;
        const pxMouse = pState.nx * w;
        const pyMouse = pState.ny * h;

        for (let rIdx = numRibbons - 1; rIdx >= 0; rIdx--) {
          const depthFactor = 1 - rIdx * 0.24; // front ribbon brightest & tallest
          const baseY = h * (0.64 - rIdx * 0.19);
          const ampX = w * (0.31 - rIdx * 0.05);
          const ampY = h * (0.11 - rIdx * 0.018);

          for (let i = 0; i < cols; i++) {
            const u = i / (cols - 1);
            // Sweeping 3D perspective S-ribbon path across width
            const phase = u * Math.PI * 1.85 + time * (0.85 + rIdx * 0.2) + pState.rotOffset * 1.5;
            const xBase = w * 0.5 + Math.sin(phase + rIdx * 1.15) * ampX;
            const zDepth = Math.cos(phase + rIdx * 1.15); // -1 back .. +1 front
            let yTop = baseY + zDepth * ampY + Math.sin(u * 6 + time * 1.4) * 8;

            // Touch / mouse interactive wave deflection
            const dx = xBase - pxMouse;
            const dy = yTop - pyMouse;
            const dist = Math.hypot(dx, dy);
            const influenceRadius = 175;
            if (dist < influenceRadius && (pState.hovering || pState.dragging || pState.rippleStrength > 0.02)) {
              const force = Math.pow(1 - dist / influenceRadius, 2);
              const boost = pState.dragging ? 44 : 28;
              yTop -= force * (boost + pState.rippleStrength * 24) * Math.cos(dist * 0.04 - time * 4);
            }

            const alpha = Math.max(0.14, (0.32 + (zDepth + 1) * 0.34) * depthFactor);
            const lineGrad = ctx.createLinearGradient(xBase, yTop, xBase, h);
            lineGrad.addColorStop(0, theme.dot);
            lineGrad.addColorStop(1, "rgba(27, 20, 16, 0.02)");

            // Vertical hairline needle down to horizon
            ctx.globalAlpha = alpha * 0.65;
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = zDepth > 0 ? 1.15 : 0.85;
            ctx.beginPath();
            ctx.moveTo(xBase, yTop);
            ctx.lineTo(xBase, h);
            ctx.stroke();

            // Crisp glowing top dot
            ctx.globalAlpha = Math.min(1, alpha * 1.25);
            ctx.fillStyle = zDepth > 0.35 ? theme.dotBright : rIdx === 0 ? theme.dot : theme.arc;
            const radius = zDepth > 0.2 ? 2.4 : 1.65;
            ctx.beginPath();
            ctx.arc(xBase, yTop, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      } else if (activeTab === "archives") {
        // ============================================================
        // CRISP 1,350-DOT 3D ROTATING GLOBE + ANIMATED TRAVELING CITY ARCS
        // Drag/touch to spin in 3D + hover to tilt!
        // ============================================================
        const radius = Math.min(w * 0.34, h * 0.78);
        const cx = w * 0.5;
        const cy = h * 0.88;

        // Crisp subtle rim halo around sphere
        const rimGrad = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, radius * 1.08);
        rimGrad.addColorStop(0, "rgba(27, 20, 16, 0)");
        rimGrad.addColorStop(0.75, theme.horizon);
        rimGrad.addColorStop(1, "rgba(27, 20, 16, 0)");
        ctx.fillStyle = rimGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.08, 0, Math.PI * 2);
        ctx.fill();

        // Sharp surface dots
        for (const pt of spherePts) {
          const p = project3D(pt.lat, pt.lon, pState.rotOffset, pState.tiltX, radius, cx, cy);
          if (p.z < -radius * 0.1 || p.y > h + 4) continue;
          const depth = (p.z + radius) / (2 * radius);
          ctx.globalAlpha = 0.15 + depth * 0.75;
          ctx.fillStyle = p.z > radius * 0.55 ? theme.dotBright : theme.dot;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.z > 0 ? 1.55 : 1.05, 0, Math.PI * 2);
          ctx.fill();
        }

        // Animated regional India arcs with moving glowing light pulse
        for (let aIdx = 0; aIdx < arcPairs.length; aIdx++) {
          const [i1, i2] = arcPairs[aIdx];
          const c1 = INDIA_NODES[i1];
          const c2 = INDIA_NODES[i2];
          const steps = 28;
          const arcPts: { x: number; y: number; z: number }[] = [];
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const lat = c1.lat + (c2.lat - c1.lat) * t;
            const lon = c1.lon + (c2.lon - c1.lon) * t;
            const lift = Math.sin(t * Math.PI) * radius * 0.28;
            arcPts.push(project3D(lat, lon, pState.rotOffset, pState.tiltX, radius + lift, cx, cy));
          }

          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = aIdx % 2 === 0 ? theme.arc : theme.accent2;
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          let started = false;
          for (const ap of arcPts) {
            if (ap.z > -radius * 0.05 && ap.y <= h) {
              if (!started) {
                ctx.moveTo(ap.x, ap.y);
                started = true;
              } else {
                ctx.lineTo(ap.x, ap.y);
              }
            }
          }
          ctx.stroke();

          // Traveling pulse bead along each arc
          const pulsePos = Math.floor(((time * 0.45 + aIdx * 0.17) % 1) * steps);
          const bead = arcPts[pulsePos];
          if (bead && bead.z > 0 && bead.y <= h) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = "#fff7ec";
            ctx.beginPath();
            ctx.arc(bead.x, bead.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Glowing India city pins
        for (const city of INDIA_NODES) {
          const cp = project3D(city.lat, city.lon, pState.rotOffset, pState.tiltX, radius * 1.01, cx, cy);
          if (cp.z > 0 && cp.y <= h) {
            ctx.globalAlpha = 0.95;
            ctx.fillStyle = theme.accent2;
            ctx.beginPath();
            ctx.arc(cp.x, cp.y, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      } else {
        // ============================================================
        // 3 APPS COMMERCE: Flowing 3D Convergence Streams (Blinkit/Zepto/Instamart)
        // ============================================================
        const streams = 14;
        const cols = 64;
        const targetX = w * (0.68 + (pState.nx - 0.5) * 0.14);
        const targetY = h * (0.48 + (pState.ny - 0.5) * 0.16);

        for (let s = 0; s < streams; s++) {
          const startY = ((s + 0.5) / streams) * h * 0.86 + h * 0.07;
          ctx.strokeStyle = s % 3 === 0 ? theme.accent2 : s % 3 === 1 ? theme.arc : theme.dot;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const x = u * w;
            const pull = Math.exp(-Math.pow((x - targetX) / (w * 0.24), 2));
            const y =
              startY * (1 - pull * 0.72) +
              targetY * (pull * 0.72) +
              Math.sin(u * 9 + time * 1.6 + s * 0.6) * (10 * (1 - pull * 0.6));
            if (c === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Flowing particle bead on each stream
          const uBead = (time * 0.28 + s * 0.13) % 1;
          const bx = uBead * w;
          const pullB = Math.exp(-Math.pow((bx - targetX) / (w * 0.24), 2));
          const by =
            startY * (1 - pullB * 0.72) +
            targetY * (pullB * 0.72) +
            Math.sin(uBead * 9 + time * 1.6 + s * 0.6) * (10 * (1 - pullB * 0.6));
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = theme.dotBright;
          ctx.beginPath();
          ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (!reducedMotion) {
        time += 0.022;
        rafId = window.requestAnimationFrame(render);
      }
    }

    render();
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTab, atmosphere]);

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const p = pointerRef.current;
    p.dragging = true;
    p.lastX = e.clientX;
    p.lastY = e.clientY;
    p.nx = (e.clientX - rect.left) / rect.width;
    p.ny = (e.clientY - rect.top) / rect.height;
    p.rippleStrength = 1;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const p = pointerRef.current;
    p.hovering = true;
    p.nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    p.ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    p.targetTiltX = 0.08 + (p.ny - 0.5) * 0.55;

    if (p.dragging) {
      const dx = e.clientX - p.lastX;
      p.rotOffset += dx * 0.008;
      p.rotVelocity = dx * 0.004;
      p.lastX = e.clientX;
      p.lastY = e.clientY;
      p.rippleStrength = 1;
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    pointerRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  const activeInfo = METRIC_TABS.find((t) => t.id === activeTab) ?? METRIC_TABS[0];

  return (
    <section className="stripe-rail-section globe-section" aria-label="Scale and kitchen coverage">
      <div className="globe-header">
        <div>
          <span className="eyebrow">SCALE OF INDIAN HOME KITCHENS</span>
          <h2 className="two-tone-heading">
            The living archive of winter cooking.{" "}
            <span>Touch, drag, or switch tabs to morph the 3D canvas live.</span>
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
          onPointerLeave={() => {
            pointerRef.current.hovering = false;
            pointerRef.current.dragging = false;
            pointerRef.current.targetTiltX = 0.18;
          }}
        />
        <div className="globe-caption-pill">{activeInfo.detail}</div>
      </div>
    </section>
  );
}
