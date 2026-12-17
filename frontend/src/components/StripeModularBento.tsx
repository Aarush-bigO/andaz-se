"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Camera, Mic, ShoppingBag, Sparkles } from "lucide-react";

interface StripeModularBentoProps {
  onJumpTab: (tab: "recipe" | "cues" | "pan-check" | "pantry") => void;
}

const LIVE_CYCLES = [
  { phrase: '"thoda sa desi ghee"', time: "00:14", badge: "92% cue match", frame: "/media/frames/demo-gajar-halwa/step1_ghee_carrots.jpg" },
  { phrase: '"rang chamakdar na ho jaye"', time: "00:40", badge: "88% moisture check", frame: "/media/frames/demo-gajar-halwa/step2_carrot_shrink.jpg" },
  { phrase: '"andaaz se doodh daal do"', time: "01:06", badge: "94% fill line", frame: "/media/frames/demo-gajar-halwa/step3_milk_simmer.jpg" },
];

export function StripeModularBento({ onJumpTab }: StripeModularBentoProps) {
  const [cycleIdx, setCycleIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCycleIdx((prev) => (prev + 1) % LIVE_CYCLES.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const current = LIVE_CYCLES[cycleIdx];

  return (
    <section className="stripe-rail-section" aria-label="Modular interactive capabilities">
      <div style={{ marginBlockEnd: "1.25rem" }}>
        <span className="eyebrow">MODULAR CULINARY INFRASTRUCTURE</span>
        <h2 className="two-tone-heading">
          Everything needed to preserve family recipes.{" "}
          <span>Each module animates live data from your kitchen video to your pantry.</span>
        </h2>
      </div>

      {/* Row 1: 66% / 33% Stripe Bento */}
      <div className="stripe-bento-row1">
        <button
          type="button"
          className="stripe-bento-card"
          onClick={() => onJumpTab("cues")}
        >
          <div className="bento-card-head">
            <span className="step-badge">Audio-Visual Cue Engine</span>
            <span className="expand-chip" aria-hidden="true">
              <ArrowUpRight size={14} />
            </span>
          </div>
          <h3 className="bento-card-title">Live Hinglish cue localization</h3>
          <p className="bento-card-copy">
            Cycles through spoken phrases and pins exact burst frames without inventing fake grams.
          </p>

          <div className="live-cue-stage">
            <div className="live-cue-preview">
              {LIVE_CYCLES.map((item, idx) => (
                <img
                  key={item.time}
                  src={item.frame}
                  alt={item.phrase}
                  className={`live-cue-img ${idx === cycleIdx ? "active" : ""}`}
                />
              ))}
              <span className="live-scan-beam" aria-hidden="true" />
              <span className="media-top-pill">{current.badge}</span>
            </div>
            <div className="live-cue-feed">
              {LIVE_CYCLES.map((item, i) => (
                <div
                  key={item.time}
                  className={`cue-feed-row ${i === cycleIdx ? "active" : ""}`}
                >
                  <span>{item.time}</span>
                  <strong>{item.phrase}</strong>
                </div>
              ))}
            </div>
          </div>
        </button>

        <button
          type="button"
          className="stripe-bento-card"
          onClick={() => onJumpTab("recipe")}
        >
          <div className="bento-card-head">
            <span className="step-badge">Heirloom Pass</span>
            <span className="expand-chip" aria-hidden="true">
              <ArrowUpRight size={14} />
            </span>
          </div>
          <h3 className="bento-card-title">3D Tactile Recipe Card</h3>
          <p className="bento-card-copy">
            Metallic layered archive card with live moisture &amp; reduction tracking.
          </p>

          <div className="card-3d-wrap" aria-hidden="true">
            <div className="card-3d-foil">
              <div className="foil-top">
                <span className="foil-chip" />
                <Sparkles size={16} />
              </div>
              <div className="foil-bottom">
                <strong>ANDAAZ SE</strong>
                <span>Dadi&apos;s Winter Archive · 12 Dishes</span>
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* Row 2: 3 Equal Columns */}
      <div className="stripe-bento-row2">
        <button
          type="button"
          className="stripe-bento-card"
          onClick={() => onJumpTab("pan-check")}
        >
          <div className="bento-card-head">
            <span className="step-badge">
              <Camera size={12} aria-hidden="true" /> Pan Coach
            </span>
            <span className="expand-chip" aria-hidden="true">
              <ArrowUpRight size={14} />
            </span>
          </div>
          <h3 className="bento-card-title">Strands Vision Risk Check</h3>
          <div className="mini-risk-meter">
            <div className="risk-labels">
              <span>Moisture</span>
              <strong style={{ color: "var(--sage)" }}>Ready · 94%</strong>
            </div>
            <div className="risk-track">
              <div className="risk-fill" />
            </div>
          </div>
        </button>

        <button
          type="button"
          className="stripe-bento-card"
          onClick={() => onJumpTab("cues")}
        >
          <div className="bento-card-head">
            <span className="step-badge">
              <Mic size={12} aria-hidden="true" /> /ask Voice Loop
            </span>
            <span className="expand-chip" aria-hidden="true">
              <ArrowUpRight size={14} />
            </span>
          </div>
          <h3 className="bento-card-title">1-Tap Cook Clarifications</h3>
          <div className="mini-wave-row" aria-hidden="true">
            {[35, 70, 95, 55, 85, 45, 78, 62, 90, 48].map((h, idx) => (
              <span
                key={idx}
                className="mini-wave-bar"
                style={{ blockSize: `${h}%`, animationDelay: `${idx * 90}ms` }}
              />
            ))}
          </div>
        </button>

        <button
          type="button"
          className="stripe-bento-card"
          onClick={() => onJumpTab("pantry")}
        >
          <div className="bento-card-head">
            <span className="step-badge">
              <ShoppingBag size={12} aria-hidden="true" /> Split Math
            </span>
            <span className="expand-chip" aria-hidden="true">
              <ArrowUpRight size={14} />
            </span>
          </div>
          <h3 className="bento-card-title">Blinkit · Zepto · Instamart</h3>
          <div className="mini-split-pills">
            <span className="pill" style={{ color: "var(--sage)", borderColor: "var(--sage)" }}>
              Optimal Split ₹630
            </span>
            <span className="pill">Instamart ₹659</span>
          </div>
        </button>
      </div>
    </section>
  );
}
