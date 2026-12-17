from __future__ import annotations

from contextlib import asynccontextmanager
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import FRAMES_DIR, UPLOADS_DIR, settings
from app.schemas import (
    AskPagePayload,
    ClarificationRequest,
    HealthStatus,
    PanCheckResult,
    PantryOptimizeRequest,
    PantryOptimizeResponse,
    PublicRecipePayload,
    RecipeProject,
    TranscriptSegment,
)
from app.services.aws_pipeline import transcribe_audio_with_aws, upload_file_to_s3
from app.services.cue_detector import detect_vague_cues_from_transcript
from app.services.demo_seed import (
    create_dadi_halwa_demo,
    find_project_by_ask_token,
    list_projects,
    load_project,
    save_project,
    seed_all_regional_demos,
)
from app.services.media_processor import (
    extract_audio_wav,
    extract_burst_frames,
    extract_uniform_keyframes,
    get_ffmpeg_path,
    probe_video_duration,
)
from app.services.strands_recipe_agent import (
    merge_cook_answer_with_strands,
    run_pan_check_with_strands,
    synthesize_recipe_with_strands,
)
from app.services.pantry_optimizer import optimize_pantry_basket


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if load_project("demo-filter-kaapi") is None or load_project("demo-gajar-halwa") is None:
        seed_all_regional_demos()
    yield


