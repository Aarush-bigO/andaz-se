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
    detail: "Delhi to Chennai kitchen arcs mapped across India",
  },
  {
    id: "verbatim",
    value: "100%",
    label: "Verbatim 'thoda sa' preserved",
    detail: "Zero invented grams — spoken Hinglish anchored to video",
  },
  {
    id: "bursts",
    value: "4x",
    label: "Targeted keyframes per cue",
    detail: "ffmpeg bursts [t - 1.5s .. t + 3s] around every gesture",
  },
  {
    id: "commerce",
    value: "3 Apps",
    label: "Quick-commerce basket split",
    detail: "Live unit-price & delivery threshold math (Blinkit, Zepto, Instamart)",
  },
];

const ATMOSPHERES: Record<
  AtmospherePreset,
  { label: string; core: string; halo: string; dot: string; arc: string; spike: string }
> = {
  "saffron-dusk": {
    label: "Saffron Dusk",
    core: "rgba(232, 148, 109, 0.22)",
    halo: "rgba(240, 179, 94, 0.34)",
    dot: "#e8946d",
    arc: "#f0b35e",
    spike: "#69c291",
  },
  "kitchen-glow": {
    label: "Kitchen Glow",
    core: "rgba(240, 179, 94, 0.24)",
    halo: "rgba(232, 148, 109, 0.36)",
    dot: "#f0b35e",
    arc: "#f7efe5",
    spike: "#e8946d",
  },
  "midnight-clay": {
    label: "Midnight Clay",
    core: "rgba(105, 194, 145, 0.16)",
    halo: "rgba(232, 148, 109, 0.28)",
    dot: "#cbbba8",
    arc: "#69c291",
    spike: "#f0b35e",
  },
  "terracotta-dawn": {
    label: "Terracotta Dawn",
    core: "rgba(232, 148, 109, 0.28)",
    halo: "rgba(105, 194, 145, 0.24)",
    dot: "#f2a985",
    arc: "#69c291",
    spike: "#f0b35e",
  },
};

export function StripeScaleGlobe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeTab, setActiveTab] = useState<MetricTabId>("archives");
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>("saffron-dusk");
  const [showLightMenu, setShowLightMenu] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let angle = 0.4;

    // Precompute fibonacci sphere points
    const numPoints = 360;
    const points: { lat: number; lon: number }[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2;
      const lat = Math.asin(y);
      const lon = goldenAngle * i;
      points.push({ lat, lon });
    }

    // 12 regional hub pairs for orbital arcs
    const arcs = [
      { lat1: 0.48, lon1: 1.34, lat2: 0.33, lon2: 1.27 }, // Delhi -> Mumbai
      { lat1: 0.54, lon1: 1.30, lat2: 0.39, lon2: 1.54 }, // Amritsar -> Kolkata
      { lat1: 0.46, lon1: 1.32, lat2: 0.22, lon2: 1.35 }, // Jaipur -> Bengaluru
      { lat1: 0.47, lon1: 1.41, lat2: 0.23, lon2: 1.40 }, // Lucknow -> Chennai
      { lat1: 0.40, lon1: 1.26, lat2: 0.30, lon2: 1.37 }, // Ahmedabad -> Hyderabad
      { lat1: 0.32, lon1: 1.29, lat2: 0.53, lon2: 1.34 }, // Pune -> Chandigarh
    ];

    function project(lat: number, lon: number, rot: number, r: number, cx: number, cy: number) {
      const theta = lon + rot;
      const x = r * Math.cos(lat) * Math.sin(theta);
      const y = -r * Math.sin(lat);
      const z = r * Math.cos(lat) * Math.cos(theta);
      return { x: cx + x, y: cy + y, z };
    }

    function drawFrame() {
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

      const theme = ATMOSPHERES[atmosphere];
      // Position hemisphere rising cleanly from bottom edge
      const radius = Math.min(w * 0.42, h * 1.15);
      const cx = w / 2;
      const cy = h * 0.92;

      // Atmospheric halo
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 1.28);
      grad.addColorStop(0, theme.core);
      grad.addColorStop(0.65, theme.halo);
      grad.addColorStop(1, "rgba(27, 20, 16, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Dotted globe surface
      for (const pt of points) {
        const p = project(pt.lat, pt.lon, angle, radius, cx, cy);
        if (p.z < -radius * 0.15 || p.y > h + 8) continue;
        const depthAlpha = Math.max(0.12, (p.z + radius) / (2 * radius));
        ctx.globalAlpha = depthAlpha * 0.85;
        ctx.fillStyle = theme.dot;
        const sz = activeTab === "verbatim" ? 2.1 : 1.7;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
        ctx.fill();

        // Tab-specific morph: radial spikes for burst frames
        if (activeTab === "bursts" && p.z > radius * 0.35 && Math.abs(pt.lat) < 0.7) {
          const spikeLen = 14 + Math.sin(pt.lon * 7 + angle * 3) * 8;
          const pOut = project(pt.lat, pt.lon, angle, radius + spikeLen, cx, cy);
          ctx.strokeStyle = theme.spike;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pOut.x, pOut.y);
          ctx.stroke();
        }
      }

      // Tab-specific morph: orbiting latitude/trade rings & city arcs
      ctx.globalAlpha = 0.85;
      if (activeTab === "archives" || activeTab === "commerce") {
        const activeArcs = activeTab === "commerce" ? arcs.slice(0, 3) : arcs;
        for (let idx = 0; idx < activeArcs.length; idx++) {
          const a = activeArcs[idx];
          const steps = 24;
          ctx.strokeStyle = idx % 2 === 0 ? theme.arc : theme.spike;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          let started = false;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const lat = a.lat1 + (a.lat2 - a.lat1) * t;
            const lon = a.lon1 + (a.lon2 - a.lon1) * t;
            const lift = Math.sin(t * Math.PI) * radius * 0.22;
            const p = project(lat, lon, angle, radius + lift, cx, cy);
            if (p.z > -radius * 0.1) {
              if (!started) {
                ctx.moveTo(p.x, p.y);
                started = true;
              } else {
                ctx.lineTo(p.x, p.y);
              }
            }
          }
          ctx.stroke();
        }
      }

      if (activeTab === "verbatim") {
        for (let ring = -1; ring <= 1; ring++) {
          ctx.strokeStyle = ring === 0 ? theme.arc : theme.dot;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          for (let s = 0; s <= 48; s++) {
            const lon = (s / 48) * Math.PI * 2;
            const p = project(ring * 0.28, lon, angle * (ring === 0 ? 1.5 : 1), radius * 1.12, cx, cy);
            if (s === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        angle += 0.0045;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();
    return () => window.cancelAnimationFrame(rafId);
  }, [activeTab, atmosphere]);

  const activeInfo = METRIC_TABS.find((t) => t.id === activeTab) ?? METRIC_TABS[0];

  return (
    <section className="stripe-rail-section globe-section" aria-label="Scale and kitchen coverage">
      <div className="globe-header">
        <div>
          <span className="eyebrow">SCALE OF INDIAN HOME KITCHENS</span>
          <h2 className="two-tone-heading">
            The living archive of winter cooking.{" "}
            <span>Every regional gesture, cue, and recipe stage mapped on one canvas.</span>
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

      {/* 4-column Stripe-style metric tab strip with glowing top/bottom highlight */}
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
        <canvas ref={canvasRef} className="globe-canvas" />
        <div className="globe-caption-pill">{activeInfo.detail}</div>
      </div>
    </section>
  );
}
