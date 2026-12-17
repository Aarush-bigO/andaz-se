from __future__ import annotations

from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field
from strands import Agent, tool
from strands.models.anthropic import AnthropicModel
from strands.models.bedrock import BedrockModel
from strands.models.openai import OpenAIModel

from app.config import FRAMES_DIR, settings
from app.schemas import (
    FrameBox,
    PanCheckResult,
    RecipeStep,
    TranscriptSegment,
    VagueCue,
    VisualCheckpoint,
)


class SynthesizedCueResolution(BaseModel):
    cue_id: str
    resolved_meaning: str
    gesture_note: str
    clarification_prompt: str
    focus_box: FrameBox | None = None


class SynthesizedStep(BaseModel):
    step_number: int
    title: str
    start_sec: float
    end_sec: float
    spoken_instruction: str
    structured_instruction: str
    ingredients_used: list[str]
    estimated_measure: str
    original_phrase: str
    cue_ids: list[str] = Field(default_factory=list)
    checkpoint_label: str
    expected_color: str
    expected_texture: str
    aroma_sound_cue: str
    failure_sign: str
    reference_frame_url: str
    focus_box: FrameBox | None = None


class AgentRecipeSynthesis(BaseModel):
    dish_name: str
    cue_resolutions: list[SynthesizedCueResolution]
    steps: list[SynthesizedStep]
    summary_notes: list[str]


class MergedAnswerOutput(BaseModel):
    refined_note: str
    updated_measure: str
    resolved: bool


class PanCheckLLMOutput(BaseModel):
    status: Literal["ready", "keep_cooking", "warning"]
    confidence: float = Field(ge=0.0, le=1.0)
    diagnosis: str
    next_action: str


def build_strands_model():
    provider = settings.active_llm_provider
    if provider == "bedrock":
        return BedrockModel(
            region_name=settings.aws_region,
            model_id=settings.bedrock_model_id,
            max_tokens=4096,
        ), f"bedrock:{settings.bedrock_model_id}"
    if provider == "anthropic":
        return AnthropicModel(
            client_args={"api_key": settings.anthropic_api_key},
            model_id=settings.anthropic_model_id,
            max_tokens=4096,
        ), f"anthropic:{settings.anthropic_model_id}"
    if provider == "openai":
        return OpenAIModel(
            client_args={"api_key": settings.openai_api_key},
            model_id=settings.openai_model_id,
        ), f"openai:{settings.openai_model_id}"
    return None, "demo-local"


def _url_to_local_frame_path(frame_url: str) -> Path | None:
    prefix = "/media/frames/"
    if not frame_url.startswith(prefix):
        return None
    rel = frame_url[len(prefix) :]
    candidate = (FRAMES_DIR / rel).resolve()
    if not str(candidate).startswith(str(FRAMES_DIR.resolve())):
        return None
    return candidate if candidate.exists() else None


def _image_content_block(image_path: Path) -> dict | None:
    if not image_path.exists():
        return None
    suffix = image_path.suffix.lower().lstrip(".")
    fmt = "jpeg" if suffix in ("jpg", "jpeg") else suffix
    if fmt not in ("png", "jpeg", "gif", "webp"):
        fmt = "jpeg"
    return {
        "image": {
            "format": fmt,
            "source": {"bytes": image_path.read_bytes()},
        }
    }


