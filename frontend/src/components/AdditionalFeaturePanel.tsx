"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Plus, Share2, Sparkles, Upload, Video } from "lucide-react";
import type { RecipeProject } from "@/lib/types";

interface AdditionalFeaturePanelProps {
  customProjects: RecipeProject[];
  onOpenUploadModal: (mode: "upload" | "camera") => void;
  onSelectCustom: (project: RecipeProject) => void;
  onCopyAskLink: (project: RecipeProject) => void;
  onQuickCreateFromDraft: (draft: {
    title: string;
    dish: string;
    cook: string;
    transcript: string;
  }) => void;
}

export function AdditionalFeaturePanel({
  customProjects,
  onOpenUploadModal,
  onSelectCustom,
  onCopyAskLink,
  onQuickCreateFromDraft,
}: AdditionalFeaturePanelProps) {
  const [title, setTitle] = useState("Nani's Winter Dal Tadka");
  const [dish, setDish] = useState("Toor Dal Tadka");
  const [cook, setCook] = useState("Nani");
  const [transcript, setTranscript] = useState(
    "Pehle thoda sa ghee garam karke jeera aur hing daalo.\nJab tak lahsun halka sunehra na ho jaye chalaate raho.\nAb andaaz se laal mirch tadka daal ke dhakkan band kar do.",
  );

  function handlePrepareUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onQuickCreateFromDraft({ title, dish, cook, transcript });
  }

  return (
    <section className="card additional-panel" aria-label="Additional Feature custom uploads">
      <div className="step-header">
        <div>
          <span className="step-badge">
            <Plus size={14} aria-hidden="true" />
            Additional Feature · Custom Kitchen Archive
          </span>
          <h3 className="step-title" style={{ fontSize: "1.45rem", marginBlockStart: "0.4rem" }}>
            Upload or Record Any Additional Family Dish
          </h3>
        </div>
        <span className="timestamp-badge">{customProjects.length} custom saved</span>
      </div>

      <p style={{ margin: 0, color: "var(--text-secondary)" }}>
        Keep the 12 regional winter classics untouched and store all your own extra kitchen videos
        here—each gets its own AWS Strands visual checkpoints, `/ask` voice link, and Pantry basket.
      </p>

      <div className="pan-check-layout">
        <form className="card" style={{ background: "var(--bg-input)" }} onSubmit={handlePrepareUpload}>
          <h4 className="step-title">Quick-Add Additional Recipe</h4>

          <div className="field">
            <label htmlFor="add-title">Recipe Title</label>
            <input
              id="add-title"
              name="add_title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
            <div className="field">
              <label htmlFor="add-dish">Dish Name</label>
              <input
                id="add-dish"
                name="add_dish"
                type="text"
                required
                value={dish}
                onChange={(e) => setDish(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="add-cook">Cook</label>
              <input
                id="add-cook"
                name="add_cook"
                type="text"
                required
                value={cook}
                onChange={(e) => setCook(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="add-script">Spoken Commentary / Hinglish Cues</label>
            <textarea
              id="add-script"
              name="add_script"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
            <button type="submit" className="btn btn-primary">
              <Upload size={15} aria-hidden="true" />
              Attach Video &amp; Extract
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onOpenUploadModal("camera")}
            >
              <Video size={15} aria-hidden="true" />
              Record Webcam
            </button>
          </div>
        </form>

        <div className="card" style={{ background: "var(--bg-input)" }}>
          <div className="step-header">
            <h4 className="step-title">Saved Additional Recipes ({customProjects.length})</h4>
            <Sparkles size={16} style={{ color: "var(--accent)" }} aria-hidden="true" />
          </div>

          {customProjects.length === 0 ? (
            <div className="status-banner info">
              No additional recipes uploaded yet. Fill the quick form on the left and attach your
              kitchen `.mp4` / `.mov` clip (or record via webcam) to add it here!
            </div>
          ) : (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              {customProjects.map((cp) => (
                <article
                  key={cp.id}
                  style={{
                    padding: "0.85rem",
                    borderRadius: "12px",
                    border: "1px solid var(--border-strong)",
                    background: "var(--bg-surface)",
                    display: "grid",
                    gap: "0.55rem",
                  }}
                >
                  <div className="step-header">
                    <strong>{cp.title}</strong>
                    <span className="timestamp-badge">
                      {cp.steps.length} steps &middot; {cp.vague_cues.length} cues
                    </span>
                  </div>
                  <span className="hint">
                    By {cp.cook_name} &middot; {cp.dish_name} &middot; {cp.execution_mode}
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-compact"
                      onClick={() => onSelectCustom(cp)}
                    >
                      Open in Studio
                    </button>
                    {cp.ask_token && (
                      <button
                        type="button"
                        className="btn btn-compact"
                        onClick={() => onCopyAskLink(cp)}
                      >
                        <Copy size={13} aria-hidden="true" />
                        Copy /ask
                      </button>
                    )}
                    <Link href={`/r/${cp.id}`} className="btn btn-compact">
                      <Share2 size={13} aria-hidden="true" />
                      /r View
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
