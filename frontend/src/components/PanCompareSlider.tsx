"use client";

import { useState } from "react";

interface PanCompareSliderProps {
  leftImageUrl: string;
  leftLabel: string;
  rightImageUrl: string;
  rightLabel: string;
}

export function PanCompareSlider({
  leftImageUrl,
  leftLabel,
  rightImageUrl,
  rightLabel,
}: PanCompareSliderProps) {
  const [splitPct, setSplitPct] = useState<number>(52);

  return (
    <div style={{ display: "grid", gap: "0.6rem" }}>
      <div className="compare-curtain" aria-label="Interactive before and after frame comparison">
        <img src={rightImageUrl} alt={rightLabel} className="compare-base" />
        <div
          className="compare-overlay"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <img src={leftImageUrl} alt={leftLabel} />
        </div>

        <div className="compare-divider" style={{ left: `${splitPct}%` }} aria-hidden="true">
          <span className="compare-handle">↔</span>
        </div>

        <span className="compare-tag compare-tag-left">{leftLabel}</span>
        <span className="compare-tag compare-tag-right">{rightLabel}</span>
      </div>

      <div className="field" style={{ gap: "0.2rem" }}>
        <label htmlFor="pan-compare-range" className="hint">
          Drag slider to compare textures &amp; colour ({splitPct}% split)
        </label>
        <input
          id="pan-compare-range"
          type="range"
          min={5}
          max={95}
          value={splitPct}
          aria-valuetext={`${splitPct} percent comparison split`}
          onChange={(e) => setSplitPct(Number(e.target.value))}
          className="styled-range"
        />
      </div>
    </div>
  );
}
