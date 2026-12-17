import type {
  AskPagePayload,
  HealthStatus,
  PanCheckResult,
  PantryOptimizeResponse,
  PublicRecipePayload,
  RecipeProject,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, init);
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>("/api/health");
}

export function fetchProjects(): Promise<RecipeProject[]> {
  return requestJson<RecipeProject[]>("/api/projects");
}

export function resetDemoProject(): Promise<RecipeProject> {
  return requestJson<RecipeProject>("/api/projects/demo", { method: "POST" });
}

export function uploadRecipeVideo(formData: FormData): Promise<RecipeProject> {
  return requestJson<RecipeProject>("/api/projects/upload", {
    method: "POST",
    body: formData,
  });
}

export function submitCueClarification(
  projectId: string,
  cueId: string,
  answerText: string,
): Promise<RecipeProject> {
  return requestJson<RecipeProject>(`/api/projects/${projectId}/clarify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cue_id: cueId, answer_text: answerText }),
  });
}

export function submitVoiceClarification(
  projectId: string,
  cueId: string,
  audioBlob: Blob,
  answerText = "",
): Promise<RecipeProject> {
  const form = new FormData();
  form.append("cue_id", cueId);
  form.append("answer_text", answerText);
  form.append("audio", audioBlob, "voice-note.webm");
  return requestJson<RecipeProject>(`/api/projects/${projectId}/voice-clarify`, {
    method: "POST",
    body: form,
  });
}

export function fetchAskPage(token: string): Promise<AskPagePayload> {
  return requestJson<AskPagePayload>(`/api/ask/${encodeURIComponent(token)}`);
}

export function submitAskAnswer(
  token: string,
  cueId: string,
  answerText: string,
  audioBlob?: Blob | null,
): Promise<AskPagePayload> {
  const form = new FormData();
  form.append("cue_id", cueId);
  form.append("answer_text", answerText);
  if (audioBlob) {
    form.append("audio", audioBlob, "cook-answer.webm");
  }
  return requestJson<AskPagePayload>(`/api/ask/${encodeURIComponent(token)}`, {
    method: "POST",
    body: form,
  });
}

export function fetchPublicRecipe(projectId: string): Promise<PublicRecipePayload> {
  return requestJson<PublicRecipePayload>(`/api/public/${encodeURIComponent(projectId)}`);
}

export function submitPanCheck(
  projectId: string,
  stepNumber: number,
  photo: File,
): Promise<PanCheckResult> {
  const form = new FormData();
  form.append("step_number", String(stepNumber));
  form.append("photo", photo);
  return requestJson<PanCheckResult>(`/api/projects/${projectId}/pan-check`, {
    method: "POST",
    body: form,
  });
}

export function optimizeRecipePantry(
  projectId: string,
  ownedIngredients: string[],
  servingsMultiplier: number,
): Promise<PantryOptimizeResponse> {
  return requestJson<PantryOptimizeResponse>(`/api/projects/${projectId}/pantry-optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      owned_ingredients: ownedIngredients,
      servings_multiplier: servingsMultiplier,
    }),
  });
}
