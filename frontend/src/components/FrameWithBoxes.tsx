"use client";

import type { FrameBox } from "@/lib/types";

interface FrameWithBoxesProps {
  src: string;
  alt: string;
  boxes?: FrameBox[];
  onClick?: () => void;
  ariaLabel?: string;
}

export function FrameWithBoxes({
  src,
  alt,
  boxes = [],
  onClick,
  ariaLabel,
}: FrameWithBoxesProps) {
  const content = (
    <>
      <img src={src} alt={alt} />
      {boxes.map((box, idx) => (
        <span
          key={`${box.label}-${idx}`}
          className="focus-box"
          style={{
            left: `${Math.max(0, Math.min(95, box.x1 / 10))}%`,
            top: `${Math.max(0, Math.min(95, box.y1 / 10))}%`,
            width: `${Math.max(8, Math.min(100, (box.x2 - box.x1) / 10))}%`,
            height: `${Math.max(8, Math.min(100, (box.y2 - box.y1) / 10))}%`,
          }}
        >
          <span className="focus-box-label">{box.label}</span>
        </span>
      ))}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className="frame-box frame-clickable"
        onClick={onClick}
        aria-label={ariaLabel || alt}
      >
        {content}
      </button>
    );
  }

  return <div className="frame-box">{content}</div>;
}
