"use client";

import { useState } from "react";
import { Terminal } from "lucide-react";

type CodeView = "strands" | "transcribe";

export function StripeArchDiagram() {
  const [codeTab, setCodeTab] = useState<CodeView>("strands");

  return (
    <section className="stripe-rail-section dev-arch-section" aria-label="Developer architecture and AWS Strands flow">
      <div className="dev-arch-header">
        <span className="eyebrow">DEVELOPER-FIRST AWS ARCHITECTURE</span>
        <h2 className="two-tone-heading">
          Connect video, speech, and vision.{" "}
          <span>Orchestrated on AWS Strands with Amazon Nova Pro.</span>
        </h2>
      </div>

      <div className="dev-arch-grid">
        {/* Left: Micro-dot matrix + Animated orthogonal signal paths */}
        <div className="dot-matrix-stage" aria-label="Animated AWS signal flow diagram">
          <svg
            viewBox="0 0 420 280"
            className="arch-svg-lines"
            aria-hidden="true"
          >
            {/* Orthogonal rounded-elbow dashed signal lines */}
            <path
              d="M 85 60 L 165 60 Q 180 60 180 75 L 180 120"
              className="signal-line"
            />
            <path
              d="M 85 220 L 165 220 Q 180 220 180 205 L 180 160"
              className="signal-line"
            />
            <path
              d="M 240 120 L 240 75 Q 240 60 255 60 L 335 60"
              className="signal-line signal-line-alt"
            />
            <path
              d="M 240 160 L 240 205 Q 240 220 255 220 L 335 220"
              className="signal-line signal-line-alt"
            />
          </svg>

          <div className="arch-node node-tl">
            <strong>Amazon S3</strong>
            <span>Video &amp; Keyframes</span>
          </div>
          <div className="arch-node node-bl">
            <strong>AWS Transcribe</strong>
            <span>hi-IN Word Timestamps</span>
          </div>

          <div className="arch-hub-center">
            <span className="hub-glow" aria-hidden="true" />
            <strong>AWS Strands</strong>
            <span>Agent Loop + @tool</span>
          </div>

          <div className="arch-node node-tr">
            <strong>Amazon Bedrock</strong>
            <span>Nova Pro · Pan Check</span>
          </div>
          <div className="arch-node node-br">
            <strong>Pantry &amp; /ask</strong>
            <span>Voice + Cart Split</span>
          </div>
        </div>

        {/* Right: Stripe-style syntax-highlighted Code Editor + Live CLI bar */}
        <div className="code-terminal-card">
          <div className="code-topbar">
            <div style={{ display: "flex", gap: "0.45rem" }}>
              <button
                type="button"
                className={`code-tab-btn ${codeTab === "strands" ? "active" : ""}`}
                onClick={() => setCodeTab("strands")}
              >
                strands_recipe_agent.py
              </button>
              <button
                type="button"
                className={`code-tab-btn ${codeTab === "transcribe" ? "active" : ""}`}
                onClick={() => setCodeTab("transcribe")}
              >
                aws_pipeline.py
              </button>
            </div>
            <span className="hint" style={{ fontSize: "0.74rem" }}>
              Python 3.12
            </span>
          </div>

          <pre className="code-pre">
            <code>
              {codeTab === "strands"
                ? `from strands import Agent, tool
from strands.models.bedrock import BedrockModel

@tool
def align_hinglish_cues() -> list[dict]:
    """Align 'thoda sa' & 'andaaz se' timestamps."""
    return [c.model_dump() for c in cues]

agent = Agent(
    model=BedrockModel(
        model_id="amazon.nova-pro-v1:0",
        region_name="ap-south-1",
    ),
    tools=[align_hinglish_cues],
    structured_output_model=AgentRecipeSynthesis,
)
result = agent(frame_and_transcript_blocks)`
                : `import boto3

s3 = boto3.client("s3", region_name="ap-south-1")
s3.upload_file("kitchen.mp4", bucket, s3_key)

transcribe = boto3.client("transcribe", region_name="ap-south-1")
transcribe.start_transcription_job(
    TranscriptionJobName=job_name,
    Media={"MediaFileUri": audio_s3_uri},
    IdentifyMultipleLanguages=True,
    LanguageOptions=["hi-IN", "en-IN", "en-US"],
)

# Synthesize visual cues with Amazon Bedrock (Nova Pro / Lite)
bedrock = boto3.client("bedrock-runtime", region_name="ap-south-1")`}
            </code>
          </pre>

          <div className="vim-status-bar">
            <span className="vim-mode">LIVE</span>
            <span>
              <Terminal size={12} style={{ display: "inline", marginInlineEnd: 5 }} />
              $ uv run uvicorn app.main:app --port 8001
            </span>
            <span style={{ color: "var(--sage)" }}>200 OK</span>
          </div>
        </div>
      </div>
    </section>
  );
}
