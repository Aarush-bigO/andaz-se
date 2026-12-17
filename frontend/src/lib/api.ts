import type { HealthStatus, PanCheckResult, RecipeProject } from "./types";

const API_BASE = "";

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
