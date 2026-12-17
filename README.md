# Andaaz Se

> Turn unstructured family cooking videos (*"thoda sa"*, *"andaaz se"*, *"jab tak rang na badle"*) into verifiable, step-by-step visual recipes using **AWS Transcribe**, **Amazon S3**, and **AWS Strands Agents**.

Built for **Winter Hacks | Bharat Builds Tour** (WeMakeDevs × AWS Builder Center) by **Team Infinity** (`@aarush_21`, `@vanshparmar`).

## What Makes Andaaz Se Different
When someone records their dadi or mom making *gajar ka halwa*, the real measurements aren't in grams—they're in hand gestures and visual cues:
1. **Speech-to-Cue Alignment (`AWS Transcribe` + word-level timestamps):** Detects vague Hinglish/Hindi/English cooking cues (*"thoda sa"*, *"andaaz se"*, *"halka bhura"*, *"a little bit"*).
2. **Targeted Keyframe Bursting:** Extracts high-resolution visual frames right around each vague cue and state transition so nothing hidden by gestures is lost.
3. **Agentic Verification (`AWS Strands Agents`):** Orchestrates multimodal analysis (Amazon Bedrock / Anthropic Claude / OpenAI), flags ambiguous steps for 1-tap voice/text clarification, and outputs **Visual Checkpoint Recipes**.
4. **"Does My Pan Look Right?" Cook-Along Check:** First-time cooks can upload a photo of their pan mid-step to compare against the reference frame from the original video.

## Tech Stack
- **Agent Orchestration:** AWS Strands Agents (`strands-agents`)
- **Cloud Storage & Speech:** Amazon S3, AWS Transcribe (with local fallback mode for offline testing)
- **LLM / Vision Providers:** Amazon Bedrock (Claude), Anthropic API, or OpenAI API
- **Backend:** FastAPI + Python (`uv`)
- **Frontend:** Next.js + TypeScript
