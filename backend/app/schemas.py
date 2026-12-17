from __future__ import annotations

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class FrameBox(BaseModel):
    """Normalized 0-1000 bounding box highlighting the hand, ladle, or food cue on a frame."""

    label: str
    x1: float = Field(ge=0.0, le=1000.0)
    y1: float = Field(ge=0.0, le=1000.0)
    x2: float = Field(ge=0.0, le=1000.0)
    y2: float = Field(ge=0.0, le=1000.0)


class TranscriptWord(BaseModel):
    word: str
    start_sec: float
    end_sec: float
    confidence: float = 0.95


class TranscriptSegment(BaseModel):
    id: str
    start_sec: float
    end_sec: float
    speaker: str = "Dadi"
    text: str
    language: str = "hi-IN"


class VagueCue(BaseModel):
    id: str
    phrase: str
    category: Literal["quantity", "visual_doneness", "timing", "technique"]
    timestamp_sec: float
    segment_id: str
    ambiguity_score: float = Field(ge=0.0, le=1.0)
    burst_frame_urls: list[str] = Field(default_factory=list)
    boxes: list[FrameBox] = Field(default_factory=list)
    resolved_meaning: str = ""
    gesture_note: str = ""
    clarification_prompt: str = ""
    clarified_by_cook: str = ""
    clarification_audio_url: str | None = None


class VisualCheckpoint(BaseModel):
    label: str
    expected_color: str
    expected_texture: str
    aroma_sound_cue: str
    reference_frame_url: str
    failure_sign: str
    boxes: list[FrameBox] = Field(default_factory=list)


class RecipeStep(BaseModel):
    step_number: int
    title: str
    start_sec: float
    end_sec: float
    spoken_instruction: str
    structured_instruction: str
    ingredients_used: list[str] = Field(default_factory=list)
    estimated_measure: str = ""
    original_phrase: str = ""
    visual_checkpoint: VisualCheckpoint
    cue_ids: list[str] = Field(default_factory=list)


class ClarificationRequest(BaseModel):
    cue_id: str
    answer_text: str


class AskPagePayload(BaseModel):
    project_id: str
    title: str
    dish_name: str
    cook_name: str
    vague_cues: list[VagueCue]


class PublicRecipePayload(BaseModel):
    id: str
    title: str
    cook_name: str
    dish_name: str
    created_at: datetime
    execution_mode: Literal["aws-strands", "hybrid-strands", "demo-local"]
    aws_services_used: list[str] = Field(default_factory=list)
    video_url: str | None = None
    duration_sec: float
    vague_cues: list[VagueCue] = Field(default_factory=list)
    steps: list[RecipeStep] = Field(default_factory=list)
    summary_notes: list[str] = Field(default_factory=list)


class PanCheckResult(BaseModel):
    step_number: int
    status: Literal["ready", "keep_cooking", "warning", "demo"]
    confidence: float = Field(ge=0.0, le=1.0)
    diagnosis: str
    next_action: str
    reference_frame_url: str
    uploaded_photo_url: str
    provider_used: str


class RecipeProject(BaseModel):
    id: str
    ask_token: str = ""
    title: str
    cook_name: str = "Dadi"
    dish_name: str
    created_at: datetime
    execution_mode: Literal["aws-strands", "hybrid-strands", "demo-local"]
    aws_services_used: list[str] = Field(default_factory=list)
    llm_provider_used: str = "demo-local"
    video_url: str | None = None
    s3_video_uri: str | None = None
    duration_sec: float
    transcript_segments: list[TranscriptSegment] = Field(default_factory=list)
    vague_cues: list[VagueCue] = Field(default_factory=list)
    steps: list[RecipeStep] = Field(default_factory=list)
    summary_notes: list[str] = Field(default_factory=list)


class HealthStatus(BaseModel):
    status: str
    active_llm_provider: str | None
    has_aws_s3: bool
    has_aws_transcribe: bool
    has_aws_bedrock: bool
    ffmpeg_available: bool


class PantryOptimizeRequest(BaseModel):
    owned_ingredients: list[str] = Field(default_factory=list)
    servings_multiplier: float = Field(default=1.0, ge=0.5, le=5.0)


class PlatformItemOption(BaseModel):
    platform_id: str
    platform_name: str
    product_title: str
    pack_amount: int
    pack_unit: str
    pack_price_inr: float
    packs_needed: int
    line_total_inr: float
    unit_price_label: str
    search_url: str


class IngredientBasketItem(BaseModel):
    ingredient: str
    normalized_name: str
    needed_label: str
    options: list[PlatformItemOption] = Field(default_factory=list)
    cheapest_platform: str = ""


class PlatformBasketSummary(BaseModel):
    platform_id: str
    platform_name: str
    items_subtotal_inr: float
    delivery_fee_inr: float
    handling_fee_inr: float
    total_inr: float
    eta_min: int
    free_delivery_gap_inr: float
    line_items: list[str] = Field(default_factory=list)


class PantryOptimizeResponse(BaseModel):
    project_id: str
    all_ingredients: list[str] = Field(default_factory=list)
    missing_ingredients: list[str] = Field(default_factory=list)
    servings_multiplier: float
    items: list[IngredientBasketItem] = Field(default_factory=list)
    platform_totals: list[PlatformBasketSummary] = Field(default_factory=list)
    split_total_inr: float
    split_recommended: bool
    split_breakdown: list[str] = Field(default_factory=list)
    verdict: str
    pricing_note: str
