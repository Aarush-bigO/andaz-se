"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Eye } from "lucide-react";

interface HeroCueFrame {
  id: string;
  projectId: string;
  title: string;
  dishShort: string;
  city: string;
  time: string;
  frameUrl: string;
  boxLabel: string;
  confidence: string;
  box: { top: number; left: number; width: number; height: number };
}

const HERO_FRAMES: HeroCueFrame[] = [
  {
    id: "halwa",
    projectId: "demo-gajar-halwa",
    title: "Dadi's Gajar Ka Halwa",
    dishShort: "Gajar Ka Halwa",
    city: "Delhi",
    time: "00:14",
    frameUrl: "/media/frames/demo-gajar-halwa/step1_ghee_carrots.jpg",
    boxLabel: "Ghee sheen on carrots",
    confidence: "92% cue lock",
    box: { top: 20, left: 22, width: 54, height: 58 },
  },
  {
    id: "saag",
    projectId: "demo-sarson-saag",
    title: "Bebe's Sarson Ka Saag",
    dishShort: "Sarson Ka Saag",
    city: "Amritsar",
    time: "00:38",
    frameUrl: "/media/frames/demo-sarson-saag/saag_step3.jpg",
    boxLabel: "White makkhan melt",
    confidence: "94% cue lock",
    box: { top: 24, left: 28, width: 44, height: 50 },
  },
  {
    id: "chai",
    projectId: "demo-adrak-chai",
    title: "Maa's Adrak Masala Chai",
    dishShort: "Adrak Masala Chai",
    city: "Mumbai",
    time: "00:26",
    frameUrl: "/media/frames/demo-adrak-chai/chai_step2.jpg",
    boxLabel: "Copper-amber pour",
    confidence: "91% color match",
    box: { top: 18, left: 26, width: 50, height: 62 },
  },
  {
    id: "gond",
    projectId: "demo-gond-ladoo",
    title: "Dadi's Gond Ke Ladoo",
    dishShort: "Gond Ke Ladoo",
    city: "Jaipur",
    time: "00:52",
    frameUrl: "/media/frames/demo-gond-ladoo/gond_step3.jpg",
    boxLabel: "Warm bind sheen",
    confidence: "95% texture lock",
    box: { top: 16, left: 20, width: 60, height: 60 },
  },
  {
    id: "moong",
    projectId: "demo-moong-halwa",
    title: "Nani's Moong Dal Halwa",
    dishShort: "Moong Dal Halwa",
    city: "Lucknow",
    time: "01:04",
    frameUrl: "/media/frames/demo-moong-halwa/step4_khoya_elaichi.jpg",
    boxLabel: "Ghee release edges",
    confidence: "93% cue lock",
    box: { top: 22, left: 24, width: 52, height: 56 },
  },
  {
    id: "chikki",
    projectId: "demo-til-chikki",
    title: "Aai's Til-Gud Chikki",
    dishShort: "Til-Gud Chikki",
    city: "Pune",
    time: "00:44",
    frameUrl: "/media/frames/demo-til-chikki/chikki_step3.jpg",
    boxLabel: "Glossy jaggery snap",
    confidence: "92% cue lock",
    box: { top: 20, left: 22, width: 56, height: 58 },
  },
  {
    id: "undhiyu",
    projectId: "demo-undhiyu",
    title: "Ba's Surti Undhiyu",
    dishShort: "Surti Undhiyu",
    city: "Ahmedabad",
    time: "01:18",
    frameUrl: "/media/frames/demo-undhiyu/undhiyu_step3.jpg",
    boxLabel: "Muthiya crisp glaze",
    confidence: "91% doneness",
    box: { top: 20, left: 22, width: 54, height: 58 },
  },
  {
    id: "payesh",
    projectId: "demo-nolen-payesh",
    title: "Thakuma's Nolen Gur Payesh",
    dishShort: "Nolen Gur Payesh",
    city: "Kolkata",
    time: "01:12",
    frameUrl: "/media/frames/demo-nolen-payesh/payesh_step3.jpg",
    boxLabel: "Caramel swirl edge",
    confidence: "90% reduction",
    box: { top: 22, left: 24, width: 52, height: 56 },
  },
  {
    id: "chole",
    projectId: "demo-pindi-chole",
    title: "Papaji's Pindi Chole",
    dishShort: "Pindi Chole",
    city: "Chandigarh",
    time: "00:49",
    frameUrl: "/media/frames/demo-pindi-chole/chole_step2.jpg",
    boxLabel: "Tea-roasted masala coat",
    confidence: "94% color match",
    box: { top: 20, left: 22, width: 56, height: 58 },
  },
  {
    id: "pesarattu",
    projectId: "demo-pesarattu",
    title: "Amma's Ginger Pesarattu",
    dishShort: "Ginger Pesarattu",
    city: "Hyderabad",
    time: "00:35",
    frameUrl: "/media/frames/demo-pesarattu/pesarattu_step2.jpg",
    boxLabel: "Crisp golden rim",
    confidence: "93% cue lock",
    box: { top: 18, left: 20, width: 58, height: 60 },
  },
  {
    id: "ragi",
    projectId: "demo-ragi-mudde",
    title: "Ajji's Ragi Mudde",
    dishShort: "Ragi Mudde",
    city: "Bengaluru",
    time: "00:41",
    frameUrl: "/media/frames/demo-ragi-mudde/ragi_step2.jpg",
    boxLabel: "Satin non-stick sheen",
    confidence: "92% texture lock",
    box: { top: 22, left: 24, width: 52, height: 56 },
  },
  {
    id: "kaapi",
    projectId: "demo-filter-kaapi",
    title: "Paati's Degree Filter Kaapi",
    dishShort: "Degree Filter Kaapi",
    city: "Chennai",
    time: "00:31",
    frameUrl: "/media/frames/demo-filter-kaapi/kaapi_step3.jpg",
    boxLabel: "Micro-foam crown",
    confidence: "96% froth check",
    box: { top: 16, left: 24, width: 52, height: 56 },
  },
];

