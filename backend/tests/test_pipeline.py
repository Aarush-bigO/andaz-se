from __future__ import annotations

from io import BytesIO
import shutil
import subprocess
from pathlib import Path
from fastapi.testclient import TestClient
from PIL import Image

from app.config import DATA_DIR, FRAMES_DIR, UPLOADS_DIR
from app.main import app
from app.schemas import TranscriptSegment
from app.services.aws_pipeline import parse_aws_transcribe_payload
from app.services.cue_detector import detect_vague_cues_from_transcript
from app.services.media_processor import get_ffmpeg_path


def test_detect_hinglish_vague_cues() -> None:
    segments = [
        TranscriptSegment(
            id="seg-1",
            start_sec=0.0,
            end_sec=12.0,
            speaker="Dadi",
            text="Thoda sa ghee daalo aur jab tak rang na badle bhuno.",
        ),
        TranscriptSegment(
            id="seg-2",
            start_sec=12.0,
            end_sec=24.0,
            speaker="Dadi",
            text="Ab andaaz se doodh aur chutki bhar elaichi daal do.",
        ),
    ]
    cues = detect_vague_cues_from_transcript(segments)
    phrases = [c.phrase.lower() for c in cues]
    assert "thoda sa" in phrases
    assert "andaaz se" in phrases
    assert "chutki bhar" in phrases
    assert any(c.category == "visual_doneness" for c in cues)


def test_parse_aws_transcribe_payload_segments() -> None:
    payload = {
        "results": {
            "audio_segments": [
                {
                    "start_time": "1.2",
                    "end_time": "8.5",
                    "transcript": "Thoda sa ghee garam karo",
                    "language_code": "hi-IN",
                }
            ]
        }
    }
    segs = parse_aws_transcribe_payload(payload)
    assert len(segs) == 1
    assert segs[0].start_sec == 1.2
    assert segs[0].text == "Thoda sa ghee garam karo"


def test_api_demo_ask_public_and_pan_check() -> None:
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["ffmpeg_available"] is True

        # Ensure clean demo seed
        demo = client.post("/api/projects/demo").json()
        demo_id = demo["id"]
        assert demo["ask_token"] == "dadi-halwa-ask"
        assert len(demo["vague_cues"][0]["boxes"]) >= 1

        # Public read-only family recipe endpoint hides ask_token
        pub = client.get(f"/api/public/{demo_id}")
        assert pub.status_code == 200
        assert "ask_token" not in pub.json()

        # Ask token page endpoint & voice/text answer merge
        ask = client.get("/api/ask/dadi-halwa-ask")
        assert ask.status_code == 200
        assert ask.json()["cook_name"] == "Dadi"

        ans = client.post(
            "/api/ask/dadi-halwa-ask",
            data={"cue_id": "cue-1", "answer_text": "2 big spoons cow ghee"},
        )
        assert ans.status_code == 200
        cue1 = next(c for c in ans.json()["vague_cues"] if c["id"] == "cue-1")
        assert cue1["clarified_by_cook"] == "2 big spoons cow ghee"
        assert cue1["ambiguity_score"] < 0.5

        # Reset demo after test
        client.post("/api/projects/demo")

        buf = BytesIO()
        Image.new("RGB", (64, 64), (200, 90, 40)).save(buf, format="JPEG")
        buf.seek(0)
        pan_res = client.post(
            f"/api/projects/{demo_id}/pan-check",
            data={"step_number": "2"},
            files={"photo": ("pan.jpg", buf, "image/jpeg")},
        )
        assert pan_res.status_code == 200
        assert pan_res.json()["step_number"] == 2

        pantry_res = client.post(
            f"/api/projects/{demo_id}/pantry-optimize",
            json={"owned_ingredients": ["Desi ghee"], "servings_multiplier": 1.0},
        )
        assert pantry_res.status_code == 200
        pantry_data = pantry_res.json()
        assert "Desi ghee" not in pantry_data["missing_ingredients"]
        assert len(pantry_data["platform_totals"]) == 3
        assert pantry_data["verdict"]


def test_upload_real_mp4_extracts_frames_and_cues(tmp_path: Path) -> None:
    sample_mp4 = tmp_path / "sample_kitchen.mp4"
    ffmpeg = get_ffmpeg_path()
    subprocess.run(
        [
            ffmpeg,
            "-y",
            "-f",
            "lavfi",
            "-i",
            "color=c=orange:s=320x240:d=5",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=16000:cl=mono",
            "-t",
            "5",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            str(sample_mp4),
        ],
        capture_output=True,
        check=True,
    )

    created_id = ""
    try:
        with TestClient(app) as client, sample_mp4.open("rb") as f:
            res = client.post(
                "/api/projects/upload",
                data={
                    "title": "Test Chai",
                    "dish_name": "Masala Chai",
                    "cook_name": "Maa",
                    "manual_transcript": "Thoda sa adrak aur andaaz se doodh daalo.",
                },
                files={"video": ("sample_kitchen.mp4", f, "video/mp4")},
            )
        assert res.status_code == 200
        proj = res.json()
        created_id = proj["id"]
        assert proj["duration_sec"] >= 4.0
        assert len(proj["vague_cues"]) >= 2
        assert len(proj["vague_cues"][0]["burst_frame_urls"]) >= 1
        assert len(proj["steps"]) >= 1
    finally:
        if created_id:
            (DATA_DIR / f"{created_id}.json").unlink(missing_ok=True)
            shutil.rmtree(FRAMES_DIR / created_id, ignore_errors=True)
            for p in UPLOADS_DIR.glob(f"{created_id}*"):
                p.unlink(missing_ok=True)


def test_all_12_regional_recipes_seed_with_real_frames() -> None:
    with TestClient(app) as client:
        res = client.get("/api/projects")
        assert res.status_code == 200
        projects = res.json()
        ids = {p["id"] for p in projects}
        expected = {
            "demo-gajar-halwa",
            "demo-sarson-saag",
            "demo-adrak-chai",
            "demo-gond-ladoo",
            "demo-moong-halwa",
            "demo-til-chikki",
            "demo-undhiyu",
            "demo-nolen-payesh",
            "demo-pindi-chole",
            "demo-pesarattu",
            "demo-ragi-mudde",
            "demo-filter-kaapi",
        }
        assert expected.issubset(ids)

        for proj in projects:
            if proj["id"] in expected:
                assert len(proj["steps"]) >= 2
                for step in proj["steps"]:
                    url = step["visual_checkpoint"]["reference_frame_url"]
                    assert url.startswith("/media/frames/")
                    local_path = FRAMES_DIR / url.removeprefix("/media/frames/")
                    assert local_path.exists() and local_path.stat().st_size > 1000

        saag_pantry = client.post(
            "/api/projects/demo-sarson-saag/pantry-optimize",
            json={"owned_ingredients": [], "servings_multiplier": 1.0},
        )
        assert saag_pantry.status_code == 200
        assert len(saag_pantry.json()["items"]) >= 3
