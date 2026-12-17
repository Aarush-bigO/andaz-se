"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Flame,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Square,
  Star,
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
  submitVoiceClarification,
  uploadRecipeVideo,
} from "@/lib/api";
import type { HealthStatus, PanCheckResult, RecipeProject } from "@/lib/types";
import { AdditionalFeaturePanel } from "./AdditionalFeaturePanel";
import { FrameWithBoxes } from "./FrameWithBoxes";
import { InteractiveCueTimeline } from "./InteractiveCueTimeline";
import { PanCompareSlider } from "./PanCompareSlider";
import { PantryBasketPanel } from "./PantryBasketPanel";
import { StripeArchDiagram } from "./StripeArchDiagram";
import { StripeModularBento } from "./StripeModularBento";
import { StripeScaleGlobe } from "./StripeScaleGlobe";
import { ToastRegion, type ToastItem, type ToastVariant } from "./ToastRegion";
import { VoiceRecorderButton } from "./VoiceRecorderButton";
import { WinterCarousel, WINTER_PRESETS, type WinterPreset } from "./WinterCarousel";

type ActiveTab = "recipe" | "cues" | "pan-check" | "pantry";
type CaptureMode = "upload" | "camera";
type StepFilter = "all" | "with-cue" | "needs-clarify" | "high-gap";

const PIPELINE_STAGES = [
  "1. Upload to S3",
  "2. AWS Transcribe",
  "3. ffmpeg Frame Burst",
  "4. Strands Agent Alignment",
];

