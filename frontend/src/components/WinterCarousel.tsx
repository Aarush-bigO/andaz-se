"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface WinterPreset {
  id: string;
  projectId: string;
  title: string;
  dish: string;
  cook: string;
  tag: string;
  imageUrl: string;
}

export const WINTER_PRESETS: WinterPreset[] = [
  {
    id: "halwa",
    projectId: "demo-gajar-halwa",
    title: "Dadi's Gajar Ka Halwa",
    dish: "Gajar Ka Halwa · Delhi",
    cook: "Dadi",
    tag: "4 Visual Steps · Delhi",
    imageUrl: "/media/frames/demo-gajar-halwa/step4_khoya_elaichi.jpg",
  },
  {
    id: "saag",
    projectId: "demo-sarson-saag",
    title: "Bebe's Sarson Ka Saag",
    dish: "Sarson Ka Saag · Amritsar",
    cook: "Bebe",
    tag: "3 Visual Steps · Amritsar",
    imageUrl: "/media/frames/demo-sarson-saag/saag_step3.jpg",
  },
  {
    id: "chai",
    projectId: "demo-adrak-chai",
    title: "Maa's Adrak Masala Chai",
    dish: "Adrak Masala Chai · Mumbai",
    cook: "Maa",
    tag: "3 Visual Steps · Mumbai",
    imageUrl: "/media/frames/demo-adrak-chai/chai_step2.jpg",
  },
  {
    id: "gond",
    projectId: "demo-gond-ladoo",
    title: "Dadi's Gond Ke Ladoo",
    dish: "Gond Ke Ladoo · Jaipur",
    cook: "Dadi",
    tag: "3 Visual Steps · Jaipur",
    imageUrl: "/media/frames/demo-gond-ladoo/gond_step3.jpg",
  },
  {
    id: "moong",
    projectId: "demo-moong-halwa",
    title: "Nani's Moong Dal Halwa",
    dish: "Moong Dal Halwa · Lucknow",
    cook: "Nani",
    tag: "3 Visual Steps · Lucknow",
    imageUrl: "/media/frames/demo-moong-halwa/step4_khoya_elaichi.jpg",
  },
  {
    id: "chikki",
    projectId: "demo-til-chikki",
    title: "Aai's Til-Gud Chikki",
    dish: "Til-Gud Chikki · Pune",
    cook: "Aai",
    tag: "3 Visual Steps · Pune",
    imageUrl: "/media/frames/demo-til-chikki/chikki_step3.jpg",
  },
  {
    id: "undhiyu",
    projectId: "demo-undhiyu",
    title: "Ba's Surti Undhiyu",
    dish: "Undhiyu · Ahmedabad",
    cook: "Ba",
    tag: "2 Visual Steps · Ahmedabad",
    imageUrl: "/media/frames/demo-undhiyu/undhiyu_step3.jpg",
  },
  {
    id: "payesh",
    projectId: "demo-nolen-payesh",
    title: "Thakuma's Nolen Gur Payesh",
    dish: "Nolen Gur Payesh · Kolkata",
    cook: "Thakuma",
    tag: "3 Visual Steps · Kolkata",
    imageUrl: "/media/frames/demo-nolen-payesh/payesh_step3.jpg",
  },
  {
    id: "chole",
    projectId: "demo-pindi-chole",
    title: "Papaji's Pindi Chole",
    dish: "Pindi Chole · Chandigarh",
    cook: "Papaji",
    tag: "2 Visual Steps · Chandigarh",
    imageUrl: "/media/frames/demo-pindi-chole/chole_step2.jpg",
  },
  {
    id: "pesarattu",
    projectId: "demo-pesarattu",
    title: "Amma's Ginger Pesarattu",
    dish: "Pesarattu Ginger · Hyderabad",
    cook: "Amma",
    tag: "3 Visual Steps · Hyderabad",
    imageUrl: "/media/frames/demo-pesarattu/pesarattu_step2.jpg",
  },
  {
    id: "ragi",
    projectId: "demo-ragi-mudde",
    title: "Ajji's Ragi Mudde",
    dish: "Ragi Mudde · Bengaluru",
    cook: "Ajji",
    tag: "2 Visual Steps · Bengaluru",
    imageUrl: "/media/frames/demo-ragi-mudde/ragi_step2.jpg",
  },
  {
    id: "kaapi",
    projectId: "demo-filter-kaapi",
    title: "Paati's Degree Filter Kaapi",
    dish: "Filter Kaapi · Chennai",
    cook: "Paati",
    tag: "3 Visual Steps · Chennai",
    imageUrl: "/media/frames/demo-filter-kaapi/kaapi_step3.jpg",
  },
];

