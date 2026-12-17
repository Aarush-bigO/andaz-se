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
    ClarificationRequest,
    HealthStatus,
    PanCheckResult,
    RecipeProject,
    TranscriptSegment,
)
from app.services.aws_pipeline import transcribe_audio_with_aws, upload_file_to_s3
from app.services.cue_detector import detect_vague_cues_from_transcript
from app.services.demo_seed import create_dadi_halwa_demo, list_projects, load_project, save_project
from app.services.media_processor import (
    extract_audio_wav,
    extract_burst_frames,
    extract_uniform_keyframes,
    get_ffmpeg_path,
    probe_video_duration,
)
from app.services.strands_recipe_agent import run_pan_check_with_strands, synthesize_recipe_with_strands


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if load_project("demo-gajar-halwa") is None:
        create_dadi_halwa_demo()
    yield


app = FastAPI(title="Andaaz Se API", version="0.1.0", lifespan=lifespan)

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
    if not projects:
        projects = [create_dadi_halwa_demo()]
    return projects


@app.post("/api/projects/demo", response_model=RecipeProject)
def reset_demo() -> RecipeProject:
    return create_dadi_halwa_demo()


@app.get("/api/projects/{project_id}", response_model=RecipeProject)
def get_project(project_id: str) -> RecipeProject:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return proj


@app.post("/api/projects/upload", response_model=RecipeProject)
async def upload_cooking_video(
    video: UploadFile = File(...),
    title: str = Form("Family Winter Recipe"),
    dish_name: str = Form("Home-style Dish"),
    cook_name: str = Form("Dadi"),
    manual_transcript: str = Form(""),
) -> RecipeProject:
    project_id = f"recipe-{uuid.uuid4().hex[:8]}"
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


@app.post("/api/projects/{project_id}/clarify", response_model=RecipeProject)
def clarify_cue(project_id: str, req: ClarificationRequest) -> RecipeProject:
    proj = load_project(project_id)
    if proj is None:
        raise HTTPException(status_code=404, detail="Project not found")

    found = False
    for cue in proj.vague_cues:
        if cue.id == req.cue_id:
            cue.clarified_by_cook = req.answer_text.strip()
            cue.ambiguity_score = max(0.05, round(cue.ambiguity_score * 0.25, 2))
            if cue.clarified_by_cook:
                cue.resolved_meaning = f"Cook confirmed: {cue.clarified_by_cook}"
            found = True
            break

    if not found:
        raise HTTPException(status_code=404, detail="Cue ID not found")

    for step in proj.steps:
        if req.cue_id in step.cue_ids and req.answer_text.strip():
            step.estimated_measure = req.answer_text.strip()

    save_project(proj)
    return proj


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
