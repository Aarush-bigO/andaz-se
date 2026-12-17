"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  Flame,
  MessageSquarePlus,
  RefreshCw,
  Sparkles,
  Upload,
  Video,
  X,
} from "lucide-react";
import {
  fetchHealth,
  fetchProjects,
  resetDemoProject,
  submitCueClarification,
  submitPanCheck,
  uploadRecipeVideo,
} from "@/lib/api";
import type { HealthStatus, PanCheckResult, RecipeProject } from "@/lib/types";

type ActiveTab = "recipe" | "cues" | "pan-check";

export function AndaazWorkspace() {
  const [projects, setProjects] = useState<RecipeProject[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("recipe");
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Upload dialog state
  const uploadDialogRef = useRef<HTMLDialogElement>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadTitle, setUploadTitle] = useState<string>("Maa's Winter Masala Chai");
  const [uploadDish, setUploadDish] = useState<string>("Adrak Masala Chai");
  const [uploadCook, setUploadCook] = useState<string>("Maa");
  const [uploadTranscript, setUploadTranscript] = useState<string>(
    "Pehle thoda sa paani aur kooti hui adrak daalo.\nJab tak khushboo na aaye aur rang badal jaye, ubaalte raho.\nAb andaaz se doodh aur chutki bhar chai patti daal ke pakao.",
  );
  const [videoFile, setVideoFile] = useState<File | null>(null);

  // Cue clarification drafts
  const [clarifyDrafts, setClarifyDrafts] = useState<Record<string, string>>({});
  const [savingCueId, setSavingCueId] = useState<string>("");

  // Pan check state
  const [panStepNumber, setPanStepNumber] = useState<number>(2);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [checkingPan, setCheckingPan] = useState<boolean>(false);
  const [panResult, setPanResult] = useState<PanCheckResult | null>(null);

  // Frame lightbox dialog
  const frameDialogRef = useRef<HTMLDialogElement>(null);
  const [zoomedFrame, setZoomedFrame] = useState<{ url: string; caption: string } | null>(null);

  const uploadHeadingId = useId();
  const frameHeadingId = useId();

  useEffect(() => {
    void loadInitial();
  }, []);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialogs = [uploadDialogRef.current, frameDialogRef.current].filter(
      (d): d is HTMLDialogElement => Boolean(d),
    );
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const cleanups = dialogs.map((dialog) => {
      const onClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener("click", onClick);
      return () => dialog.removeEventListener("click", onClick);
    });

    return () => cleanups.forEach((fn) => fn());
  }, []);

  async function loadInitial() {
    setLoading(true);
    setErrorMessage("");
    try {
      const [projList, healthInfo] = await Promise.all([fetchProjects(), fetchHealth()]);
      setProjects(projList);
      setHealth(healthInfo);
      if (projList.length > 0) {
        setSelectedId((prev) => prev || projList[0].id);
        if (projList[0].steps.length > 1) {
          setPanStepNumber(projList[0].steps[1].step_number);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not reach backend API. Start FastAPI on port 8000.",
      );
    } finally {
      setLoading(false);
    }
  }

  const activeProject = projects.find((p) => p.id === selectedId) ?? projects[0] ?? null;

  async function handleUploadSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!videoFile) {
      setErrorMessage("Please select an MP4/MOV cooking video first.");
      return;
    }
    setUploading(true);
    setErrorMessage("");
    setStatusMessage("Extracting audio & burst frames around vague cues with ffmpeg + Strands Agents...");
    try {
      const form = new FormData();
      form.append("video", videoFile);
      form.append("title", uploadTitle);
      form.append("dish_name", uploadDish);
      form.append("cook_name", uploadCook);
      form.append("manual_transcript", uploadTranscript);

      const created = await uploadRecipeVideo(form);
      setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      setSelectedId(created.id);
      setPanResult(null);
      if (created.steps.length > 0) {
        setPanStepNumber(created.steps[0].step_number);
      }
      setStatusMessage(
        `Processed "${created.title}" (${created.vague_cues.length} vague cues detected, mode: ${created.execution_mode}).`,
      );
      uploadDialogRef.current?.close();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload processing failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleClarifySubmit(e: React.FormEvent<HTMLFormElement>, cueId: string) {
    e.preventDefault();
    if (!activeProject) return;
    const answer = (clarifyDrafts[cueId] || "").trim();
    if (!answer) return;

    setSavingCueId(cueId);
    setErrorMessage("");
    try {
      const updated = await submitCueClarification(activeProject.id, cueId, answer);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setClarifyDrafts((prev) => ({ ...prev, [cueId]: "" }));
      setStatusMessage(`Saved cook clarification for ${cueId}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save clarification.");
    } finally {
      setSavingCueId("");
    }
  }

  async function handlePanCheckSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject || !panFile) {
      setErrorMessage("Choose a photo of your current pan to check against the checkpoint.");
      return;
    }
    setCheckingPan(true);
    setErrorMessage("");
    try {
      const result = await submitPanCheck(activeProject.id, panStepNumber, panFile);
      setPanResult(result);
      setStatusMessage(`Pan check completed for Step ${result.step_number}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Pan check failed.");
    } finally {
      setCheckingPan(false);
    }
  }

  async function handleResetDemo() {
    setErrorMessage("");
    try {
      const demo = await resetDemoProject();
      setProjects((prev) => [demo, ...prev.filter((p) => p.id !== demo.id)]);
      setSelectedId(demo.id);
      setPanResult(null);
      setStatusMessage("Reset Dadi's Winter Gajar Ka Halwa demo project.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not reset demo.");
    }
  }

  function openFrameZoom(url: string, caption: string) {
    setZoomedFrame({ url, caption });
    frameDialogRef.current?.showModal();
  }

  const isLiveAws = Boolean(health?.active_llm_provider || health?.has_aws_s3);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Flame size={24} />
          </div>
          <div>
            <h1 className="brand-title">Andaaz Se</h1>
            <p className="brand-sub">
              Turn &ldquo;thoda sa&rdquo; &amp; &ldquo;andaaz se&rdquo; into visual cooking checkpoints
            </p>
          </div>
        </div>

        <div className="topbar-actions">
          <span className={`status-pill ${isLiveAws ? "live" : "demo"}`}>
            <Sparkles size={14} aria-hidden="true" />
            {health
              ? health.active_llm_provider
                ? `Strands Agents: ${health.active_llm_provider}`
                : "Local Demo Mode (add keys in .env for live LLM)"
              : "Connecting..."}
          </span>

          <button type="button" className="btn" onClick={handleResetDemo}>
            <RefreshCw size={16} aria-hidden="true" />
            Reset Halwa Demo
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => uploadDialogRef.current?.showModal()}
          >
            <Upload size={16} aria-hidden="true" />
            Upload Cooking Video
          </button>
        </div>
      </header>

      <div aria-live="polite" className="hint" style={{ minHeight: "1.25rem" }}>
        {errorMessage && (
          <div className="status-banner warning" role="alert">
            {errorMessage}
          </div>
        )}
        {!errorMessage && statusMessage && (
          <div className="status-banner info">{statusMessage}</div>
        )}
      </div>

      {loading && !activeProject ? (
        <div className="card">
          <p>Loading Andaaz Se studio...</p>
        </div>
      ) : activeProject ? (
        <>
          <section className="hero-banner" aria-label="Active recipe summary">
            <div>
              <div className="hero-eyebrow">
                <Video size={14} aria-hidden="true" />
                {activeProject.cook_name}&apos;s Kitchen Archive &middot; {activeProject.execution_mode}
              </div>
              <h2 className="hero-heading">{activeProject.title}</h2>
              <p className="hero-copy">
                {activeProject.summary_notes[0] ||
                  "Audio commentary aligned with burst keyframes around intuitive Hinglish cooking cues."}
              </p>
              <div className="pill-row" style={{ marginBlockStart: "0.9rem" }}>
                {activeProject.aws_services_used.map((svc) => (
                  <span
                    key={svc}
                    className="pill"
                    style={{
                      background: "rgba(255,255,255,0.12)",
                      color: "#fff8f0",
                      borderColor: "rgba(255,255,255,0.2)",
                    }}
                  >
                    {svc}
                  </span>
                ))}
              </div>
            </div>

            <div className="hero-meta-grid">
              <div className="hero-stat">
                <div className="hero-stat-label">Visual Steps</div>
                <div className="hero-stat-value">{activeProject.steps.length} Checkpoints</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-label">Vague Cues Caught</div>
                <div className="hero-stat-value">{activeProject.vague_cues.length} Cues</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-label">Video Length</div>
                <div className="hero-stat-value">{activeProject.duration_sec.toFixed(0)}s</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-label">Agent Engine</div>
                <div className="hero-stat-value" style={{ fontSize: "0.95rem" }}>
                  {activeProject.llm_provider_used}
                </div>
              </div>
            </div>
          </section>

          {projects.length > 1 && (
            <nav className="project-switcher" aria-label="Saved recipe projects">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="project-chip"
                  aria-pressed={p.id === activeProject.id}
                  onClick={() => {
                    setSelectedId(p.id);
                    setPanResult(null);
                    if (p.steps.length > 0) setPanStepNumber(p.steps[0].step_number);
                  }}
                >
                  {p.title}
                </button>
              ))}
            </nav>
          )}

          <div>
            <div className="tablist" role="tablist" aria-label="Recipe inspection views">
              <button
                type="button"
                role="tab"
                id="tab-recipe"
                className="tab-btn"
                aria-selected={activeTab === "recipe"}
                onClick={() => setActiveTab("recipe")}
              >
                <Flame size={16} aria-hidden="true" />
                Visual Checkpoint Recipe ({activeProject.steps.length})
              </button>
              <button
                type="button"
                role="tab"
                id="tab-cues"
                className="tab-btn"
                aria-selected={activeTab === "cues"}
                onClick={() => setActiveTab("cues")}
              >
                <MessageSquarePlus size={16} aria-hidden="true" />
                &ldquo;Thoda Sa&rdquo; Cue Alignment ({activeProject.vague_cues.length})
              </button>
              <button
                type="button"
                role="tab"
                id="tab-pan"
                className="tab-btn"
                aria-selected={activeTab === "pan-check"}
                onClick={() => setActiveTab("pan-check")}
              >
                <Camera size={16} aria-hidden="true" />
                Does My Pan Look Right?
              </button>
            </div>

            {/* Tab Panel 1: Visual Checkpoint Recipe */}
            <div
              role="tabpanel"
              aria-labelledby="tab-recipe"
              hidden={activeTab !== "recipe"}
            >
              <div className="panel-body">
                {activeProject.video_url && (
                  <div className="card">
                    <h3 className="step-title">Source Cooking Video</h3>
                    <video
                      controls
                      src={activeProject.video_url}
                      style={{
                        inlineSize: "100%",
                        maxBlockSize: "340px",
                        borderRadius: "12px",
                        background: "#120d0b",
                      }}
                    />
                  </div>
                )}

                <div className="steps-grid">
                  {activeProject.steps.map((step) => (
                    <article key={step.step_number} className="card">
                      <div className="step-header">
                        <span className="step-badge">Step {step.step_number}</span>
                        <span className="timestamp-badge">
                          <Clock size={12} style={{ display: "inline", marginInlineEnd: 4 }} />
                          {step.start_sec.toFixed(0)}s – {step.end_sec.toFixed(0)}s
                        </span>
                      </div>

                      <h3 className="step-title">{step.title}</h3>

                      {step.visual_checkpoint.reference_frame_url && (
                        <button
                          type="button"
                          className="frame-box"
                          style={{ padding: 0, cursor: "pointer" }}
                          onClick={() =>
                            openFrameZoom(
                              step.visual_checkpoint.reference_frame_url,
                              `Step ${step.step_number}: ${step.visual_checkpoint.label}`,
                            )
                          }
                          aria-label={`Inspect reference frame for Step ${step.step_number}`}
                        >
                          <img
                            src={step.visual_checkpoint.reference_frame_url}
                            alt={step.visual_checkpoint.label}
                          />
                        </button>
                      )}

                      <blockquote className="spoken-quote">
                        <strong>{activeProject.cook_name} said:</strong> &ldquo;{step.spoken_instruction}&rdquo;
                      </blockquote>

                      <p style={{ margin: 0 }}>{step.structured_instruction}</p>

                      {step.ingredients_used.length > 0 && (
                        <div className="pill-row">
                          {step.ingredients_used.map((ing) => (
                            <span key={ing} className="pill">
                              {ing}
                            </span>
                          ))}
                        </div>
                      )}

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
                          <strong>Sound/Aroma:</strong>
                          <span>{step.visual_checkpoint.aroma_sound_cue}</span>
                        </div>
                        <div className="checkpoint-row">
                          <strong>Avoid:</strong>
                          <span>{step.visual_checkpoint.failure_sign}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          setPanStepNumber(step.step_number);
                          setPanResult(null);
                          setActiveTab("pan-check");
                        }}
                      >
                        <Camera size={16} aria-hidden="true" />
                        Check My Pan Against Step {step.step_number}
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </div>

            {/* Tab Panel 2: Vague Cue Alignment & Cook Clarification */}
            <div
              role="tabpanel"
              aria-labelledby="tab-cues"
              hidden={activeTab !== "cues"}
            >
              <div className="panel-body">
                <div className="cues-grid">
                  {activeProject.vague_cues.map((cue) => (
                    <article key={cue.id} className="card">
                      <div className="step-header">
                        <span className="step-badge">
                          &ldquo;{cue.phrase}&rdquo; &middot; {cue.category}
                        </span>
                        <span className="timestamp-badge">
                          @{cue.timestamp_sec.toFixed(1)}s &middot; Ambiguity{" "}
                          {Math.round(cue.ambiguity_score * 100)}%
                        </span>
                      </div>

                      {cue.burst_frame_urls.length > 0 && (
                        <div>
                          <div className="hint" style={{ marginBlockEnd: "0.35rem" }}>
                            Burst keyframes captured around gesture:
                          </div>
                          <div className="burst-strip">
                            {cue.burst_frame_urls.map((url, idx) => (
                              <button
                                key={`${cue.id}-${idx}`}
                                type="button"
                                className="burst-thumb"
                                onClick={() =>
                                  openFrameZoom(
                                    url,
                                    `"${cue.phrase}" at ${cue.timestamp_sec.toFixed(1)}s`,
                                  )
                                }
                                aria-label={`Inspect burst frame ${idx + 1} for ${cue.phrase}`}
                              >
                                <img src={url} alt={`Burst frame around ${cue.phrase}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <strong>Visual Alignment:</strong>
                        <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)" }}>
                          {cue.resolved_meaning || "Pending visual estimation."}
                        </p>
                        {cue.gesture_note && (
                          <p className="hint" style={{ margin: "0.35rem 0 0" }}>
                            {cue.gesture_note}
                          </p>
                        )}
                      </div>

                      {cue.clarified_by_cook ? (
                        <div className="status-banner ready">
                          <CheckCircle2
                            size={15}
                            style={{ display: "inline", marginInlineEnd: 6, verticalAlign: "text-bottom" }}
                          />
                          Confirmed by {activeProject.cook_name}: {cue.clarified_by_cook}
                        </div>
                      ) : (
                        <form onSubmit={(e) => handleClarifySubmit(e, cue.id)} style={{ display: "grid", gap: "0.6rem" }}>
                          <div className="field">
                            <label htmlFor={`clarify-${cue.id}`}>
                              Quick Cook Clarification {cue.clarification_prompt ? `— ${cue.clarification_prompt}` : ""}
                            </label>
                            <input
                              id={`clarify-${cue.id}`}
                              name={`clarify-${cue.id}`}
                              type="text"
                              placeholder="e.g. 2.5 tbsp cow ghee, medium flame"
                              value={clarifyDrafts[cue.id] || ""}
                              onChange={(e) =>
                                setClarifyDrafts((prev) => ({
                                  ...prev,
                                  [cue.id]: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={savingCueId === cue.id}
                          >
                            {savingCueId === cue.id ? "Saving..." : "Lock In Measurement"}
                          </button>
                        </form>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            </div>

            {/* Tab Panel 3: Does My Pan Look Right? */}
            <div
              role="tabpanel"
              aria-labelledby="tab-pan"
              hidden={activeTab !== "pan-check"}
            >
              <div className="panel-body">
                <div className="pan-check-layout">
                  <form className="card" onSubmit={handlePanCheckSubmit}>
                    <h3 className="step-title">Compare Your Pan Live</h3>
                    <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                      Cooking a step for the first time? Upload a quick photo of your kadai/pan
                      and Strands Agents will compare it against {activeProject.cook_name}&apos;s
                      reference frame.
                    </p>

                    <div className="field">
                      <label htmlFor="pan-step-select">Which step are you on?</label>
                      <select
                        id="pan-step-select"
                        name="step_number"
                        value={panStepNumber}
                        onChange={(e) => {
                          setPanStepNumber(Number(e.target.value));
                          setPanResult(null);
                        }}
                      >
                        {activeProject.steps.map((s) => (
                          <option key={s.step_number} value={s.step_number}>
                            Step {s.step_number}: {s.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="pan-photo-input">Photo of your pan (JPG / PNG / WebP)</label>
                      <input
                        id="pan-photo-input"
                        name="photo"
                        type="file"
                        accept="image/*"
                        required
                        onChange={(e) => setPanFile(e.target.files?.[0] ?? null)}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={checkingPan}>
                      <Camera size={16} aria-hidden="true" />
                      {checkingPan ? "Comparing with Strands Vision..." : "Does My Pan Look Right?"}
                    </button>
                  </form>

                  <div className="card">
                    <h3 className="step-title">Visual Checkpoint Comparison</h3>
                    {(() => {
                      const stepObj = activeProject.steps.find(
                        (s) => s.step_number === panStepNumber,
                      );
                      if (!stepObj) return null;
                      return (
                        <>
                          <div className="pan-compare-pair">
                            <div>
                              <div className="hint" style={{ marginBlockEnd: "0.35rem" }}>
                                {activeProject.cook_name}&apos;s Reference (Step {stepObj.step_number})
                              </div>
                              <div className="frame-box">
                                {stepObj.visual_checkpoint.reference_frame_url && (
                                  <img
                                    src={stepObj.visual_checkpoint.reference_frame_url}
                                    alt={stepObj.visual_checkpoint.label}
                                  />
                                )}
                              </div>
                            </div>
                            <div>
                              <div className="hint" style={{ marginBlockEnd: "0.35rem" }}>
                                Your Current Pan
                              </div>
                              <div className="frame-box" style={{ display: "grid", placeItems: "center" }}>
                                {panResult?.uploaded_photo_url ? (
                                  <img src={panResult.uploaded_photo_url} alt="Uploaded pan state" />
                                ) : (
                                  <span style={{ color: "#d6c6b4", fontSize: "0.875rem", padding: "1rem", textAlign: "center" }}>
                                    Upload a photo on the left to compare side-by-side
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {panResult ? (
                            <div
                              className={`status-banner ${
                                panResult.status === "ready"
                                  ? "ready"
                                  : panResult.status === "warning"
                                    ? "warning"
                                    : "info"
                              }`}
                            >
                              <strong>
                                Verdict: {panResult.status.toUpperCase()} (
                                {Math.round(panResult.confidence * 100)}% confidence &middot;{" "}
                                {panResult.provider_used})
                              </strong>
                              <p style={{ margin: "0.35rem 0 0" }}>{panResult.diagnosis}</p>
                              <p style={{ margin: "0.35rem 0 0" }}>
                                <strong>Next:</strong> {panResult.next_action}
                              </p>
                            </div>
                          ) : (
                            <div className="checkpoint-list">
                              <div className="checkpoint-row">
                                <strong>Target Color:</strong>
                                <span>{stepObj.visual_checkpoint.expected_color}</span>
                              </div>
                              <div className="checkpoint-row">
                                <strong>Target Texture:</strong>
                                <span>{stepObj.visual_checkpoint.expected_texture}</span>
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}

      {/* Native Upload Modal Dialog */}
      <dialog
        ref={uploadDialogRef}
        className="app-dialog"
        aria-labelledby={uploadHeadingId}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="dialog-inner">
          <div className="dialog-header">
            <h1 id={uploadHeadingId} className="dialog-title">
              Upload Family Cooking Video
            </h1>
            <button
              type="button"
              className="btn"
              onClick={() => uploadDialogRef.current?.close()}
              aria-label="Close upload dialog"
            >
              <X size={18} aria-hidden="true" />
              Close
            </button>
          </div>

          <form onSubmit={handleUploadSubmit} style={{ display: "grid", gap: "0.95rem" }}>
            <div className="field">
              <label htmlFor="recipe-title">Recipe Title</label>
              <input
                id="recipe-title"
                name="title"
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div className="field">
                <label htmlFor="dish-name">Dish Name</label>
                <input
                  id="dish-name"
                  name="dish_name"
                  type="text"
                  required
                  value={uploadDish}
                  onChange={(e) => setUploadDish(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cook-name">Cook (e.g. Dadi / Maa)</label>
                <input
                  id="cook-name"
                  name="cook_name"
                  type="text"
                  required
                  value={uploadCook}
                  onChange={(e) => setUploadCook(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="video-file">Cooking Video (MP4 / MOV)</label>
              <input
                id="video-file"
                name="video"
                type="file"
                accept="video/*"
                required
                onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
              />
              <span className="hint">
                Uploads to Amazon S3 &amp; AWS Transcribe when configured, and runs local ffmpeg frame bursting.
              </span>
            </div>

            <div className="field">
              <label htmlFor="manual-transcript">
                Optional Spoken Commentary (used if AWS Transcribe isn&apos;t configured)
              </label>
              <textarea
                id="manual-transcript"
                name="manual_transcript"
                value={uploadTranscript}
                onChange={(e) => setUploadTranscript(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
              <button
                type="button"
                className="btn"
                onClick={() => uploadDialogRef.current?.close()}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={uploading}>
                <Upload size={16} aria-hidden="true" />
                {uploading ? "Processing Video..." : "Extract Visual Recipe"}
              </button>
            </div>
          </form>
        </div>
      </dialog>

      {/* Native Frame Zoom Dialog */}
      <dialog
        ref={frameDialogRef}
        className="app-dialog"
        aria-labelledby={frameHeadingId}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="dialog-inner">
          <div className="dialog-header">
            <h1 id={frameHeadingId} className="dialog-title">
              {zoomedFrame?.caption || "Keyframe Checkpoint"}
            </h1>
            <button
              type="button"
              className="btn"
              onClick={() => frameDialogRef.current?.close()}
              aria-label="Close frame preview"
            >
              <X size={18} aria-hidden="true" />
              Close
            </button>
          </div>
          {zoomedFrame && (
            <div className="frame-box">
              <img src={zoomedFrame.url} alt={zoomedFrame.caption} />
            </div>
          )}
        </div>
      </dialog>
    </div>
  );
}
