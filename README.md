# Andaaz Se

> Turn unstructured family cooking videos (*"thoda sa"*, *"andaaz se"*, *"jab tak rang na badle"*) into verifiable, step-by-step visual recipes using **AWS Strands Agents**, **Amazon S3**, **Amazon Transcribe**, and **Amazon Bedrock (Amazon Nova Pro & Nova Lite)**.

Built from scratch for **Winter Hacks | Bharat Builds Tour** (WeMakeDevs × AWS Builder Center) by **Team Infinity** (`@aarush_21`, `@vanshparmar`).

## The Problem
When you record your dadi or mom making *gajar ka halwa* in winter, the real recipe isn't written in grams. It lives in hand gestures, oil sheen, steam texture, and phrases like *"thoda sa desi ghee"* or *"andaaz se doodh"*. Standard AI recipe summarizers hallucinate fake gram measurements and lose the visual truth.

## What Makes Andaaz Se Different
1. **12 Pre-Built Regional Winter Archives:** From Delhi's *Gajar Ka Halwa* and Amritsar's *Sarson Ka Saag* to Kolkata's *Nolen Gur Payesh* and Chennai's *Degree Filter Kaapi*, plus custom family clip uploads and live webcam recording.
2. **Speech-to-Cue Alignment (`Amazon Transcribe` + word-level timestamps):** Detects vague Hinglish, Hindi, and English cooking cues with exact start/end timestamps.
3. **Targeted Keyframe Bursting (`ffmpeg`):** Extracts high-resolution visual frames `[t - 1.5s .. t + 3s]` specifically around each vague cue so nothing hidden by hand gestures is missed.
4. **Agentic Verification (`AWS Strands Agents` + `Amazon Bedrock`):** Orchestrates multimodal analysis with **Amazon Nova Pro** (`amazon.nova-pro-v1:0`) for frame/pan vision and **Amazon Nova Lite** (`amazon.nova-lite-v1:0`) for fast voice-answer merging.
5. **1-Tap Cook Voice Loop (`/ask/[token]`):** Send a zero-install WhatsApp link so family cooks see the exact kadai frame, tap the mic to explain *"thoda sa"*, and merge their exact words into the step.
6. **"Does My Pan Look Right?" Live Check:** Upload a photo of your pan mid-cook to compare side-by-side with an interactive drag curtain against the reference frame.
7. **Hands-Free Voice Chef (Cook-Along Mode):** Floating Hinglish/English voice concierge with natural Indian voice selection, quick-command chips, spoken guidance, mute/replay, and text fallback.
8. **Pantry Basket Optimizer & Per-Head Truth:** Computes exact pack sizes, single-app vs. split-cart totals across **Blinkit, Zepto, and Swiggy Instamart**, live `Serves N · ₹X/person` cost truth, and Swiggy Instamart MCP (`mcp.swiggy.com/im`) metadata.

## 100% Amazon AWS Stack
- **Agent Orchestration:** AWS Strands Agents (`strands-agents`)
- **Multimodal Foundation Models:** Amazon Bedrock (`amazon.nova-pro-v1:0` vision & reasoning, `amazon.nova-lite-v1:0` fast clarification merge)
- **Cloud Storage & Speech:** Amazon S3, Amazon Transcribe (`hi-IN`, `en-IN`, `en-US`) with seamless local fallback mode when AWS keys aren't set
- **Backend:** FastAPI + Python 3.12 (`uv`) + `imageio-ffmpeg` + `Pillow`
- **Frontend:** Next.js 15 + React 19 + TypeScript

## Quick Start

### One-Command Start
```bash
cp .env.example .env
# Add AWS credentials in .env to enable live Amazon S3, Transcribe, and Bedrock (Nova Pro / Nova Lite)
./start.sh
```

### Manual Start
**Backend (`http://127.0.0.1:8001`):**
```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8001
```

**Frontend (`http://localhost:3000`):**
```bash
cd frontend
npm install
npm run dev
```

### Run Backend Tests
```bash
cd backend
uv run --with pytest pytest -v
```