interface WinterCarouselProps {
  activeProjectId?: string;
  onSelectPreset: (preset: WinterPreset) => void;
}

const LOOP_SETS = [0, 1, 2] as const;

export function WinterCarousel({ activeProjectId, onSelectPreset }: WinterCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const isAdjustingRef = useRef(false);

  function jumpInstant(el: HTMLDivElement, left: number) {
    isAdjustingRef.current = true;
    el.style.scrollBehavior = "auto";
    el.scrollLeft = left;
    el.style.scrollBehavior = "";
    window.requestAnimationFrame(() => {
      isAdjustingRef.current = false;
    });
  }

  function normalizeLoop() {
    const el = trackRef.current;
    if (!el || isAdjustingRef.current) return;
    const setWidth = el.scrollWidth / 3;
    if (setWidth <= 0) return;

    if (el.scrollLeft < setWidth * 0.35) {
      jumpInstant(el, el.scrollLeft + setWidth);
    } else if (el.scrollLeft > setWidth * 1.65) {
      jumpInstant(el, el.scrollLeft - setWidth);
    }
  }

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const setWidth = el.scrollWidth / 3;
    if (setWidth > 0) {
      jumpInstant(el, setWidth);
    }
  }, []);

  function scrollByCard(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    normalizeLoop();
    const stepPx = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * stepPx, behavior: "smooth" });
    setStatusMsg(dir > 0 ? "Scrolled to next winter recipes" : "Scrolled to previous winter recipes");
  }

  return (
    <section
      className="swiggy-section"
      aria-roledescription="carousel"
      aria-label="What is cooking this winter"
    >
      <div className="carousel-header">
        <div>
          <span className="eyebrow">12 PRE-BUILT REGIONAL KITCHEN ARCHIVES</span>
          <h2 className="section-heading-lg">What&apos;s cooking this winter?</h2>
        </div>

        <div className="carousel-nav">
          <button
            type="button"
            className="circle-nav-btn"
            onClick={() => scrollByCard(-1)}
            aria-label="Previous winter recipes"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="circle-nav-btn"
            onClick={() => scrollByCard(1)}
            aria-label="Next winter recipes"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="winter-carousel-track"
        tabIndex={0}
        role="group"
        aria-label="Winter recipe archives"
        onScroll={normalizeLoop}
      >
        {LOOP_SETS.map((setIdx) =>
          WINTER_PRESETS.map((preset, idx) => {
            const isSelected = activeProjectId === preset.projectId;
            return (
              <button
                key={`${setIdx}-${preset.id}`}
                type="button"
                role="group"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${WINTER_PRESETS.length}: ${preset.title}`}
                aria-pressed={isSelected}
                className={`winter-tile ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectPreset(preset)}
              >
                <div className="winter-tile-media">
                  <img src={preset.imageUrl} alt={preset.dish} loading="lazy" decoding="async" />
                  <span className="tile-tag">{preset.tag}</span>
                </div>
                <div className="winter-tile-meta">
                  <strong className="tile-title">{preset.title}</strong>
                  <span className="tile-sub">By {preset.cook} · Open archive ↗</span>
                </div>
              </button>
            );
          }),
        )}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {statusMsg}
      </p>
    </section>
  );
}
