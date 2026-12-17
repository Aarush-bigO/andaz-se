"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Flame } from "lucide-react";
import { fetchPublicRecipe } from "@/lib/api";
import type { PublicRecipePayload } from "@/lib/types";
import { FrameWithBoxes } from "@/components/FrameWithBoxes";

export default function FamilyRecipePage() {
  const params = useParams<{ id: string }>();
  const projectId = params?.id || "";

  const [recipe, setRecipe] = useState<PublicRecipePayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!projectId) return;
    void fetchPublicRecipe(projectId)
      .then(setRecipe)
      .catch((err) => setError(err instanceof Error ? err.message : "Recipe not found"));
  }, [projectId]);

  return (
    <main className="app-shell" style={{ maxInlineSize: "960px" }}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Flame size={20} />
          </div>
          <div>
            <h1 className="brand-title">Andaaz Se</h1>
            <p className="brand-sub">Family Living Recipe</p>
          </div>
        </div>
        <Link href="/" className="btn">
          <ArrowLeft size={16} aria-hidden="true" />
          Open Studio
        </Link>
      </header>

      {error && (
        <div className="status-banner warning" role="alert">
          {error}
        </div>
      )}

      {!recipe && !error ? (
        <div className="card">
          <p>Loading family recipe...</p>
        </div>
      ) : recipe ? (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div className="card">
            <span className="eyebrow">
              PRESERVED FROM {recipe.cook_name.toUpperCase()}&apos;S KITCHEN
            </span>
            <h2 className="editorial-title" style={{ fontSize: "clamp(1.85rem, 4vw, 2.75rem)" }}>
              {recipe.title}
            </h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              {recipe.dish_name} &middot; {recipe.steps.length} visual steps &middot;{" "}
              {recipe.duration_sec.toFixed(0)}s source video
            </p>
            <div className="pill-row">
              {recipe.aws_services_used.map((svc) => (
                <span key={svc} className="pill">
                  {svc}
                </span>
              ))}
            </div>
          </div>

          {recipe.video_url && (
            <div className="card">
              <video
                controls
                src={recipe.video_url}
                style={{
                  inlineSize: "100%",
                  maxBlockSize: "380px",
                  borderRadius: "12px",
                  background: "#120d0a",
                }}
              />
            </div>
          )}

          <div className="steps-grid">
            {recipe.steps.map((step) => {
              const linkedCues = recipe.vague_cues.filter((c) => step.cue_ids.includes(c.id));
              return (
                <article key={step.step_number} className="card">
                  <div className="step-header">
                    <span className="step-badge">
                      Step {step.step_number}
                      {step.original_phrase ? ` · "${step.original_phrase}"` : ""}
                    </span>
                    <span className="timestamp-badge">
                      <Clock size={12} style={{ display: "inline", marginInlineEnd: 4 }} />
                      {step.start_sec.toFixed(0)}s – {step.end_sec.toFixed(0)}s
                    </span>
                  </div>

                  <h3 className="step-title">{step.title}</h3>

                  {step.visual_checkpoint.reference_frame_url && (
                    <FrameWithBoxes
                      src={step.visual_checkpoint.reference_frame_url}
                      alt={step.visual_checkpoint.label}
                      boxes={step.visual_checkpoint.boxes}
                    />
                  )}

                  <blockquote className="spoken-quote">
                    <strong>{recipe.cook_name}:</strong> &ldquo;{step.spoken_instruction}&rdquo;
                  </blockquote>

                  <p style={{ margin: 0 }}>{step.structured_instruction}</p>

                  {linkedCues
                    .filter((c) => c.clarified_by_cook)
                    .map((c) => (
                      <div key={c.id} className="status-banner ready" style={{ display: "grid", gap: "0.35rem" }}>
                        <span>
                          <CheckCircle2
                            size={14}
                            style={{ display: "inline", marginInlineEnd: 5, verticalAlign: "text-bottom" }}
                          />
                          {recipe.cook_name} clarified: {c.clarified_by_cook}
                        </span>
                        {c.clarification_audio_url && (
                          <audio controls src={c.clarification_audio_url} style={{ inlineSize: "100%" }} />
                        )}
                      </div>
                    ))}

                  <div className="checkpoint-list">
                    <div className="checkpoint-row">
                      <strong>Look for:</strong>
                      <span>{step.visual_checkpoint.expected_color}</span>
                    </div>
                    <div className="checkpoint-row">
                      <strong>Texture:</strong>
                      <span>{step.visual_checkpoint.expected_texture}</span>
                    </div>
                    <div className="checkpoint-row">
                      <strong>Avoid:</strong>
                      <span>{step.visual_checkpoint.failure_sign}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}
    </main>
  );
}
