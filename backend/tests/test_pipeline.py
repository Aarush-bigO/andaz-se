from __future__ import annotations

from io import BytesIO
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.schemas import TranscriptSegment
from app.services.aws_pipeline import parse_aws_transcribe_payload
from app.services.cue_detector import detect_vague_cues_from_transcript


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


def test_api_demo_clarify_and_pan_check() -> None:
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["ffmpeg_available"] is True

        projects = client.get("/api/projects")
        assert projects.status_code == 200
        data = projects.json()
        assert len(data) >= 1
        demo_id = "demo-gajar-halwa"

        clarify = client.post(
            f"/api/projects/{demo_id}/clarify",
            json={"cue_id": "cue-1", "answer_text": "2 tbsp cow ghee"},
        )
        assert clarify.status_code == 200
        updated = clarify.json()
        cue1 = next(c for c in updated["vague_cues"] if c["id"] == "cue-1")
        assert cue1["clarified_by_cook"] == "2 tbsp cow ghee"
        assert cue1["ambiguity_score"] < 0.5

        # Reset demo so default seed stays clean after test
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
