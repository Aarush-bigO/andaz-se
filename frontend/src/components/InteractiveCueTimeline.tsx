"use client";

import { useEffect, useMemo, useState } from "react";
import { Pause, Play, Sparkles, Volume2 } from "lucide-react";
import type { RecipeProject } from "@/lib/types";
import { FrameWithBoxes } from "./FrameWithBoxes";

interface InteractiveCueTimelineProps {
  project: RecipeProject;
  onJumpToStep?: (stepNumber: number) => void;
}

export function InteractiveCueTimeline({ project, onJumpToStep }: InteractiveCueTimelineProps) {
  const duration = Math.max(project.duration_sec || 60, 10);
  const [currentSec, setCurrentSec] = useState<number>(
    project.vague_cues[0]?.timestamp_sec ?? project.steps[0]?.start_sec ?? 0,
  );
  const [playing, setPlaying] = useState<boolean>(false);

  useEffect(() => {
    setPlaying(false);
    setCurrentSec(project.vague_cues[0]?.timestamp_sec ?? project.steps[0]?.start_sec ?? 0);
  }, [project.id, project.vague_cues, project.steps]);

  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 0.5;
        return next >= duration ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [playing, duration]);

  // Deterministic audio waveform bars (48 bars) synced to cue density
  const waveformBars = useMemo(() => {
    return Array.from({ length: 48 }, (_, i) => {
      const t = (i / 47) * duration;
      const nearCue = project.vague_cues.some((c) => Math.abs(c.timestamp_sec - t) < 4.5);
      const base = 24 + Math.abs(Math.sin(i * 0.72) * 34 + Math.cos(i * 1.35) * 18);
      return nearCue ? Math.min(96, base + 26) : base;
    });
  }, [duration, project.vague_cues]);

  // SVG path for ambiguity / sensory-intensity curve
  const curvePath = useMemo(() => {
    const pts = Array.from({ length: 25 }, (_, i) => {
      const t = (i / 24) * duration;
      let score = 0.22;
      for (const c of project.vague_cues) {
        const dist = Math.abs(c.timestamp_sec - t);
        if (dist < 14) {
          score = Math.max(score, c.ambiguity_score * Math.exp(-(dist * dist) / 48));
        }
      }
      const x = (i / 24) * 100;
      const y = 92 - score * 72;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `M 0,96 L ${pts.join(" L ")} L 100,96 Z`;
  }, [duration, project.vague_cues]);

  const activeStep =
    project.steps.find((s) => currentSec >= s.start_sec && currentSec <= s.end_sec) ??
    project.steps.reduce(
      (best, s) =>
        Math.abs(s.start_sec - currentSec) < Math.abs(best.start_sec - currentSec) ? s : best,
      project.steps[0],
    );

  const activeCue =
    project.vague_cues.find((c) => Math.abs(c.timestamp_sec - currentSec) <= 6.5) ?? null;

  const progressPct = Math.min(100, Math.max(0, (currentSec / duration) * 100));

  return (
    <section className="card timeline-card" aria-label="Interactive Audio-Visual Cue Timeline">
      <div className="step-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ minBlockSize: "40px", padding: "0.4rem 0.95rem" }}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {playing ? "Pause Walkthrough" : "Play Timeline"}
          </button>
          <span className="step-badge">
            <Volume2 size={13} aria-hidden="true" />
            Audio-Visual Sync · {currentSec.toFixed(1)}s / {duration.toFixed(0)}s
          </span>
        </div>

        <span className="timestamp-badge">
          {activeCue
            ? `Key Cue: "${activeCue.phrase}" (${Math.round(activeCue.ambiguity_score * 100)}% unclear)`
            : activeStep
              ? `Step ${activeStep.step_number}: ${activeStep.title}`
              : "Overview"}
        </span>
      </div>

      {/* Live pipeline flow strip */}
      <div className="pipeline-flow" aria-label="AWS Strands processing pipeline">
        {[
          "Video / Audio",
          "Amazon S3",
          "AWS Transcribe",
          "Keyframe Burst",
          "AWS Strands Agents",
          "Visual Checkpoints",
        ].map((node, idx) => (
          <div key={node} className="flow-node">
            <span className={`flow-dot ${playing ? "pulsing" : ""}`} />
            <span>{node}</span>
            {idx < 5 && <span className="flow-arrow" aria-hidden="true">→</span>}
          </div>
        ))}
      </div>

      <div className="timeline-grid">
        {/* Left: Waveform + Ambiguity Curve + Native Scrubber */}
        <div className="timeline-track-panel">
          <div className="waveform-stage">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="ambiguity-svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="cueCurveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgba(232, 148, 109, 0.45)" />
                  <stop offset="100%" stopColor="rgba(232, 148, 109, 0.03)" />
                </linearGradient>
              </defs>
              <path d={curvePath} fill="url(#cueCurveFill)" stroke="#e8946d" strokeWidth="1.2" />
            </svg>

            <div className="waveform-bars" aria-hidden="true">
              {waveformBars.map((heightPct, idx) => {
                const barPct = (idx / (waveformBars.length - 1)) * 100;
                const passed = barPct <= progressPct;
                return (
                  <span
                    key={idx}
                    className={`wave-bar ${passed ? "active" : ""}`}
                    style={{ blockSize: `${heightPct}%` }}
                  />
                );
              })}
            </div>

            {/* Playhead line */}
            <div className="playhead-line" style={{ left: `${progressPct}%` }} aria-hidden="true" />

            {/* Interactive Cue Marker Pins */}
            {project.vague_cues.map((cue) => {
              const leftPct = Math.min(96, Math.max(4, (cue.timestamp_sec / duration) * 100));
              const isNear = Math.abs(cue.timestamp_sec - currentSec) <= 4.0;
              return (
                <button
                  key={cue.id}
                  type="button"
                  className={`cue-pin ${isNear ? "active" : ""}`}
                  style={{ left: `${leftPct}%` }}
                  onClick={() => {
                    setPlaying(false);
                    setCurrentSec(cue.timestamp_sec);
                  }}
                  title={`Jump to "${cue.phrase}" at ${cue.timestamp_sec.toFixed(1)}s`}
                >
                  <span className="cue-pin-label">&ldquo;{cue.phrase}&rdquo;</span>
                </button>
              );
            })}
          </div>

          <div className="field" style={{ gap: "0.2rem" }}>
            <label htmlFor="timeline-scrubber" className="visually-hidden">
              Scrub cooking video timeline
            </label>
            <input
              id="timeline-scrubber"
              type="range"
              min={0}
              max={duration}
              step={0.5}
              value={currentSec}
              aria-valuetext={`${currentSec.toFixed(1)} seconds`}
              onChange={(e) => {
                setPlaying(false);
                setCurrentSec(Number(e.target.value));
              }}
              className="styled-range"
            />
          </div>

          {/* Clickable step pills along the timeline */}
          <div className="pill-row">
            {project.steps.map((s) => {
              const active = activeStep?.step_number === s.step_number;
              return (
                <button
                  key={s.step_number}
                  type="button"
                  className="project-chip"
                  aria-pressed={active}
                  onClick={() => {
                    setPlaying(false);
                    setCurrentSec((s.start_sec + s.end_sec) / 2);
                    onJumpToStep?.(s.step_number);
                  }}
                >
                  Step {s.step_number} · {s.start_sec.toFixed(0)}s
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Synchronized Frame & Subtitle Monitor */}
        {activeStep && (
          <div className="timeline-monitor">
            {activeStep.visual_checkpoint.reference_frame_url && (
              <FrameWithBoxes
                src={activeStep.visual_checkpoint.reference_frame_url}
                alt={activeStep.visual_checkpoint.label}
                boxes={activeStep.visual_checkpoint.boxes}
              />
            )}
            <div className="monitor-caption">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <strong style={{ color: "var(--accent-strong)", fontSize: "0.86rem" }}>
                  <Sparkles size={13} style={{ display: "inline", marginInlineEnd: 4 }} />
                  {activeStep.visual_checkpoint.label}
                </strong>
                <span className="hint">{activeStep.estimated_measure}</span>
              </div>
              <p style={{ margin: "0.3rem 0 0", fontSize: "0.88rem", color: "var(--text-primary)" }}>
                &ldquo;{activeStep.spoken_instruction}&rdquo;
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
