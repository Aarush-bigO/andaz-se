export interface FrameBox {
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface TranscriptSegment {
  id: string;
  start_sec: number;
  end_sec: number;
  speaker: string;
  text: string;
  language: string;
}

export interface VagueCue {
  id: string;
  phrase: string;
  category: "quantity" | "visual_doneness" | "timing" | "technique";
  timestamp_sec: number;
  segment_id: string;
  ambiguity_score: number;
  burst_frame_urls: string[];
  boxes: FrameBox[];
  resolved_meaning: string;
  gesture_note: string;
  clarification_prompt: string;
  clarified_by_cook: string;
  clarification_audio_url?: string | null;
}

export interface VisualCheckpoint {
  label: string;
  expected_color: string;
  expected_texture: string;
  aroma_sound_cue: string;
  reference_frame_url: string;
  failure_sign: string;
  boxes: FrameBox[];
}

export interface RecipeStep {
  step_number: number;
  title: string;
  start_sec: number;
  end_sec: number;
  spoken_instruction: string;
  structured_instruction: string;
  ingredients_used: string[];
  estimated_measure: string;
  original_phrase: string;
  visual_checkpoint: VisualCheckpoint;
  cue_ids: string[];
}

export interface RecipeProject {
  id: string;
  ask_token: string;
  title: string;
  cook_name: string;
  dish_name: string;
  created_at: string;
  execution_mode: "aws-strands" | "hybrid-strands" | "demo-local";
  aws_services_used: string[];
  llm_provider_used: string;
  video_url?: string | null;
  s3_video_uri?: string | null;
  duration_sec: number;
  transcript_segments: TranscriptSegment[];
  vague_cues: VagueCue[];
  steps: RecipeStep[];
  summary_notes: string[];
}

export interface AskPagePayload {
  project_id: string;
  title: string;
  dish_name: string;
  cook_name: string;
  vague_cues: VagueCue[];
}

export interface PublicRecipePayload {
  id: string;
  title: string;
  cook_name: string;
  dish_name: string;
  created_at: string;
  execution_mode: "aws-strands" | "hybrid-strands" | "demo-local";
  aws_services_used: string[];
  video_url?: string | null;
  duration_sec: number;
  vague_cues: VagueCue[];
  steps: RecipeStep[];
  summary_notes: string[];
}

export interface PanCheckResult {
  step_number: number;
  status: "ready" | "keep_cooking" | "warning" | "demo";
  confidence: number;
  diagnosis: string;
  next_action: string;
  reference_frame_url: string;
  uploaded_photo_url: string;
  provider_used: string;
}

export interface HealthStatus {
  status: string;
  active_llm_provider: string | null;
  has_aws_s3: boolean;
  has_aws_transcribe: boolean;
  has_aws_bedrock: boolean;
  ffmpeg_available: boolean;
}

export interface PlatformItemOption {
  platform_id: string;
  platform_name: string;
  product_title: string;
  pack_amount: number;
  pack_unit: string;
  pack_price_inr: number;
  packs_needed: number;
  line_total_inr: number;
  unit_price_label: string;
  search_url: string;
}

export interface IngredientBasketItem {
  ingredient: string;
  normalized_name: string;
  needed_label: string;
  options: PlatformItemOption[];
  cheapest_platform: string;
}

export interface PlatformBasketSummary {
  platform_id: string;
  platform_name: string;
  items_subtotal_inr: number;
  delivery_fee_inr: number;
  handling_fee_inr: number;
  total_inr: number;
  eta_min: number;
  free_delivery_gap_inr: number;
  line_items: string[];
}

export interface PantryOptimizeResponse {
  project_id: string;
  all_ingredients: string[];
  missing_ingredients: string[];
  servings_multiplier: number;
  items: IngredientBasketItem[];
  platform_totals: PlatformBasketSummary[];
  split_total_inr: number;
  split_recommended: boolean;
  split_breakdown: string[];
  verdict: string;
  pricing_note: string;
}