app = FastAPI(title="Andaaz Se API", version="0.2.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/media/frames", StaticFiles(directory=str(FRAMES_DIR)), name="frames")
app.mount("/media/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


@app.get("/api/health", response_model=HealthStatus)
def health() -> HealthStatus:
    ffmpeg_ok = False
    try:
        ffmpeg_ok = Path(get_ffmpeg_path()).exists()
    except Exception:
        ffmpeg_ok = False

    return HealthStatus(
        status="ok",
        active_llm_provider=settings.active_llm_provider,
        has_aws_s3=settings.has_aws_s3,
        has_aws_transcribe=settings.has_aws_s3,
        has_aws_bedrock=settings.has_aws_bedrock,
        ffmpeg_available=ffmpeg_ok,
    )


@app.get("/api/projects", response_model=list[RecipeProject])
def get_projects() -> list[RecipeProject]:
    projects = list_projects()
    if len(projects) < 12:
        projects = seed_all_regional_demos()
    return projects


@app.post("/api/projects/demo", response_model=RecipeProject)
def reset_demo() -> RecipeProject:
    seed_all_regional_demos()
    return create_dadi_halwa_demo()


@app.get("/api/projects/{project_id}", response_model=RecipeProject)
def get_project(project_id: str) -> RecipeProject:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return proj


@app.get("/api/public/{project_id}", response_model=PublicRecipePayload)
def get_public_recipe(project_id: str) -> PublicRecipePayload:
    """Read-only family recipe link stripping internal ask_token & raw S3 URIs."""
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return PublicRecipePayload(
        id=proj.id,
        title=proj.title,
        cook_name=proj.cook_name,
        dish_name=proj.dish_name,
        created_at=proj.created_at,
        execution_mode=proj.execution_mode,
        aws_services_used=proj.aws_services_used,
        video_url=proj.video_url,
        duration_sec=proj.duration_sec,
        vague_cues=proj.vague_cues,
        steps=proj.steps,
        summary_notes=proj.summary_notes,
    )


@app.post("/api/projects/upload", response_model=RecipeProject)
async def upload_cooking_video(
    video: UploadFile = File(...),
    title: str = Form("Family Winter Recipe"),
    dish_name: str = Form("Home-style Dish"),
    cook_name: str = Form("Dadi"),
    manual_transcript: str = Form(""),
) -> RecipeProject:
    project_id = f"recipe-{uuid.uuid4().hex[:8]}"
    ask_token = f"ask-{uuid.uuid4().hex[:10]}"
    ext = Path(video.filename or "video.mp4").suffix or ".mp4"
    video_filename = f"{project_id}{ext}"
    video_path = UPLOADS_DIR / video_filename

    content = await video.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded video file is empty")
    video_path.write_bytes(content)

    duration_sec = probe_video_duration(video_path)
    overview_frames = extract_uniform_keyframes(video_path, project_id, duration_sec, count=6)

    aws_services_used: list[str] = []
    s3_video_uri: str | None = None
    segments: list[TranscriptSegment] = []

    if settings.has_aws_s3:
        s3_video_uri = upload_file_to_s3(video_path, f"projects/{project_id}/{video_filename}")
        if s3_video_uri:
            aws_services_used.append("Amazon S3")

        wav_path = UPLOADS_DIR / f"{project_id}.wav"
        try:
            extract_audio_wav(video_path, wav_path)
            audio_s3_uri = upload_file_to_s3(wav_path, f"projects/{project_id}/{project_id}.wav")
            if audio_s3_uri:
                segments = transcribe_audio_with_aws(
                    audio_s3_uri=audio_s3_uri,
                    job_name=f"andaz-se-{project_id}",
                )
                aws_services_used.append("AWS Transcribe")
        except Exception:
            segments = []

    if not segments:
        raw_lines = [ln.strip() for ln in manual_transcript.splitlines() if ln.strip()]
        if not raw_lines:
            raw_lines = [
                "Kadai garam karke thoda sa ghee daalo aur masale bhuno.",
                "Jab tak rang halka sunehra na ho jaye aur khushboo aane lage, chalaate raho.",
                "Ab andaaz se paani ya doodh daal ke dheemi aanch pe pakne do.",
            ]
        slice_len = max(duration_sec / len(raw_lines), 3.0)
        for idx, line in enumerate(raw_lines, start=1):
            st = round((idx - 1) * slice_len, 2)
            et = round(min(duration_sec, idx * slice_len), 2)
            segments.append(
                TranscriptSegment(
                    id=f"seg-{idx}",
                    start_sec=st,
                    end_sec=et,
                    speaker=cook_name,
                    text=line,
                    language="hi-IN",
                )
            )

    cues = detect_vague_cues_from_transcript(segments)
    for cue in cues:
        burst_urls = extract_burst_frames(
            video_path=video_path,
            project_id=project_id,
            cue_id=cue.id,
            center_sec=cue.timestamp_sec,
            duration_sec=duration_sec,
        )
        cue.burst_frame_urls = burst_urls
        if settings.has_aws_s3:
            for url in burst_urls:
                fname = Path(url).name
                local_f = FRAMES_DIR / project_id / fname
                upload_file_to_s3(local_f, f"projects/{project_id}/frames/{fname}")

    steps, updated_cues, notes, provider_label = synthesize_recipe_with_strands(
        dish_name=dish_name,
        cook_name=cook_name,
        segments=segments,
        cues=cues,
        overview_frames=overview_frames,
    )

    if provider_label != "demo-local":
        aws_services_used.append("AWS Strands Agents")
    if "bedrock:" in provider_label:
        aws_services_used.append("Amazon Bedrock")

    mode = (
        "aws-strands"
        if ("Amazon S3" in aws_services_used and "AWS Strands Agents" in aws_services_used)
        else ("hybrid-strands" if provider_label != "demo-local" else "demo-local")
    )

    project = RecipeProject(
        id=project_id,
        ask_token=ask_token,
        title=title,
        cook_name=cook_name,
        dish_name=dish_name,
        created_at=datetime.now(timezone.utc),
        execution_mode=mode,
        aws_services_used=aws_services_used or ["Local ffmpeg + Cue Detector"],
        llm_provider_used=provider_label,
        video_url=f"/media/uploads/{video_filename}",
        s3_video_uri=s3_video_uri,
        duration_sec=duration_sec,
        transcript_segments=segments,
        vague_cues=updated_cues,
        steps=steps,
        summary_notes=notes,
    )
    save_project(project)
    return project


def _apply_cue_answer(
    proj: RecipeProject,
    cue_id: str,
    answer_text: str,
    audio_url: str | None = None,
) -> RecipeProject:
    target_cue = next((c for c in proj.vague_cues if c.id == cue_id), None)
    if target_cue is None:
        raise HTTPException(status_code=404, detail="Cue ID not found")

    cleaned = answer_text.strip()
    if cleaned:
        refined_note, updated_measure = merge_cook_answer_with_strands(
            cook_name=proj.cook_name,
            cue=target_cue,
            answer_text=cleaned,
        )
        target_cue.clarified_by_cook = cleaned
        target_cue.resolved_meaning = refined_note
        target_cue.ambiguity_score = max(0.05, round(target_cue.ambiguity_score * 0.2, 2))
        for step in proj.steps:
            if cue_id in step.cue_ids:
                step.estimated_measure = updated_measure
    elif audio_url:
        target_cue.clarified_by_cook = "Voice note recorded (play audio below)"
        target_cue.ambiguity_score = max(0.1, round(target_cue.ambiguity_score * 0.35, 2))

    if audio_url:
        target_cue.clarification_audio_url = audio_url

    save_project(proj)
    return proj


@app.post("/api/projects/{project_id}/clarify", response_model=RecipeProject)
def clarify_cue(project_id: str, req: ClarificationRequest) -> RecipeProject:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return _apply_cue_answer(proj, req.cue_id, req.answer_text)


@app.post("/api/projects/{project_id}/voice-clarify", response_model=RecipeProject)
async def voice_clarify_cue(
    project_id: str,
    cue_id: str = Form(...),
    answer_text: str = Form(""),
    audio: UploadFile | None = File(None),
) -> RecipeProject:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")

    audio_url: str | None = None
    transcribed_text = answer_text.strip()

    if audio is not None:
        raw_bytes = await audio.read()
        if raw_bytes:
            ext = Path(audio.filename or "note.webm").suffix or ".webm"
            audio_fname = f"{project_id}_{cue_id}_{uuid.uuid4().hex[:6]}{ext}"
            audio_path = UPLOADS_DIR / audio_fname
            audio_path.write_bytes(raw_bytes)
            audio_url = f"/media/uploads/{audio_fname}"

            if settings.has_aws_s3 and not transcribed_text:
                wav_path = UPLOADS_DIR / f"{project_id}_{cue_id}.wav"
                try:
                    extract_audio_wav(audio_path, wav_path)
                    s3_uri = upload_file_to_s3(wav_path, f"projects/{project_id}/voice/{wav_path.name}")
                    if s3_uri:
                        segs = transcribe_audio_with_aws(
                            audio_s3_uri=s3_uri,
                            job_name=f"andaz-voice-{uuid.uuid4().hex[:8]}",
                        )
                        transcribed_text = " ".join(s.text for s in segs).strip()
                except Exception:
                    pass

    return _apply_cue_answer(proj, cue_id, transcribed_text, audio_url=audio_url)


@app.get("/api/ask/{token}", response_model=AskPagePayload)
def get_ask_page(token: str) -> AskPagePayload:
    proj = find_project_by_ask_token(token)
    if proj is None:
        raise HTTPException(status_code=404, detail="Share link expired or not found")
    return AskPagePayload(
        project_id=proj.id,
        title=proj.title,
        dish_name=proj.dish_name,
        cook_name=proj.cook_name,
        vague_cues=proj.vague_cues,
    )


@app.post("/api/ask/{token}", response_model=AskPagePayload)
async def submit_ask_answer(
    token: str,
    cue_id: str = Form(...),
    answer_text: str = Form(""),
    audio: UploadFile | None = File(None),
) -> AskPagePayload:
    proj = find_project_by_ask_token(token)
    if proj is None:
        raise HTTPException(status_code=404, detail="Share link expired or not found")
    updated = await voice_clarify_cue(proj.id, cue_id=cue_id, answer_text=answer_text, audio=audio)
    return AskPagePayload(
        project_id=updated.id,
        title=updated.title,
        dish_name=updated.dish_name,
        cook_name=updated.cook_name,
        vague_cues=updated.vague_cues,
    )


@app.post("/api/projects/{project_id}/pan-check", response_model=PanCheckResult)
async def check_pan_photo(
    project_id: str,
    step_number: int = Form(...),
    photo: UploadFile = File(...),
) -> PanCheckResult:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")

    target_step = next((s for s in proj.steps if s.step_number == step_number), None)
    if target_step is None:
        raise HTTPException(status_code=404, detail="Step not found")

    ext = Path(photo.filename or "pan.jpg").suffix or ".jpg"
    fname = f"{project_id}_pan_step{step_number}_{uuid.uuid4().hex[:6]}{ext}"
    photo_path = UPLOADS_DIR / fname
    content = await photo.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded pan photo is empty")
    photo_path.write_bytes(content)

    return run_pan_check_with_strands(
        step=target_step,
        uploaded_photo_path=photo_path,
        uploaded_photo_url=f"/media/uploads/{fname}",
    )


@app.post("/api/projects/{project_id}/pantry-optimize", response_model=PantryOptimizeResponse)
def optimize_recipe_pantry(project_id: str, req: PantryOptimizeRequest) -> PantryOptimizeResponse:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return optimize_pantry_basket(
        project=proj,
        owned_ingredients=req.owned_ingredients,
        servings_multiplier=req.servings_multiplier,
    )
