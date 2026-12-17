"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Flame } from "lucide-react";
import { fetchAskPage, submitAskAnswer } from "@/lib/api";
import type { AskPagePayload } from "@/lib/types";
import { FrameWithBoxes } from "@/components/FrameWithBoxes";
import { VoiceRecorderButton } from "@/components/VoiceRecorderButton";

export default function AskCookPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [payload, setPayload] = useState<AskPagePayload | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    void fetchAskPage(token)
      .then(setPayload)
      .catch((err) => setError(err instanceof Error ? err.message : "Share link not found"));
  }, [token]);

  async function handleTextSubmit(e: React.FormEvent, cueId: string) {
    e.preventDefault();
    const text = (drafts[cueId] || "").trim();
    if (!text) return;
    setSavingId(cueId);
    setError("");
    try {
      const updated = await submitAskAnswer(token, cueId, text, null);
      setPayload(updated);
      setDrafts((prev) => ({ ...prev, [cueId]: "" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save answer");
    } finally {
      setSavingId("");
    }
  }

  async function handleVoiceSubmit(cueId: string, blob: Blob) {
    setSavingId(cueId);
    setError("");
    try {
      const updated = await submitAskAnswer(token, cueId, drafts[cueId] || "", blob);
      setPayload(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice upload failed");
    } finally {
      setSavingId("");
    }
  }

  return (
    <main className="app-shell" style={{ maxInlineSize: "760px" }}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Flame size={20} />
          </div>
          <div>
            <h1 className="brand-title">Andaaz Se</h1>
            <p className="brand-sub">Quick Family Clarification</p>
          </div>
        </div>
        <Link href="/" className="btn">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Studio
        </Link>
      </header>

      {error && (
        <div className="status-banner warning" role="alert">
          {error}
        </div>
      )}

      {!payload && !error ? (
        <div className="card">
          <p>Loading questions...</p>
        </div>
      ) : payload ? (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <div className="card">
            <span className="eyebrow">FOR {payload.cook_name.toUpperCase()}</span>
            <h2 className="editorial-title" style={{ fontSize: "clamp(1.7rem, 3.5vw, 2.3rem)" }}>
              Help us complete <em>{payload.title}</em>
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              No app install needed. Tap the mic to answer in your own words — we&apos;ll save
              your voice note and update the recipe step automatically.
            </p>
          </div>

          {payload.vague_cues.map((cue) => (
            <article key={cue.id} className="card">
              <div className="step-header">
                <span className="step-badge">✋ &ldquo;{cue.phrase}&rdquo;</span>
                <span className="timestamp-badge">@{cue.timestamp_sec.toFixed(1)}s</span>
              </div>

              {cue.burst_frame_urls[0] && (
                <FrameWithBoxes
                  src={cue.burst_frame_urls[0]}
                  alt={`Moment for ${cue.phrase}`}
                  boxes={cue.boxes}
                />
              )}

              <p style={{ margin: 0, fontSize: "1.05rem", fontWeight: 600 }}>
                {cue.clarification_prompt || `How much did you mean by "${cue.phrase}"?`}
              </p>

              {cue.clarified_by_cook ? (
                <div className="status-banner ready" style={{ display: "grid", gap: "0.4rem" }}>
                  <span>
                    <CheckCircle2
                      size={15}
                      style={{ display: "inline", marginInlineEnd: 6, verticalAlign: "text-bottom" }}
                    />
                    Saved: {cue.clarified_by_cook}
                  </span>
                  {cue.clarification_audio_url && (
                    <audio controls src={cue.clarification_audio_url} style={{ inlineSize: "100%" }} />
                  )}
                </div>
              ) : (
                <form
                  onSubmit={(e) => handleTextSubmit(e, cue.id)}
                  style={{ display: "grid", gap: "0.75rem" }}
                >
                  <div className="field">
                    <label htmlFor={`ask-input-${cue.id}`}>Your answer (text or voice)</label>
                    <input
                      id={`ask-input-${cue.id}`}
                      name={`ask-${cue.id}`}
                      type="text"
                      placeholder="e.g. 2 bade chammach ghee, dheemi aanch pe"
                      value={drafts[cue.id] || ""}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [cue.id]: e.target.value }))
                      }
                    />
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
                    <VoiceRecorderButton
                      disabled={savingId === cue.id}
                      label="Tap to Record Voice Answer"
                      onRecorded={(blob) => handleVoiceSubmit(cue.id, blob)}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={savingId === cue.id}
                    >
                      {savingId === cue.id ? "Saving..." : "Send Text Answer"}
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      ) : null}
    </main>
  );
}