def synthesize_recipe_with_strands(
    dish_name: str,
    cook_name: str,
    segments: list[TranscriptSegment],
    cues: list[VagueCue],
    overview_frames: list[tuple[float, str]],
) -> tuple[list[RecipeStep], list[VagueCue], list[str], str]:
    """
    Use AWS Strands Agents to align Hindi/Hinglish/English commentary with extracted
    keyframes, preserving literal colloquial measures and locating visual focus boxes.
    """
    model, provider_label = build_strands_model()

    if model is None:
        return _deterministic_fallback_synthesis(dish_name, segments, cues, overview_frames)

    @tool
    def get_transcript_timeline() -> list[dict]:
        """Return all timestamped spoken segments from the cooking video."""
        return [s.model_dump() for s in segments]

    @tool
    def get_detected_vague_cues() -> list[dict]:
        """Return vague phrases ('thoda sa', 'andaaz se', etc.) with burst frame URLs."""
        return [c.model_dump() for c in cues]

    @tool
    def list_overview_keyframes() -> list[dict]:
        """Return evenly spaced overview keyframe timestamps and URLs."""
        return [{"timestamp_sec": ts, "frame_url": url} for ts, url in overview_frames]

    agent = Agent(
        model=model,
        tools=[get_transcript_timeline, get_detected_vague_cues, list_overview_keyframes],
        structured_output_model=AgentRecipeSynthesis,
        system_prompt=(
            "You are Andaaz Se, a culinary preservation agent powered by AWS Strands Agents. "
            "Preserve intuitive home-cooking commentary ('thoda sa', 'andaaz se', 'chutki bhar') "
            "verbatim alongside visual cues rather than inventing fake precision. "
            "For each vague cue and recipe step, pick the closest reference_frame_url from the "
            "provided frames and provide a normalized 0-1000 focus_box highlighting the hand, "
            "spoon, kadai, or ingredient transition in that frame."
        ),
    )

    content_blocks: list[dict] = [
        {
            "text": (
                f"Dish: {dish_name}\nCook: {cook_name}\n"
                "Call the tools to inspect the timestamped transcript and detected vague cues, "
                "examine the attached frames, preserve original spoken phrases in original_phrase, "
                "and output ordered RecipeSteps with visual checkpoints and focus_box coordinates."
            )
        }
    ]

    attached_urls: list[str] = []
    for cue in cues[:4]:
        if cue.burst_frame_urls:
            attached_urls.append(cue.burst_frame_urls[min(1, len(cue.burst_frame_urls) - 1)])
    for _, url in overview_frames:
        if url not in attached_urls and len(attached_urls) < 8:
            attached_urls.append(url)

    for url in attached_urls:
        p = _url_to_local_frame_path(url)
        if p:
            block = _image_content_block(p)
            if block:
                content_blocks.append({"text": f"Frame URL: {url}"})
                content_blocks.append(block)

    result = agent(content_blocks)
    synthesis: AgentRecipeSynthesis = result.structured_output

    resolution_map = {r.cue_id: r for r in synthesis.cue_resolutions}
    updated_cues: list[VagueCue] = []
    for cue in cues:
        res = resolution_map.get(cue.id)
        if res:
            updated_cues.append(
                cue.model_copy(
                    update={
                        "resolved_meaning": res.resolved_meaning,
                        "gesture_note": res.gesture_note,
                        "clarification_prompt": res.clarification_prompt,
                        "boxes": [res.focus_box] if res.focus_box else [],
                    }
                )
            )
        else:
            updated_cues.append(cue)

    fallback_frame = overview_frames[0][1] if overview_frames else ""
    steps: list[RecipeStep] = []
    for s in synthesis.steps:
        ref_url = s.reference_frame_url or fallback_frame
        steps.append(
            RecipeStep(
                step_number=s.step_number,
                title=s.title,
                start_sec=s.start_sec,
                end_sec=s.end_sec,
                spoken_instruction=s.spoken_instruction,
                structured_instruction=s.structured_instruction,
                ingredients_used=s.ingredients_used,
                estimated_measure=s.estimated_measure,
                original_phrase=s.original_phrase,
                cue_ids=s.cue_ids,
                visual_checkpoint=VisualCheckpoint(
                    label=s.checkpoint_label,
                    expected_color=s.expected_color,
                    expected_texture=s.expected_texture,
                    aroma_sound_cue=s.aroma_sound_cue,
                    reference_frame_url=ref_url,
                    failure_sign=s.failure_sign,
                    boxes=[s.focus_box] if s.focus_box else [],
                ),
            )
        )

    return steps, updated_cues, synthesis.summary_notes, provider_label


def _deterministic_fallback_synthesis(
    dish_name: str,
    segments: list[TranscriptSegment],
    cues: list[VagueCue],
    overview_frames: list[tuple[float, str]],
) -> tuple[list[RecipeStep], list[VagueCue], list[str], str]:
    """Local deterministic pipeline when no LLM API key is configured yet."""
    cues_by_seg: dict[str, list[VagueCue]] = {}
    updated_cues: list[VagueCue] = []
    for cue in cues:
        default_box = FrameBox(label=cue.phrase, x1=260, y1=200, x2=740, y2=780)
        enriched = cue.model_copy(
            update={
                "resolved_meaning": (
                    f"Captured verbatim as '{cue.phrase}' around {cue.timestamp_sec}s "
                    "(configure ANTHROPIC_API_KEY or Bedrock for Strands Vision)."
                ),
                "gesture_note": f"Extracted {len(cue.burst_frame_urls)} burst frames around '{cue.phrase}'.",
                "boxes": [default_box] if cue.burst_frame_urls else [],
            }
        )
        updated_cues.append(enriched)
        cues_by_seg.setdefault(cue.segment_id, []).append(enriched)

    steps: list[RecipeStep] = []
    for idx, seg in enumerate(segments, start=1):
        seg_cues = cues_by_seg.get(seg.id, [])
        ref_frame = ""
        if seg_cues and seg_cues[0].burst_frame_urls:
            ref_frame = seg_cues[0].burst_frame_urls[0]
        elif overview_frames:
            ref_frame = overview_frames[min(idx - 1, len(overview_frames) - 1)][1]

        phrase = seg_cues[0].phrase if seg_cues else "as shown"
        steps.append(
            RecipeStep(
                step_number=idx,
                title=f"Stage {idx}: Follow Spoken Cue",
                start_sec=seg.start_sec,
                end_sec=seg.end_sec,
                spoken_instruction=seg.text,
                structured_instruction=seg.text,
                ingredients_used=[],
                estimated_measure=phrase,
                original_phrase=phrase,
                cue_ids=[c.id for c in seg_cues],
                visual_checkpoint=VisualCheckpoint(
                    label=f"Frame check at {seg.start_sec:.1f}s",
                    expected_color="Match reference frame shade",
                    expected_texture="Check moisture & consistency against frame",
                    aroma_sound_cue="Listen for gentle sizzle before moving on",
                    reference_frame_url=ref_frame,
                    failure_sign="Browning too fast or sticking to bottom",
                    boxes=[FrameBox(label=phrase, x1=260, y1=200, x2=740, y2=780)] if ref_frame else [],
                ),
            )
        )

    notes = [
        f"Processed {len(segments)} transcript segments and {len(updated_cues)} intuitive cues locally.",
        "Configure ANTHROPIC_API_KEY, OPENAI_API_KEY, or AWS Bedrock in .env for live Strands Vision.",
    ]
    return steps, updated_cues, notes, "demo-local"


