# Andaaz Se

> Turn unstructured family cooking videos (*"thoda sa"*, *"andaaz se"*, *"jab tak rang na badle"*) into verifiable, step-by-step visual recipes using **AWS Transcribe**, **Amazon S3**, and **AWS Strands Agents**.

Built from scratch for **Winter Hacks | Bharat Builds Tour** (WeMakeDevs × AWS Builder Center) by **Team Infinity** (`@aarush_21`, `@vanshparmar`).

## What Makes Andaaz Se Different
When someone records their dadi or mom making *gajar ka halwa*, the real measurements aren't in grams—they're in hand gestures and visual cues:
1. **Speech-to-Cue Alignment (`AWS Transcribe` + word-level timestamps):** Detects vague Hinglish/Hindi/English cooking cues (*"thoda sa"*, *"andaaz se"*, *"chutki bhar"*, *"jab tak rang na badle"*).
2. **Targeted Keyframe Bursting (`ffmpeg`):** Extracts high-resolution visual frames `[t - 1.5s .. t + 3s]` specifically around each vague cue so nothing hidden by gestures is lost.
3. **Agentic Verification (`AWS Strands Agents`):** Orchestrates multimodal analysis (Amazon Bedrock Claude, Anthropic API, or OpenAI API), flags ambiguous steps for 1-tap cook clarification, and builds **Visual Checkpoint Recipes**.
4. **"Does My Pan Look Right?" Live Check:** First-time cooks can upload a photo of their pan mid-step to compare side-by-side against the reference frame from the original video.

## Tech Stack
- **Agent Orchestration:** AWS Strands Agents (`strands-agents`)
- **Cloud Storage & Speech:** Amazon S3, AWS Transcribe (with local fallback mode when keys aren't set)
- **LLM / Vision Providers:** Amazon Bedrock (Claude), Anthropic API, or OpenAI API
- **Backend:** FastAPI + Python (`uv`) + `imageio-ffmpeg` + `Pillow`
- **Frontend:** Next.js 15 + React 19 + TypeScript

## Quick Start

### 1. Configure Environment
```bash
cp .env.example .env
# Fill in ANTHROPIC_API_KEY, OPENAI_API_KEY, or AWS credentials (S3 + Transcribe + Bedrock)
```

### 2. Run Backend (`http://127.0.0.1:8000`)
```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### 3. Run Frontend (`http://localhost:3000`)
```bash
cd frontend
npm install
npm run dev
```

### 4. Run Backend Tests
```bash
cd backend
uv run --with pytest pytest -v
```
