"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface WinterPreset {
  id: string;
  title: string;
  dish: string;
  cook: string;
  tag: string;
  script: string;
  imageUrl: string;
}

export const WINTER_PRESETS: WinterPreset[] = [
  {
    id: "halwa",
    title: "Dadi's Gajar Ka Halwa",
    dish: "Gajar Ka Halwa",
    cook: "Dadi",
    tag: "Live Showcase · 4 Steps",
    script:
      "Kadai garam ho jaye toh thoda sa desi ghee daalo.\nTab tak bhuno jab tak gajar ka rang chamakdar na ho jaye.\nAb andaaz se doodh daal ke dheemi aanch pe pakne do.",
    imageUrl: "/hero-kitchen.jpg",
  },
  {
    id: "chai",
    title: "Maa's Adrak Masala Chai",
    dish: "Adrak Masala Chai",
    cook: "Maa",
    tag: "Winter Staple · 3 Cues",
    script:
      "Pehle thoda sa paani aur kooti hui adrak daalo.\nJab tak khushboo na aaye aur rang badal jaye, ubaalte raho.\nAb andaaz se doodh aur chutki bhar chai patti daal ke pakao.",
    imageUrl: "/media/frames/demo-gajar-halwa/step3_milk_simmer.jpg",
  },
  {
    id: "saag",
    title: "Punjabi Sarson Ka Saag",
    dish: "Sarson Ka Saag",
    cook: "Bebe",
    tag: "Slow Simmer · 4 Cues",
    script:
      "Sarson aur bathua ko dheemi aanch pe galne do.\nPhir ek mutthi makki ka atta mila ke ghot lo.\nTadka mein thoda sa makkhan aur hing daalo.",
    imageUrl: "/media/frames/demo-gajar-halwa/step2_carrot_shrink.jpg",
  },
  {
    id: "moong",
    title: "Shaadi Moong Dal Halwa",
    dish: "Moong Dal Halwa",
    cook: "Nani",
    tag: "Festive Classic · 5 Cues",
    script:
      "Ghee mein moong dal ko halka sunehra hone tak bhuno.\nJab tak ghee chhod de aur khushboo aane lage chalaate raho.\nChutki bhar kesar wala doodh andaaz se daal do.",
    imageUrl: "/media/frames/demo-gajar-halwa/step4_khoya_elaichi.jpg",
  },
  {
    id: "gond",
    title: "Winter Gond & Dry Fruit Ladoo",
    dish: "Gond Ke Ladoo",
    cook: "Dadi",
    tag: "Immunity · 4 Cues",
    script:
      "Thoda sa ghee garam karke gond ko phoolne tak talo.\nGehu ka atta halka bhura rang aane tak bhuno.\nEk mutthi kaju badam aur gud mila ke baandh lo.",
    imageUrl: "/media/frames/demo-gajar-halwa/step1_ghee_carrots.jpg",
  },
];

interface WinterCarouselProps {
  onSelectPreset: (preset: WinterPreset) => void;
}

export function WinterCarousel({ onSelectPreset }: WinterCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const prevBtnRef = useRef<HTMLButtonElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");

  function syncScrollButtons() {
    const el = trackRef.current;
    if (!el) return;
    const nextPrev = el.scrollLeft > 4;
    const nextForward = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setCanPrev(nextPrev);
    setCanNext(nextForward);
  }

  useEffect(() => {
    syncScrollButtons();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => syncScrollButtons();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  function scrollByCard(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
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
          <span className="eyebrow">CURATED ARCHIVE PRESETS</span>
          <h2 className="section-heading-lg">What&apos;s cooking this winter?</h2>
        </div>

        <div className="carousel-nav">
          <button
            ref={prevBtnRef}
            type="button"
            className="circle-nav-btn"
            disabled={!canPrev}
            onClick={() => scrollByCard(-1)}
            aria-label="Previous winter recipes"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            ref={nextBtnRef}
            type="button"
            className="circle-nav-btn"
            disabled={!canNext}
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
        aria-label="Winter recipe presets"
        onScroll={syncScrollButtons}
      >
        {WINTER_PRESETS.map((preset, idx) => (
          <button
            key={preset.id}
            type="button"
            role="group"
            aria-roledescription="slide"
            aria-label={`${idx + 1} of ${WINTER_PRESETS.length}: ${preset.title}`}
            className="winter-tile"
            onClick={() => onSelectPreset(preset)}
          >
            <div className="winter-tile-media">
              <img src={preset.imageUrl} alt={preset.dish} />
              <span className="tile-tag">{preset.tag}</span>
            </div>
            <div className="winter-tile-meta">
              <strong className="tile-title">{preset.title}</strong>
              <span className="tile-sub">By {preset.cook} · Load preset ↗</span>
            </div>
          </button>
        ))}
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {statusMsg}
      </p>
    </section>
  );
}