def merge_cook_answer_with_strands(
    cook_name: str,
    cue: VagueCue,
    answer_text: str,
) -> tuple[str, str]:
    """Merge a cook's voice/text answer back into the recipe preserving their exact words."""
    model, _ = build_strands_model()
    if model is None:
        return f"{cook_name} noted: {answer_text}", answer_text

    agent = Agent(
        model=model,
        structured_output_model=MergedAnswerOutput,
        system_prompt=(
            "You merge a family cook's clarification into a recipe step. "
            "Keep their exact phrasing and household units verbatim without inventing extra precision."
        ),
    )
    res = agent(
        f"Cook: {cook_name}\nOriginal phrase: {cue.phrase}\n"
        f"Question: {cue.clarification_prompt}\nAnswer: {answer_text}"
    )
    parsed: MergedAnswerOutput = res.structured_output
    return parsed.refined_note, parsed.updated_measure


def run_pan_check_with_strands(
    step: RecipeStep,
    uploaded_photo_path: Path,
    uploaded_photo_url: str,
) -> PanCheckResult:
    """Compare a beginner's current pan photo against the step's reference frame."""
    model, provider_label = build_strands_model()
    ref_path = _url_to_local_frame_path(step.visual_checkpoint.reference_frame_url)

    if model is None:
        return PanCheckResult(
            step_number=step.step_number,
            status="demo",
            confidence=0.82,
            diagnosis=(
                f"Local preview mode: Your photo was received for Step {step.step_number} "
                f"({step.title}). Target state is '{step.visual_checkpoint.expected_color}' — "
                f"{step.visual_checkpoint.expected_texture}."
            ),
            next_action=(
                "Add ANTHROPIC_API_KEY, OPENAI_API_KEY, or AWS Bedrock credentials in .env "
                "for live side-by-side Strands Vision comparison."
            ),
            reference_frame_url=step.visual_checkpoint.reference_frame_url,
            uploaded_photo_url=uploaded_photo_url,
            provider_used=provider_label,
        )

    agent = Agent(
        model=model,
        structured_output_model=PanCheckLLMOutput,
        system_prompt=(
            "You are Andaaz Se's live cook-along coach. Compare the reference frame from "
            "the master cook's video (Image 1, if provided) against the beginner's current "
            "pan photo (Image 2). Decide if the dish is ready for the next step ('ready'), "
            "needs more time ('keep_cooking'), or is at risk of burning/splitting ('warning')."
        ),
    )

    blocks: list[dict] = [
        {
            "text": (
                f"Step {step.step_number}: {step.title}\n"
                f"Instruction: {step.structured_instruction}\n"
                f"Expected visual checkpoint: {step.visual_checkpoint.label}\n"
                f"Expected color: {step.visual_checkpoint.expected_color}\n"
                f"Expected texture: {step.visual_checkpoint.expected_texture}\n"
                f"Failure sign: {step.visual_checkpoint.failure_sign}\n"
                "Compare Image 1 (reference) and Image 2 (cook's current pan)."
            )
        }
    ]
    if ref_path:
        ref_block = _image_content_block(ref_path)
        if ref_block:
            blocks.append({"text": "Image 1 (Master Cook Reference Frame):"})
            blocks.append(ref_block)

    user_block = _image_content_block(uploaded_photo_path)
    if user_block:
        blocks.append({"text": "Image 2 (Beginner's Current Pan Photo):"})
        blocks.append(user_block)

    res = agent(blocks)
    parsed: PanCheckLLMOutput = res.structured_output

    return PanCheckResult(
        step_number=step.step_number,
        status=parsed.status,
        confidence=parsed.confidence,
        diagnosis=parsed.diagnosis,
        next_action=parsed.next_action,
        reference_frame_url=step.visual_checkpoint.reference_frame_url,
        uploaded_photo_url=uploaded_photo_url,
        provider_used=provider_label,
    )