interface HeroCueInspectorProps {
  onOpenStudio: (projectId: string) => void;
}

export function HeroCueInspector({ onOpenStudio }: HeroCueInspectorProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % HERO_FRAMES.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  const current = HERO_FRAMES[activeIdx];

  return (
    <div
      className="hero-inspector-card"
      aria-label="Live Amazon Bedrock Nova Pro multi-dish visual cue inspector"
    >
      {/* Window Chrome */}
      <div className="hero-inspector-bar">
        <div className="hero-window-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="hero-inspector-model">
          <span className="eyebrow-dot" aria-hidden="true" />
          Nova Pro · {current.dishShort}
        </span>
        <span className="hero-inspector-time">
          {current.city} · {current.time}
        </span>
      </div>

      {/* Real Food Keyframe + Animated Nova Pro Bounding Box */}
      <div className="hero-inspector-stage">
        {HERO_FRAMES.map((item, idx) => {
          const isCurrent = idx === activeIdx;
          const isNext = idx === (activeIdx + 1) % HERO_FRAMES.length;
          if (!isCurrent && !isNext) return null;
          return (
            <img
              key={item.id}
              src={item.frameUrl}
              alt={item.title}
              decoding="async"
              fetchPriority={isCurrent ? "high" : "low"}
              className={`hero-stage-img ${isCurrent ? "active" : ""}`}
            />
          );
        })}
        <div className="hero-stage-scrim" aria-hidden="true" />

        {/* Animated Vision Bounding Box */}
        <div
          className="hero-vision-box"
          style={{
            top: `${current.box.top}%`,
            left: `${current.box.left}%`,
            width: `${current.box.width}%`,
            height: `${current.box.height}%`,
          }}
          aria-hidden="true"
        >
          <span className="hero-box-label">
            <Eye size={11} />
            {current.boxLabel}
          </span>
          <span className="hero-box-scan" />
        </div>

        <span className="hero-stage-pill pill-tr">{current.confidence}</span>
      </div>

      {/* Clean Minimal Footer */}
      <div className="hero-inspector-footer">
        <div className="hero-checkpoint-text">
          <span className="hero-checkpoint-kicker">
            ARCHIVE {activeIdx + 1} OF {HERO_FRAMES.length}
          </span>
          <p>{current.title}</p>
        </div>
        <button
          type="button"
          className="btn btn-compact"
          onClick={() => onOpenStudio(current.projectId)}
        >
          Inspect <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