export function AndaazWorkspace() {
  const [projects, setProjects] = useState<RecipeProject[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("recipe");
  const [showAdditionalStudio, setShowAdditionalStudio] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [stepFilter, setStepFilter] = useState<StepFilter>("all");
  const [showAllDiscovery, setShowAllDiscovery] = useState<boolean>(false);
  const [liveCueCount, setLiveCueCount] = useState<number>(1428);
  const [heroTilt, setHeroTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Upload & Camera dialog state
  const uploadDialogRef = useRef<HTMLDialogElement>(null);
  const [captureMode, setCaptureMode] = useState<CaptureMode>("upload");
  const [uploading, setUploading] = useState<boolean>(false);
  const [pipelineStageIdx, setPipelineStageIdx] = useState<number>(-1);
  const [uploadTitle, setUploadTitle] = useState<string>("Maa's Winter Masala Chai");
  const [uploadDish, setUploadDish] = useState<string>("Adrak Masala Chai");
  const [uploadCook, setUploadCook] = useState<string>("Maa");
  const [uploadTranscript, setUploadTranscript] = useState<string>(
    "Pehle thoda sa paani aur kooti hui adrak daalo.\nJab tak khushboo na aaye aur rang badal jaye, ubaalte raho.\nAb andaaz se doodh aur chutki bhar chai patti daal ke pakao.",
  );
  const [videoFile, setVideoFile] = useState<File | null>(null);

  // Camera capture refs
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoChunksRef = useRef<Blob[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraRecording, setCameraRecording] = useState(false);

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
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (title: string, message: string, variant: ToastVariant = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const uploadHeadingId = useId();
  const frameHeadingId = useId();

  useEffect(() => {
    void loadInitial();
    const id = window.setInterval(() => {
      setLiveCueCount((c) => c + 1);
    }, 2400);
    return () => {
      window.clearInterval(id);
      stopCameraStream();
    };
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

  function stopCameraStream() {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
    setCameraRecording(false);
  }

  async function startCameraPreview() {
    setErrorMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Camera access is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      mediaStreamRef.current = stream;
      setCameraActive(true);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
      }
    } catch {
      setErrorMessage("Camera permission denied or no webcam found.");
    }
  }

  function toggleCameraRecording() {
    if (!mediaStreamRef.current) return;
    if (cameraRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setCameraRecording(false);
      return;
    }
    videoChunksRef.current = [];
    const rec = new MediaRecorder(mediaStreamRef.current);
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) videoChunksRef.current.push(ev.data);
    };
    rec.onstop = () => {
      const blob = new Blob(videoChunksRef.current, { type: rec.mimeType || "video/webm" });
      const recordedFile = new File([blob], "kitchen-recording.webm", { type: blob.type });
      setVideoFile(recordedFile);
      setStatusMessage("Recorded video ready! Click 'Extract Visual Recipe' below.");
      stopCameraStream();
    };
    mediaRecorderRef.current = rec;
    rec.start();
    setCameraRecording(true);
  }

  const activeProject = projects.find((p) => p.id === selectedId) ?? projects[0] ?? null;

  async function handleUploadSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!videoFile) {
      setErrorMessage("Please choose or record a cooking video first.");
      return;
    }
    setUploading(true);
    setErrorMessage("");
    setPipelineStageIdx(0);
    const timer = setInterval(() => {
      setPipelineStageIdx((prev) => (prev < 3 ? prev + 1 : prev));
    }, 1100);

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
      const msg = `Processed "${created.title}" (${created.vague_cues.length} intuitive cues caught, mode: ${created.execution_mode}).`;
      setStatusMessage(msg);
      stopCameraStream();
      setModalOpen(false);
      uploadDialogRef.current?.close();
      pushToast("Visual Recipe Ready", msg, "success");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Upload processing failed.";
      setErrorMessage(errMsg);
      pushToast("Upload Failed", errMsg, "error");
    } finally {
      clearInterval(timer);
      setPipelineStageIdx(-1);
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
      const msg = `Merged ${activeProject.cook_name}'s clarification into ${cueId}.`;
      setStatusMessage(msg);
      pushToast("Clarification Saved", msg, "success");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to save clarification.";
      setErrorMessage(errMsg);
      pushToast("Save Failed", errMsg, "error");
    } finally {
      setSavingCueId("");
    }
  }

  async function handleVoiceNoteSave(cueId: string, blob: Blob) {
    if (!activeProject) return;
    setSavingCueId(cueId);
    setErrorMessage("");
    try {
      const updated = await submitVoiceClarification(
        activeProject.id,
        cueId,
        blob,
        clarifyDrafts[cueId] || "",
      );
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      const msg = `Saved voice note from ${activeProject.cook_name} onto ${cueId}.`;
      setStatusMessage(msg);
      pushToast("Voice Note Saved", msg, "success");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Voice note upload failed.";
      setErrorMessage(errMsg);
      pushToast("Voice Upload Failed", errMsg, "error");
    } finally {
      setSavingCueId("");
    }
  }

  async function handlePanCheckSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeProject || !panFile) {
      setErrorMessage("Choose a photo of your current pan to compare.");
      pushToast("Missing Photo", "Choose a photo of your current pan first.", "warning");
      return;
    }
    setCheckingPan(true);
    setErrorMessage("");
    try {
      const result = await submitPanCheck(activeProject.id, panStepNumber, panFile);
      setPanResult(result);
      const msg = `Pan check completed for Step ${result.step_number} (${result.status}).`;
      setStatusMessage(msg);
      pushToast("Pan Check Complete", msg, result.status === "warning" ? "warning" : "success");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Pan check failed.";
      setErrorMessage(errMsg);
      pushToast("Pan Check Error", errMsg, "error");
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
      setStatusMessage("Reset Dadi's Winter Gajar Ka Halwa showcase.");
      pushToast("Demo Reset", "Restored Dadi's Winter Gajar Ka Halwa showcase.", "info");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Could not reset demo.";
      setErrorMessage(errMsg);
      pushToast("Reset Failed", errMsg, "error");
    }
  }

  function copyAskLink() {
    if (!activeProject?.ask_token) return;
    const url = `${window.location.origin}/ask/${activeProject.ask_token}`;
    void navigator.clipboard?.writeText(url);
    setStatusMessage(`Copied cook voice-question link: ${url}`);
    pushToast("Link Copied", `Share with ${activeProject.cook_name}: ${url}`, "success");
  }

  function openFrameZoom(url: string, caption: string) {
    setZoomedFrame({ url, caption });
    setModalOpen(true);
    frameDialogRef.current?.showModal();
  }

  function switchToProject(projectId: string, label?: string) {
    const found = projects.find((p) => p.id === projectId);
    if (!found) {
      pushToast("Not Loaded Yet", "Refreshing archives from backend...", "info");
      void loadInitial();
      return;
    }
    setShowAdditionalStudio(false);
    setSelectedId(found.id);
    setPanResult(null);
    if (found.steps.length > 0) setPanStepNumber(found.steps[0].step_number);
    document.getElementById("studio-workspace")?.scrollIntoView({ behavior: "smooth" });
    pushToast("Loaded Archive", label || found.title, "success");
  }

  function handleSelectPreset(preset: WinterPreset) {
    switchToProject(preset.projectId, `${preset.title} (${preset.tag})`);
  }

  const isLiveAws = Boolean(health?.active_llm_provider || health?.has_aws_s3);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSteps = (activeProject?.steps ?? []).filter((step) => {
    const linkedCues = (activeProject?.vague_cues ?? []).filter((c) =>
      step.cue_ids.includes(c.id),
    );
    if (stepFilter === "with-cue" && linkedCues.length === 0) return false;
    if (
      stepFilter === "needs-clarify" &&
      !linkedCues.some((c) => !c.clarified_by_cook)
    ) {
      return false;
    }
    if (
      stepFilter === "high-gap" &&
      !linkedCues.some((c) => c.ambiguity_score >= 0.85)
    ) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      step.title,
      step.spoken_instruction,
      step.structured_instruction,
      step.original_phrase,
      ...step.ingredients_used,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return (
    <>
      {/* Sticky Swiggy-Style Top Navigation Bar */}
      <header className="sticky-header">
        <div className="sticky-header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Flame size={20} />
            </div>
            <div>
              <h1 className="brand-title">Andaaz Se</h1>
              <p className="brand-sub">
                {activeProject ? `${activeProject.cook_name}'s Archive` : "Winter Hacks"} · AWS Strands
              </p>
            </div>
          </div>

          <search className="header-search-wrap">
            <Search size={16} className="header-search-icon" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search steps, cues, or ingredients"
              placeholder='Search steps, "thoda sa", or ingredients...'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="header-search-input"
            />
          </search>

          <div className="topbar-actions">
            <span className={`status-pill ${isLiveAws ? "live" : ""}`}>
              <Sparkles size={14} aria-hidden="true" />
              {health
                ? health.active_llm_provider
                  ? `Strands: ${health.active_llm_provider}`
                  : "Local Sandbox"
                : "Connecting..."}
            </span>

            <a href="#studio-workspace" className="btn btn-compact">
              Studio
            </a>

            <button
              type="button"
              className="btn btn-primary btn-compact"
              onClick={() => {
                setModalOpen(true);
                uploadDialogRef.current?.showModal();
              }}
            >
              Save a recipe <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="app-shell">

      {/* Editorial Hero with Stripe 3D Perspective Stage & Animated Silk Ribbon */}
      <section className="editorial-hero stripe-hero-stage" aria-labelledby="hero-heading">
        <div className="silk-ribbon-aura" aria-hidden="true" />

        <div style={{ position: "relative", zIndex: 2 }}>
          <div className="live-gdp-ticker">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>Kitchen cues preserved live:</span>
            <strong className="tabular-counter">{liveCueCount.toLocaleString()}</strong>
          </div>
          <h2 id="hero-heading" className="editorial-title">
            Some recipes
            <br />
            were never
            <br />
            <em>written.</em>
          </h2>
          <p className="editorial-copy">
            Thoda sa ghee. Andaaz se doodh. Keep their way of cooking — and the exact visual
            cues and voice that make it theirs.
          </p>
          <div className="hero-cta-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setModalOpen(true);
                uploadDialogRef.current?.showModal();
              }}
            >
              Record a family recipe <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <a href="#studio-workspace" className="btn">
              See live demo <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
          <p className="hint" style={{ marginBlockStart: "0.75rem" }}>
            A video, a conversation, a visual recipe to pass on.
          </p>
        </div>

        <div
          className="hero-visual-wrap hero-3d-perspective"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setHeroTilt({ rx: Number((-ny * 10).toFixed(2)), ry: Number((nx * 12).toFixed(2)) });
          }}
          onMouseLeave={() => setHeroTilt({ rx: 0, ry: 0 })}
        >
          <div
            className="hero-3d-plane"
            style={{
              transform: `rotateX(${heroTilt.rx}deg) rotateY(${heroTilt.ry}deg)`,
            }}
          >
            <div className="arch-showcase">
              <img
                src="/hero-kitchen.jpg"
                alt="Dadi and grandchild cooking gajar ka halwa together in a sunlit winter kitchen"
                className="arch-hero-photo"
              />
              <div className="arch-photo-vignette" aria-hidden="true" />
              <span className="arch-photo-caption">The way she showed you.</span>
            </div>

            <div className="floating-sdk-badge" aria-hidden="true">
              <code>strands.tool(&quot;detect_vague_cues&quot;)</code>
            </div>

            <div className="peek-card peek-card-3d" aria-label="Example step card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.72rem",
                  color: "var(--text-muted)",
                }}
              >
                <span style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  A STEP, WITH ITS STORY
                </span>
                <span>Example</span>
              </div>
              <p
                style={{
                  margin: "0.45rem 0 0",
                  fontFamily: "var(--font-display), Georgia, serif",
                  fontSize: "1.35rem",
                }}
              >
                &ldquo;Thoda sa desi ghee&rdquo;
              </p>
              <p style={{ margin: "0.2rem 0 0", fontSize: "0.85rem", color: "var(--sage)" }}>
                Watch the gesture ↗ <span style={{ marginInlineStart: "0.5rem" }}>00:14</span>
              </p>
              <div
                style={{
                  marginBlockStart: "0.75rem",
                  paddingBlockStart: "0.65rem",
                  borderBlockStart: "1px solid var(--border)",
                  fontSize: "0.84rem",
                  color: "var(--accent-strong)",
                }}
              >
                ? How do you know the carrots are glossy enough?
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stripe-Style Seamless Infinite Marquee Strip */}
      <div className="marquee-rail" aria-label="Featured regional dishes and AWS services">
        <div className="marquee-track">
          {[...WINTER_PRESETS, ...WINTER_PRESETS].map((p, idx) => (
            <span key={`${p.id}-${idx}`} className="marquee-chip">
              <span className="eyebrow-dot" aria-hidden="true" />
              {p.dish}
            </span>
          ))}
        </div>
      </div>

      <div className="promise-strip">
        <span>Every step has a source frame.</span>
        <span>Every &ldquo;thoda sa&rdquo; stays visual.</span>
        <span>Every voice answer merges cleanly.</span>
      </div>

      {/* Swiggy-Style 2-Column Hero Bento Cards */}
      <section className="bento-row" aria-label="Primary actions">
        <button
          type="button"
          className="bento-card"
          onClick={() => {
            setModalOpen(true);
            uploadDialogRef.current?.showModal();
          }}
        >
          <span className="bento-eyebrow">VIDEO → LIVING RECIPE</span>
          <strong className="bento-title">Preserve a Kitchen Video</strong>
          <span className="bento-sub">Upload clip or use webcam · AWS Transcribe + Strands</span>
          <span className="bento-pill">S3 + FRAME BURSTING</span>
          <span className="bento-cta">Start Recording →</span>
        </button>

        <button
          type="button"
          className="bento-card"
          onClick={() => {
            setActiveTab("pan-check");
            document.getElementById("studio-workspace")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <span className="bento-eyebrow">COOK ALONG + GROCERIES</span>
          <strong className="bento-title">Live Pan &amp; Pantry Coach</strong>
          <span className="bento-sub">Drag compare slider &amp; optimize Blinkit / Zepto / Instamart</span>
          <span className="bento-pill">REAL-TIME CHECKPOINT</span>
          <span className="bento-cta">Check My Pan →</span>
        </button>
      </section>

      {/* Swiggy-Style Horizontal Carousel */}
      <WinterCarousel
        activeProjectId={activeProject?.id}
        onSelectPreset={handleSelectPreset}
      />

      <div className="section-divider" />

      <section id="how-it-works" aria-label="How Andaaz Se works">
        <ol className="how-grid">
          <li className="how-card">
            <span className="how-num">01</span>
            <h3 className="step-title">Record the moment.</h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              Upload a phone video or record directly in the browser. Let them cook and speak
              naturally in Hindi, Hinglish, or English.
            </p>
          </li>
          <li className="how-card">
            <span className="how-num">02</span>
            <h3 className="step-title">Catch every &ldquo;thoda sa&rdquo;.</h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              AWS Transcribe + ffmpeg burst keyframes around vague cues while Strands Agents
              highlight the exact ladle, hand, or pan state.
            </p>
          </li>
          <li className="how-card">
            <span className="how-num">03</span>
            <h3 className="step-title">Verify with voice &amp; live pan check.</h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              Send a 1-tap `/ask` link so Dadi replies by voice, then snap your own pan mid-cook
              to ask &ldquo;Does my pan look right?&rdquo;
            </p>
          </li>
        </ol>
      </section>

      {/* Live Notifications */}
      <div aria-live="polite" style={{ minHeight: "1rem" }}>
        {errorMessage && (
          <div className="status-banner warning" role="alert">
            {errorMessage}
          </div>
        )}
        {!errorMessage && statusMessage && (
          <div className="status-banner info">{statusMessage}</div>
        )}
      </div>

      {/* Interactive Studio Workspace */}
      <section id="studio-workspace" aria-label="Recipe Studio">
        {loading && !activeProject ? (
          <div className="card">
            <p>Loading Andaaz Se studio...</p>
          </div>
        ) : activeProject ? (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <div className="studio-banner">
              <div>
                <span className="eyebrow">
                  <Video size={14} aria-hidden="true" />
                  {activeProject.cook_name}&apos;s Kitchen Archive &middot;{" "}
                  {activeProject.execution_mode}
                </span>
                <h2 className="step-title" style={{ fontSize: "1.65rem", marginBlockStart: "0.35rem" }}>
                  {activeProject.title}
                </h2>
                <p style={{ margin: "0.45rem 0 0", color: "var(--text-secondary)" }}>
                  {activeProject.summary_notes[0]}
                </p>
                <div className="pill-row" style={{ marginBlockStart: "0.85rem" }}>
                  {activeProject.aws_services_used.map((svc) => (
                    <span key={svc} className="pill">
                      {svc}
                    </span>
                  ))}
                </div>
                <div className="hero-cta-row" style={{ marginBlockStart: "1rem", gap: "0.6rem" }}>
                  {activeProject.ask_token && (
                    <button type="button" className="btn" onClick={copyAskLink}>
                      <Copy size={15} aria-hidden="true" />
                      Copy Cook Voice Link
                    </button>
                  )}
                  {activeProject.ask_token && (
                    <Link href={`/ask/${activeProject.ask_token}`} className="btn">
                      Open /ask Page
                    </Link>
                  )}
                  <Link href={`/r/${activeProject.id}`} className="btn">
                    <Share2 size={15} aria-hidden="true" />
                    Family View (/r)
                  </Link>
                  <button type="button" className="btn" onClick={handleResetDemo}>
                    <RefreshCw size={15} aria-hidden="true" />
                    Reset Demo
                  </button>
                </div>
              </div>

              <div className="studio-stats">
                <div className="stat-box">
                  <div className="stat-label">Visual Steps</div>
                  <div className="stat-value">{activeProject.steps.length} Checkpoints</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Intuitive Cues</div>
                  <div className="stat-value">{activeProject.vague_cues.length} Cues</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Video Length</div>
                  <div className="stat-value">{activeProject.duration_sec.toFixed(0)}s</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Strands Engine</div>
                  <div className="stat-value" style={{ fontSize: "0.9rem" }}>
                    {activeProject.llm_provider_used}
                  </div>
                </div>
              </div>
            </div>

            {projects.length > 0 && (
              <nav className="project-switcher" aria-label="Saved recipe projects">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="project-chip"
                    aria-pressed={!showAdditionalStudio && p.id === activeProject.id}
                    onClick={() => {
                      setShowAdditionalStudio(false);
                      setSelectedId(p.id);
                      setPanResult(null);
                      if (p.steps.length > 0) setPanStepNumber(p.steps[0].step_number);
                    }}
                  >
                    {p.title}
                  </button>
                ))}
                <button
                  type="button"
                  className="project-chip chip-additional"
                  aria-pressed={showAdditionalStudio}
                  onClick={() => setShowAdditionalStudio((prev) => !prev)}
                >
                  <Plus size={14} aria-hidden="true" />
                  Additional Feature
                </button>
              </nav>
            )}

            {showAdditionalStudio ? (
              <AdditionalFeaturePanel
                customProjects={projects.filter((p) => !p.id.startsWith("demo-"))}
                onOpenUploadModal={(mode) => {
                  setCaptureMode(mode);
                  setModalOpen(true);
                  uploadDialogRef.current?.showModal();
                  if (mode === "camera") void startCameraPreview();
                }}
                onSelectCustom={(cp) => switchToProject(cp.id, `Opened ${cp.title}`)}
                onCopyAskLink={(cp) => {
                  if (!cp.ask_token) return;
                  const url = `${window.location.origin}/ask/${cp.ask_token}`;
                  void navigator.clipboard?.writeText(url);
                  pushToast("Link Copied", `Share with ${cp.cook_name}: ${url}`, "success");
                }}
                onQuickCreateFromDraft={(draft) => {
                  setUploadTitle(draft.title);
                  setUploadDish(draft.dish);
                  setUploadCook(draft.cook);
                  setUploadTranscript(draft.transcript);
                  setCaptureMode("upload");
                  setModalOpen(true);
                  uploadDialogRef.current?.showModal();
                }}
              />
            ) : (
              <>
                <InteractiveCueTimeline
                  project={activeProject}
                  onJumpToStep={(n) => setPanStepNumber(n)}
                />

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
                  &ldquo;Thoda Sa&rdquo; Cues &amp; Voice Answers ({activeProject.vague_cues.length})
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
                <button
                  type="button"
                  role="tab"
                  id="tab-pantry"
                  className="tab-btn"
                  aria-selected={activeTab === "pantry"}
                  onClick={() => setActiveTab("pantry")}
                >
                  <ShoppingBag size={16} aria-hidden="true" />
                  Pantry &amp; Basket
                </button>
              </div>

              {/* Panel 1: Visual Recipe (Swiggy-Style Filter Strip + Borderless Cards) */}
              <div role="tabpanel" aria-labelledby="tab-recipe" hidden={activeTab !== "recipe"}>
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
                          background: "#120d0a",
                        }}
                      />
                    </div>
                  )}

                  <div className="filter-strip" role="group" aria-label="Filter visual steps">
                    {(
                      [
                        ["all", `All Steps (${activeProject.steps.length})`],
                        ["with-cue", 'Has "Thoda Sa" Cue'],
                        ["needs-clarify", "Needs Cook Answer"],
                        ["high-gap", "High Ambiguity 85%+"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        className="filter-pill"
                        aria-pressed={stepFilter === key}
                        onClick={() => setStepFilter(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {filteredSteps.length === 0 ? (
                    <div className="card">
                      <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                        No steps match your current filter/search.{" "}
                        <button
                          type="button"
                          className="btn"
                          style={{ marginInlineStart: "0.5rem" }}
                          onClick={() => {
                            setSearchQuery("");
                            setStepFilter("all");
                          }}
                        >
                          Clear Filters
                        </button>
                      </p>
                    </div>
                  ) : (
                    <div className="borderless-steps-grid">
                      {filteredSteps.map((step) => (
                        <article key={step.step_number} className="borderless-step-card">
                          <div className="borderless-media-wrap">
                            {step.visual_checkpoint.reference_frame_url && (
                              <FrameWithBoxes
                                src={step.visual_checkpoint.reference_frame_url}
                                alt={step.visual_checkpoint.label}
                                boxes={step.visual_checkpoint.boxes}
                                onClick={() =>
                                  openFrameZoom(
                                    step.visual_checkpoint.reference_frame_url,
                                    `Step ${step.step_number}: ${step.visual_checkpoint.label}`,
                                  )
                                }
                                ariaLabel={`Inspect reference frame for Step ${step.step_number}`}
                              />
                            )}
                            <span className="media-top-pill">
                              {step.original_phrase ? `"${step.original_phrase}"` : `Step ${step.step_number}`}
                            </span>
                            <div className="media-bottom-scrim">
                              <span>STEP {step.step_number}</span>
                              <span>
                                {step.start_sec.toFixed(0)}s – {step.end_sec.toFixed(0)}s
                              </span>
                            </div>
                          </div>

                          <div className="borderless-meta">
                            <h3 className="meta-line-title" title={step.title}>
                              {step.title}
                            </h3>
                            <div className="meta-line-trust">
                              <span className="trust-star" aria-hidden="true">
                                <Star size={11} fill="currentColor" />
                              </span>
                              <strong>Visual Checkpoint</strong>
                              <span aria-hidden="true">&middot;</span>
                              <span>{step.estimated_measure}</span>
                            </div>
                            <p className="meta-line-quote" title={step.spoken_instruction}>
                              {activeProject.cook_name}: &ldquo;{step.spoken_instruction}&rdquo;
                            </p>
                            <p className="meta-line-sub">
                              Look for: {step.visual_checkpoint.expected_color}
                            </p>

                            <div className="borderless-actions">
                              <button
                                type="button"
                                className="btn btn-compact"
                                onClick={() => {
                                  setPanStepNumber(step.step_number);
                                  setPanResult(null);
                                  setActiveTab("pan-check");
                                }}
                              >
                                <Camera size={14} aria-hidden="true" />
                                Check Pan
                              </button>
                              <button
                                type="button"
                                className="btn btn-compact"
                                onClick={() =>
                                  openFrameZoom(
                                    step.visual_checkpoint.reference_frame_url,
                                    `Step ${step.step_number}: ${step.structured_instruction}`,
                                  )
                                }
                              >
                                Full Checkpoint
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Panel 2: Vague Cue Alignment & Voice Clarification */}
              <div role="tabpanel" aria-labelledby="tab-cues" hidden={activeTab !== "cues"}>
                <div className="panel-body">
                  <div className="cues-grid">
                    {activeProject.vague_cues.map((cue) => (
                      <article key={cue.id} className="card">
                        <div className="step-header">
                          <span className="step-badge">
                            ✋ &ldquo;{cue.phrase}&rdquo; &middot; {cue.category}
                          </span>
                          <span className="timestamp-badge">
                            @{cue.timestamp_sec.toFixed(1)}s &middot; Gap{" "}
                            {Math.round(cue.ambiguity_score * 100)}%
                          </span>
                        </div>

                        {cue.burst_frame_urls.length > 0 && (
                          <div style={{ display: "grid", gap: "0.5rem" }}>
                            <FrameWithBoxes
                              src={cue.burst_frame_urls[0]}
                              alt={`Moment of ${cue.phrase}`}
                              boxes={cue.boxes}
                              onClick={() =>
                                openFrameZoom(
                                  cue.burst_frame_urls[0],
                                  `"${cue.phrase}" at ${cue.timestamp_sec.toFixed(1)}s`,
                                )
                              }
                            />
                            {cue.burst_frame_urls.length > 1 && (
                              <div className="burst-strip">
                                {cue.burst_frame_urls.map((url, idx) => (
                                  <button
                                    key={`${cue.id}-${idx}`}
                                    type="button"
                                    className="burst-thumb"
                                    onClick={() =>
                                      openFrameZoom(
                                        url,
                                        `Burst frame ${idx + 1} for "${cue.phrase}"`,
                                      )
                                    }
                                    aria-label={`Inspect burst frame ${idx + 1} for ${cue.phrase}`}
                                  >
                                    <img src={url} alt={`Burst frame ${idx + 1}`} />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <div>
                          <strong>Shown as done (never converted to fake grams):</strong>
                          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)" }}>
                            {cue.resolved_meaning}
                          </p>
                          {cue.gesture_note && (
                            <p className="hint" style={{ margin: "0.35rem 0 0" }}>
                              {cue.gesture_note}
                            </p>
                          )}
                        </div>

                        {cue.clarified_by_cook ? (
                          <div className="status-banner ready" style={{ display: "grid", gap: "0.4rem" }}>
                            <span>
                              <CheckCircle2
                                size={15}
                                style={{ display: "inline", marginInlineEnd: 6, verticalAlign: "text-bottom" }}
                              />
                              {activeProject.cook_name} answered: {cue.clarified_by_cook}
                            </span>
                            {cue.clarification_audio_url && (
                              <audio controls src={cue.clarification_audio_url} style={{ inlineSize: "100%" }} />
                            )}
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => handleClarifySubmit(e, cue.id)}
                            style={{ display: "grid", gap: "0.65rem" }}
                          >
                            <div className="field">
                              <label htmlFor={`clarify-${cue.id}`}>
                                {cue.clarification_prompt || `Ask ${activeProject.cook_name} about "${cue.phrase}"`}
                              </label>
                              <input
                                id={`clarify-${cue.id}`}
                                name={`clarify-${cue.id}`}
                                type="text"
                                placeholder="Type answer or tap Record Voice Note below..."
                                value={clarifyDrafts[cue.id] || ""}
                                onChange={(e) =>
                                  setClarifyDrafts((prev) => ({
                                    ...prev,
                                    [cue.id]: e.target.value,
                                  }))
                                }
                              />
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                              <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={savingCueId === cue.id}
                              >
                                {savingCueId === cue.id ? "Merging..." : "Save Text Answer"}
                              </button>
                              <VoiceRecorderButton
                                disabled={savingCueId === cue.id}
                                label="Record Voice Note"
                                onRecorded={(blob) => handleVoiceNoteSave(cue.id, blob)}
                              />
                            </div>
                          </form>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              </div>

              {/* Panel 3: Does My Pan Look Right? */}
              <div role="tabpanel" aria-labelledby="tab-pan" hidden={activeTab !== "pan-check"}>
                <div className="panel-body">
                  <div className="pan-check-layout">
                    <form className="card" onSubmit={handlePanCheckSubmit}>
                      <h3 className="step-title">Compare Your Pan Live</h3>
                      <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                        Upload a photo of your kadai/pan mid-recipe and Strands Agents will compare
                        it against {activeProject.cook_name}&apos;s visual checkpoint frame.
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
                        const firstStep = activeProject.steps[0];
                        if (!stepObj) return null;
                        return (
                          <>
                            {panResult?.uploaded_photo_url &&
                            stepObj.visual_checkpoint.reference_frame_url ? (
                              <PanCompareSlider
                                leftImageUrl={stepObj.visual_checkpoint.reference_frame_url}
                                leftLabel={`${activeProject.cook_name}'s Reference`}
                                rightImageUrl={panResult.uploaded_photo_url}
                                rightLabel="Your Current Pan"
                              />
                            ) : firstStep?.visual_checkpoint.reference_frame_url &&
                              stepObj.visual_checkpoint.reference_frame_url &&
                              firstStep.step_number !== stepObj.step_number ? (
                              <PanCompareSlider
                                leftImageUrl={firstStep.visual_checkpoint.reference_frame_url}
                                leftLabel={`Step ${firstStep.step_number} (Start)`}
                                rightImageUrl={stepObj.visual_checkpoint.reference_frame_url}
                                rightLabel={`Step ${stepObj.step_number} (Target)`}
                              />
                            ) : (
                              <div className="pan-compare-pair">
                                <div>
                                  <div className="hint" style={{ marginBlockEnd: "0.35rem" }}>
                                    {activeProject.cook_name}&apos;s Reference (Step{" "}
                                    {stepObj.step_number})
                                  </div>
                                  <FrameWithBoxes
                                    src={stepObj.visual_checkpoint.reference_frame_url}
                                    alt={stepObj.visual_checkpoint.label}
                                    boxes={stepObj.visual_checkpoint.boxes}
                                  />
                                </div>
                                <div>
                                  <div className="hint" style={{ marginBlockEnd: "0.35rem" }}>
                                    Your Current Pan
                                  </div>
                                  <div
                                    className="frame-box"
                                    style={{ display: "grid", placeItems: "center" }}
                                  >
                                    <span
                                      style={{
                                        color: "var(--text-muted)",
                                        fontSize: "0.85rem",
                                        padding: "1rem",
                                        textAlign: "center",
                                      }}
                                    >
                                      Upload a photo on the left to compare side-by-side
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}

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

              {/* Panel 4: Pantry & Quick-Commerce Basket */}
                  <div role="tabpanel" aria-labelledby="tab-pantry" hidden={activeTab !== "pantry"}>
                    <div className="panel-body">
                      <PantryBasketPanel project={activeProject} />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      {/* Native Upload / Record Modal Dialog */}
      <dialog
        ref={uploadDialogRef}
        className="app-dialog"
        aria-labelledby={uploadHeadingId}
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          setModalOpen(false);
          stopCameraStream();
        }}
      >
        <div className="dialog-inner">
          <div className="dialog-header">
            <h1 id={uploadHeadingId} className="dialog-title">
              Record a family recipe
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

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
            <button
              type="button"
              className={`btn ${captureMode === "upload" ? "btn-primary" : ""}`}
              onClick={() => {
                stopCameraStream();
                setCaptureMode("upload");
              }}
            >
              <Upload size={16} aria-hidden="true" />
              Upload a video
            </button>
            <button
              type="button"
              className={`btn ${captureMode === "camera" ? "btn-primary" : ""}`}
              onClick={() => {
                setCaptureMode("camera");
                void startCameraPreview();
              }}
            >
              <Video size={16} aria-hidden="true" />
              Use my camera
            </button>
          </div>

          <form onSubmit={handleUploadSubmit} style={{ display: "grid", gap: "0.9rem" }}>
            {captureMode === "upload" ? (
              <div className="field">
                <label htmlFor="video-file">Video (MP4 / MOV)</label>
                <input
                  id="video-file"
                  name="video"
                  type="file"
                  accept="video/*"
                  required={!videoFile}
                  onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                />
              </div>
            ) : (
              <div className="card" style={{ padding: "0.85rem" }}>
                <video
                  ref={previewVideoRef}
                  autoPlay
                  muted
                  playsInline
                  style={{
                    inlineSize: "100%",
                    aspectRatio: "16 / 9",
                    borderRadius: "10px",
                    background: "#0d0907",
                  }}
                />
                <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
                  <button
                    type="button"
                    className={`btn ${cameraRecording ? "btn-recording" : "btn-primary"}`}
                    onClick={toggleCameraRecording}
                    disabled={!cameraActive}
                  >
                    {cameraRecording ? <Square size={15} /> : <Video size={15} />}
                    {cameraRecording ? "Stop Recording" : "Start Recording"}
                  </button>
                  {videoFile && (
                    <span className="hint" style={{ color: "var(--sage)" }}>
                      Recorded clip attached ({Math.round(videoFile.size / 1024)} KB)
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor="recipe-title">Recipe name</label>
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
                <label htmlFor="dish-name">Dish</label>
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
                <label htmlFor="cook-name">Who is cooking?</label>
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
              <label htmlFor="manual-transcript">
                Spoken commentary fallback (if AWS Transcribe isn&apos;t configured)
              </label>
              <textarea
                id="manual-transcript"
                name="manual_transcript"
                value={uploadTranscript}
                onChange={(e) => setUploadTranscript(e.target.value)}
              />
            </div>

            {uploading && (
              <div className="pipeline-stages" aria-live="polite">
                {PIPELINE_STAGES.map((label, idx) => (
                  <div
                    key={label}
                    className={`stage-step ${idx <= pipelineStageIdx ? "active" : ""}`}
                  >
                    {label}
                  </div>
                ))}
              </div>
            )}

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
                {uploading ? "Processing with Strands..." : "Extract Visual Recipe"}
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
        onClose={() => setModalOpen(false)}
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

      <ToastRegion toasts={toasts} onDismiss={dismissToast} suppressed={modalOpen} />

      {/* Stripe-Style 3D Morphing Modular Bento Showcase */}
      <StripeModularBento
        onJumpTab={(tab) => {
          setShowAdditionalStudio(false);
          setActiveTab(tab);
          document.getElementById("studio-workspace")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Stripe-Style 3D Particle Globe & Metric Switcher */}
      <StripeScaleGlobe />

      {/* Stripe-Style Animated AWS Strands Signal Flow & Code Card */}
      <StripeArchDiagram />

      {/* Swiggy-Style Feature Promo Banner */}
      {activeProject && (
        <section className="promo-banner" aria-label="WhatsApp Voice Clarification Flow">
          <div>
            <span className="eyebrow">ZERO APP INSTALL FOR FAMILY</span>
            <h2 className="section-heading-lg" style={{ marginBlockStart: "0.4rem" }}>
              Send Dadi a 1-tap voice question link on WhatsApp
            </h2>
            <p style={{ margin: "0.5rem 0 0", color: "var(--text-secondary)", maxInlineSize: "52ch" }}>
              She opens `/ask/{activeProject.ask_token || "token"}` on her phone, sees the exact
              kadai frame, taps the mic to explain &ldquo;thoda sa&rdquo; in Hindi or English, and
              Strands Agents merge her words straight into the recipe.
            </p>
            <div className="hero-cta-row" style={{ marginBlockStart: "1.1rem" }}>
              <button type="button" className="btn btn-primary" onClick={copyAskLink}>
                <Copy size={15} aria-hidden="true" />
                Copy Cook Voice Link
              </button>
              {activeProject.ask_token && (
                <Link href={`/ask/${activeProject.ask_token}`} className="btn">
                  Preview /ask Page ↗
                </Link>
              )}
            </div>
          </div>

          <div className="promo-phone-mock" aria-hidden="true">
            <div className="phone-notch" />
            <div className="phone-screen">
              <span className="step-badge" style={{ width: "fit-content" }}>
                ✋ &ldquo;thoda sa&rdquo; · 00:14
              </span>
              <p style={{ margin: "0.35rem 0", fontSize: "0.85rem", fontWeight: 600 }}>
                Dadi, 2 spoons or 3 spoons of desi ghee for 1 kg carrots?
              </p>
              <span className="btn btn-primary btn-compact" style={{ pointerEvents: "none" }}>
                Tap Mic &amp; Answer
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Swiggy-Style 4-Column Discovery Grid (Clicks directly into each pre-built archive!) */}
      <section className="swiggy-section" aria-label="Regional winter recipes to explore">
        <h2 className="section-heading-lg" style={{ marginBlockEnd: "0.25rem" }}>
          Explore all 12 regional winter recipes across India
        </h2>
        <p className="hint" style={{ margin: "0 0 0.75rem" }}>
          Click any dish to load its full visual checkpoints, Hinglish cues, cook voice link, and Pantry basket.
        </p>
        <div className="discovery-grid">
          {(showAllDiscovery ? WINTER_PRESETS : WINTER_PRESETS.slice(0, 7)).map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={activeProject?.id === preset.projectId}
              className={`discovery-pill ${activeProject?.id === preset.projectId ? "active" : ""}`}
              onClick={() => handleSelectPreset(preset)}
            >
              {preset.dish}
            </button>
          ))}
          <button
            type="button"
            className="discovery-pill discovery-more"
            onClick={() => setShowAllDiscovery((prev) => !prev)}
          >
            {showAllDiscovery ? "Show Less" : "Show More"}{" "}
            <ChevronDown
              size={16}
              style={{
                transform: showAllDiscovery ? "rotate(180deg)" : undefined,
                transition: "transform 0.15s ease",
              }}
            />
          </button>
        </div>
      </section>

      {/* Dedicated Custom / Additional Family Dish Upload Section */}
      <section id="add-custom-recipe" className="swiggy-section" aria-label="Add additional family recipes">
        <div className="bento-row">
          <div className="card" style={{ borderColor: "var(--border-strong)" }}>
            <span className="eyebrow">CUSTOM COMMUNITY &amp; FAMILY UPLOADS</span>
            <h2 className="section-heading-lg">Add an additional dish from your kitchen</h2>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              Have another family recipe not in the 12 winter classics above? Upload any phone
              clip or record live with your webcam — ffmpeg extracts burst frames and Strands
              Agents builds its visual checkpoints &amp; cook voice link automatically.
            </p>
            <div className="hero-cta-row" style={{ marginBlockStart: "0.5rem" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setUploadTitle("Family Special Recipe");
                  setUploadDish("Home-Style Winter Dish");
                  setUploadCook("Maa");
                  setModalOpen(true);
                  uploadDialogRef.current?.showModal();
                }}
              >
                <Upload size={16} aria-hidden="true" />
                + Add Custom Family Video
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setCaptureMode("camera");
                  setModalOpen(true);
                  uploadDialogRef.current?.showModal();
                  void startCameraPreview();
                }}
              >
                <Video size={16} aria-hidden="true" />
                Record Live Webcam
              </button>
            </div>
          </div>

          <div className="card">
            <div className="step-header">
              <span className="step-badge">Your Additional Uploads</span>
              <span className="timestamp-badge">
                {projects.filter((p) => !p.id.startsWith("demo-")).length} custom
              </span>
            </div>
            {(() => {
              const customProjects = projects.filter((p) => !p.id.startsWith("demo-"));
              if (customProjects.length === 0) {
                return (
                  <p style={{ margin: 0, color: "var(--text-muted)" }}>
                    No custom family videos uploaded yet. Any video you upload or record here
                    appears in this section with its own `/ask` voice link, `/r` family page,
                    and Pantry basket.
                  </p>
                );
              }
              return (
                <div style={{ display: "grid", gap: "0.55rem" }}>
                  {customProjects.map((cp) => (
                    <button
                      key={cp.id}
                      type="button"
                      className="discovery-pill"
                      style={{ justifyContent: "space-between" }}
                      onClick={() => switchToProject(cp.id, `Opened custom upload: ${cp.title}`)}
                    >
                      <span>{cp.title}</span>
                      <span className="hint">{cp.steps.length} steps ↗</span>
                    </button>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Swiggy-Style Multi-Column Footer */}
      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <div className="brand">
              <div className="brand-mark" aria-hidden="true">
                <Flame size={18} />
              </div>
              <span className="brand-title" style={{ fontSize: "1.35rem" }}>
                Andaaz Se
              </span>
            </div>
            <p className="hint" style={{ marginBlockStart: "0.75rem", maxInlineSize: "28ch" }}>
              Built from scratch for Winter Hacks · Bharat Builds Tour by Team Infinity.
            </p>
          </div>

          <div className="footer-col">
            <h3>Explore</h3>
            <a href="#studio-workspace">Visual Studio</a>
            <a href="#how-it-works">How It Works</a>
            {activeProject && <Link href={`/r/${activeProject.id}`}>Family Recipe Card</Link>}
            {activeProject?.ask_token && (
              <Link href={`/ask/${activeProject.ask_token}`}>Cook Voice Link</Link>
            )}
          </div>

          <div className="footer-col">
            <h3>AWS Architecture</h3>
            <span>AWS Strands Agents</span>
            <span>Amazon S3 Storage</span>
            <span>AWS Transcribe (hi-IN)</span>
            <span>Amazon Bedrock Vision</span>
          </div>

          <div className="footer-col">
            <h3>Team Infinity</h3>
            <span>Aarush Bharti (@aarush_21)</span>
            <span>Vansh Parmar (@vanshparmar)</span>
            <a
              href="https://github.com/Aarush-bigO/andaz-se"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub Repository ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
}
