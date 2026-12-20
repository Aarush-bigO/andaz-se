<div align="center">

# Andaaz Se

### Visual Family Recipe Preservation Engine Powered by Amazon AWS

**Preserve *"thoda sa"*, *"andaaz se"*, and *"jab tak rang na badle"* as real visual checkpoints, not guessed gram weights.**

[![AWS Strands Agents](https://img.shields.io/badge/AWS-Strands_Agents-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](https://github.com/strands-agents/sdk-python)
[![Amazon Bedrock](https://img.shields.io/badge/Amazon_Bedrock-Nova_Pro_%26_Lite-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/bedrock/)
[![Amazon S3](https://img.shields.io/badge/Amazon_S3-Video_%26_Keyframes-569A31?style=for-the-badge&logo=amazons3&logoColor=white)](https://aws.amazon.com/s3/)
[![Amazon Transcribe](https://img.shields.io/badge/Amazon_Transcribe-hi--IN_%7C_en--IN-D13212?style=for-the-badge&logo=amazonaws&logoColor=white)](https://aws.amazon.com/transcribe/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Pytest](https://img.shields.io/badge/Pytest-5%2F5_Passing-F0B35E?style=for-the-badge&logo=pytest&logoColor=1B1410)](backend/tests/test_pipeline.py)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-E8946D?style=for-the-badge&logo=vercel&logoColor=1B1410)](https://andaz-se.vercel.app/)

<br />

> **Built from scratch for Winter Hacks 2026 | Bharat Builds Tour (WeMakeDevs x AWS Builder Center)**  
> **Team Infinity:** Aarush Bharti (`@aarush_21`) & Vansh Parmar (`@vanshparmar`)

<br />

<img src="docs/screenshots/01-hero.png" alt="Andaaz Se Hero and 12-Dish Nova Pro Cue Inspector" width="100%" />

</div>

---

## Live Links & Demo

| Deliverable | Provider | Status | Link |
| :--- | :--- | :---: | :--- |
| **Live Web App** | Vercel (`frontend`) | Live | **[https://andaz-se.vercel.app/](https://andaz-se.vercel.app/)** |
| **Live Backend API** | Render (`backend`, Free tier ~25s cold start) | Live | **[https://andaz-se-api.onrender.com/api/health](https://andaz-se-api.onrender.com/api/health)** |
| **Demo Video (1m 44s)** | YouTube (Public) | Live | **[https://youtu.be/fdOWpuu7noI](https://youtu.be/fdOWpuu7noI)** |
| **Source Repository** | GitHub (`main`) | Public | **[https://github.com/Aarush-bigO/andaz-se](https://github.com/Aarush-bigO/andaz-se)** |

---

## The Problem

When you record your dadi or mom making *gajar ka halwa* in winter, the real recipe is never in grams. It lives in quick hand gestures, oil sheen, steam cues, and Hinglish phrases like *"thoda sa desi ghee"*, *"andaaz se doodh"*, and *"jab tak rang na badle"*.

Standard AI recipe summarizers hallucinate fake gram measurements and throw away the visual moment that actually teaches a first-time cook when the dish is ready.

**Andaaz Se** keeps what they said, pins it to what the pan actually looked like, lets family cooks clarify unclear moments by voice with zero app install, and guides learners live while cooking.

---

## Live Product Showcase

### 1. Visual Checkpoint Studio & Hinglish Cue Timeline

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/02-studio-steps.png" alt="Visual Checkpoint Recipe Studio" width="100%" />
      <p align="center"><sub><b>Visual Checkpoint Recipe:</b> Real kadai frames, bounding-box focus areas, expected color/texture, aroma cues, and failure signs.</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/03-cues-timeline.png" alt="Interactive Hinglish Cue Timeline" width="100%" />
      <p align="center"><sub><b>Hinglish Cue Timeline:</b> Interactive scrubber pinning vague phrases ("thoda sa", "andaaz se", "rang chamakdar") to exact burst frames.</sub></p>
    </td>
  </tr>
</table>

### 2. Pantry Split Optimizer, Voice Chef & Interactive 3D Visuals

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/04-pantry-voice.png" alt="Pantry Split Optimizer and Voice Chef" width="100%" />
      <p align="center"><sub><b>Pantry Split &amp; Voice Chef:</b> Live per-person serving cost truth across Blinkit, Zepto, and Swiggy Instamart plus hands-free Hinglish voice concierge.</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/05-starburst-3d.png" alt="3D Radial Starburst Canvas" width="100%" />
      <p align="center"><sub><b>3D Scale Starburst &amp; India Globe:</b> Interactive 500-ray Fibonacci starburst and 1,350-dot 3D India kitchen globe with drag physics.</sub></p>
    </td>
  </tr>
  <tr>
    <td colspan="2">
      <img src="docs/screenshots/06-aws-arch.png" alt="AWS Strands and Bedrock Nova Architecture Diagram" width="100%" />
      <p align="center"><sub><b>100% Amazon AWS Architecture:</b> Animated signal-flow diagram alongside live <code>strands_recipe_agent.py</code> and <code>aws_pipeline.py</code> code inspection.</sub></p>
    </td>
  </tr>
</table>

---

## System Architecture

### 1. End-to-End AWS Pipeline

```mermaid
flowchart TB
    subgraph Client["Next.js 15 Frontend (Vercel)"]
        HERO["12-Dish Hero Cue Inspector"]
        STUDIO["Visual Studio + Cue Timeline"]
        PAN["Live Pan Check Slider"]
        PANTRY["Pantry Split + Voice Chef"]
        ASK["Zero-Install /ask/[token] Page"]
    end

    subgraph API["FastAPI Backend (Render / Local)"]
        ROUTES["REST API + Static Media Server"]
        CUE["Hinglish Cue Detector (cue_detector.py)"]
        FFMPEG["Targeted Keyframe Bursting (ffmpeg)"]
        OPT["Pantry Basket Optimizer"]
    end

    subgraph AWS["100% Amazon AWS Stack (ap-south-1)"]
        S3[("Amazon S3\nSource Video & Burst Frames")]
        TR["Amazon Transcribe\nhi-IN | en-IN | en-US Timestamps"]
        STRANDS["AWS Strands Agents\n@tool Loop + Pydantic Outputs"]
        NOVA_PRO["Amazon Bedrock\nNova Pro (Vision & Pan Check)"]
        NOVA_LITE["Amazon Bedrock\nNova Lite (Fast Voice Merge)"]
    end

    HERO & STUDIO & PAN & PANTRY & ASK --> ROUTES
    ROUTES --> S3
    S3 --> TR
    TR --> CUE
    CUE -->|"[t - 1.5s .. t + 3s]"| FFMPEG
    FFMPEG --> S3
    FFMPEG --> STRANDS
    CUE --> STRANDS
    STRANDS --> NOVA_PRO
    STRANDS --> NOVA_LITE
    ROUTES --> OPT
```

### 2. Family Voice Clarification & Live Pan Check Sequence

```mermaid
sequenceDiagram
    actor Cook as Family Cook (Dadi / Maa)
    actor Learner as First-Time Cook
    participant App as Andaaz Se UI
    participant API as FastAPI + Strands Agent
    participant Bedrock as Amazon Bedrock (Nova)

    App->>Cook: Share WhatsApp link (/ask/[token])
    Cook->>App: View exact kadai frame & record voice answer
    App->>API: POST /api/ask/{token} (audio / transcript)
    API->>Bedrock: Nova Lite merges cook's exact words
    Bedrock-->>API: Structured MergedAnswerOutput
    API-->>App: Updated step preserving verbatim phrasing

    Learner->>App: Upload mid-cook pan photo
    App->>API: POST /api/projects/{id}/pan-check
    API->>Bedrock: Nova Pro compares reference vs. learner frame
    Bedrock-->>API: Status (ready / keep_cooking / warning)
    API-->>Learner: Actionable coaching + drag compare slider
```

---

## Key Features

- **12 Pre-Built Regional Winter Archives:** Full visual checkpoints, Hinglish cues, cook voice links, and pantry splits across India (plus custom clip uploads and live webcam recording).
- **Speech-to-Cue Alignment & Targeted Bursting:** Detects vague Hinglish phrases with word-level timestamps and extracts frames right around `[t - 1.5s .. t + 3s]`.
- **1-Tap Cook Voice Loop (`/ask/[token]`):** Send a zero-install link on WhatsApp so family cooks clarify ambiguous steps by voice in their own words.
- **Does My Pan Look Right?:** Interactive before/after compare slider pitting a learner's pan photo against the reference frame.
- **Hands-Free Voice Chef:** Floating Hinglish/English voice concierge with natural Indian voice selection, quick-command chips, spoken feedback, mute/replay, and text input.
- **Pantry Basket Optimizer & Per-Head Truth:** Compares single-app vs. split carts across **Blinkit, Zepto, and Swiggy Instamart** with live `Serves N · ₹X/person` cost math and `mcp.swiggy.com/im` metadata.
- **Seamless Local Sandbox:** Works out of the box even without AWS credentials so judges and contributors can test every flow locally.

---

## 12 Pre-Built Regional Winter Archives

| Dish | City | Cook | Key Visual Cue |
| :--- | :--- | :--- | :--- |
| Gajar Ka Halwa | Delhi | Dadi | `"thoda sa"` ghee sheen & milk fill line |
| Sarson Ka Saag | Amritsar | Bebe | White makkhan melt on velvety saag |
| Adrak Masala Chai | Mumbai | Maa | Copper-amber pour steaming into kulhad |
| Gond Ke Ladoo | Jaipur | Dadi | Crisp airy pops & warm bind sheen |
| Moong Dal Halwa | Lucknow | Nani | Ghee releasing cleanly at kadai edges |
| Til-Gud Chikki | Pune | Aai | Glass-snap jaggery drop test |
| Surti Undhiyu | Ahmedabad | Ba | Muthiya glaze without over-stirring |
| Nolen Gur Payesh | Kolkata | Thakuma | Caramel palm-jaggery swirl edge |
| Pindi Chole | Chandigarh | Papaji | Tea-roasted dark masala coat |
| Ginger Pesarattu | Hyderabad | Amma | Ribbon batter & crisp golden rim |
| Ragi Mudde | Bengaluru | Ajji | Wet-finger non-stick steam test |
| Degree Filter Kaapi | Chennai | Paati | Thick micro-foam davarah crown |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Agent Orchestration** | AWS Strands Agents (`strands-agents`) with `@tool` & Pydantic structured outputs |
| **Foundation Models** | Amazon Bedrock — `amazon.nova-pro-v1:0` (vision) & `amazon.nova-lite-v1:0` (fast voice merge) |
| **Cloud Storage & Speech** | Amazon S3 (`ap-south-1`), Amazon Transcribe (`hi-IN`, `en-IN`, `en-US`) |
| **Backend** | FastAPI, Python 3.12 (`uv`), `imageio-ffmpeg`, `Pillow`, `pytest` |
| **Frontend** | Next.js 15, React 19, TypeScript, HTML5 Canvas (3D starburst, globe, falling snowflakes) |
| **Deployment** | Frontend on Vercel, Backend on Render |

---

## Quick Start

### One-Command Local Launch
```bash
cp .env.example .env
# Optional: add AWS credentials in .env for live Amazon S3, Transcribe, and Bedrock (Nova Pro / Nova Lite)
./start.sh
```

### Manual Setup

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

### Run Verification Checks
```bash
# Backend end-to-end tests (5/5 passing)
cd backend && uv run --with pytest pytest -v

# Frontend TypeScript & production build
cd frontend && npx tsc --noEmit && npm run build
```

---

## Project Structure

```text
andaz-se/
├── backend/
│   ├── app/
│   │   ├── config.py                    # AWS Bedrock (Nova Pro/Lite), S3, Transcribe settings
│   │   ├── main.py                      # FastAPI routes, upload pipeline, CORS, static media
│   │   ├── schemas.py                   # Pydantic models for steps, cues, pan check & pantry
│   │   ├── assets/                      # Real dish photography for 12 winter archives
│   │   └── services/
│   │       ├── aws_pipeline.py          # Amazon S3 upload + Transcribe hi-IN/en-IN parser
│   │       ├── cue_detector.py          # Hinglish/Hindi vague cue detector
│   │       ├── demo_seed.py             # 12 pre-built regional winter recipe seeders
│   │       ├── media_processor.py       # ffmpeg audio extraction & keyframe bursting
│   │       ├── pantry_optimizer.py      # Blinkit / Zepto / Instamart split calculator
│   │       └── strands_recipe_agent.py  # AWS Strands Agent loop + Bedrock Nova integration
│   ├── tests/test_pipeline.py           # Unit + API + real MP4 extraction tests
│   └── pyproject.toml
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx                 # Main workspace entry
│       │   ├── ask/[token]/page.tsx     # Zero-install family voice clarification route
│       │   └── r/[id]/page.tsx          # Public shareable recipe card route
│       └── components/
│           ├── AndaazWorkspace.tsx      # Core studio workspace & modals
│           ├── HeroCueInspector.tsx     # 12-dish Nova Pro cue rotator
│           ├── WinterCarousel.tsx       # Infinite circular regional dish carousel
│           ├── InteractiveCueTimeline.tsx
│           ├── PanCompareSlider.tsx
│           ├── PantryBasketPanel.tsx
│           ├── CookAlongVoiceButton.tsx # Hands-free Hinglish Voice Chef
│           ├── StripeScaleGlobe.tsx     # 500-ray 3D starburst & 1,350-dot India globe
│           ├── StripeArchDiagram.tsx    # Animated AWS Strands signal diagram
│           └── WinterSnowfall.tsx       # Continuous crystalline snowflakes
├── docs/screenshots/                    # Live Retina screenshots used in README
├── start.sh                             # One-command local launcher
└── .env.example
```

---

## Core API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Runtime health, `ffmpeg` status, and active AWS provider |
| `GET` | `/api/projects` | List all regional and custom uploaded recipe archives |
| `POST` | `/api/projects/upload` | Upload clip, burst keyframes, run cue detection & Strands Agent |
| `POST` | `/api/projects/{id}/pan-check` | Compare learner pan photo against step reference frame |
| `POST` | `/api/projects/{id}/pantry-optimize` | Compute single-app vs. split cart totals across 3 apps |
| `GET / POST` | `/api/ask/{token}` | Fetch unclear cues & submit cook voice clarifications |
| `GET` | `/api/public/{id}` | Public read-only family recipe payload (hides `ask_token`) |

---

## Team Infinity & Attribution

- **Aarush Bharti** (`@aarush_21`) — [GitHub](https://github.com/Aarush-bigO) · Full-stack architecture, AWS Strands / Bedrock Nova pipeline, frontend UX & deployment
- **Vansh Parmar** (`@vanshparmar`) — [GitHub](https://github.com/vanshparmar1) · Product flow, 12 regional winter archives, `/ask` & Pantry QA, demo prep

**AI Coding Tools Used:** Built with Antigravity (Gemini) for scaffolding, refactoring, UI polish, and testing.
