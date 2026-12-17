from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path

import boto3
from botocore.exceptions import BotoCoreError, ClientError

from app.config import settings
from app.schemas import TranscriptSegment


def _boto_kwargs() -> dict[str, str]:
    return {
        "region_name": settings.aws_region,
        "aws_access_key_id": settings.aws_access_key_id,
        "aws_secret_access_key": settings.aws_secret_access_key,
    }


def upload_file_to_s3(local_path: Path, s3_key: str) -> str | None:
    """Upload a video, audio, or keyframe file to Amazon S3 and return its s3:// URI."""
    if not settings.has_aws_s3 or not local_path.exists():
        return None
    try:
        s3 = boto3.client("s3", **_boto_kwargs())
        s3.upload_file(str(local_path), settings.s3_bucket_name, s3_key)
        return f"s3://{settings.s3_bucket_name}/{s3_key}"
    except (BotoCoreError, ClientError):
        return None


def transcribe_audio_with_aws(
    audio_s3_uri: str,
    job_name: str,
    language_code: str = "hi-IN",
    timeout_sec: int = 120,
) -> list[TranscriptSegment]:
    """Run AWS Transcribe with automatic Hindi/English identification and segment timestamps."""
    transcribe = boto3.client("transcribe", **_boto_kwargs())
    transcribe.start_transcription_job(
        TranscriptionJobName=job_name,
        Media={"MediaFileUri": audio_s3_uri},
        MediaFormat="wav",
        IdentifyMultipleLanguages=True,
        LanguageOptions=["hi-IN", "en-IN", "en-US"],
    )

    deadline = time.time() + timeout_sec
    transcript_uri: str | None = None
    while time.time() < deadline:
        res = transcribe.get_transcription_job(TranscriptionJobName=job_name)
        status = res["TranscriptionJob"]["TranscriptionJobStatus"]
        if status == "COMPLETED":
            transcript_uri = res["TranscriptionJob"]["Transcript"]["TranscriptFileUri"]
            break
        if status == "FAILED":
            reason = res["TranscriptionJob"].get("FailureReason", "Unknown AWS Transcribe error")
            raise RuntimeError(reason)
        time.sleep(2.5)

    if not transcript_uri:
        raise TimeoutError("AWS Transcribe job timed out")

    with urllib.request.urlopen(transcript_uri, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    return parse_aws_transcribe_payload(payload, default_language=language_code)


def parse_aws_transcribe_payload(
    payload: dict,
    default_language: str = "hi-IN",
) -> list[TranscriptSegment]:
    """Convert AWS Transcribe JSON output (audio_segments or items) into TranscriptSegments."""
    results = payload.get("results", {})
    audio_segments = results.get("audio_segments", [])
    segments: list[TranscriptSegment] = []

    if audio_segments:
        for idx, seg in enumerate(audio_segments, start=1):
            text = (seg.get("transcript") or "").strip()
            if not text:
                continue
            segments.append(
                TranscriptSegment(
                    id=f"seg-{idx}",
                    start_sec=round(float(seg.get("start_time", 0.0)), 2),
                    end_sec=round(float(seg.get("end_time", 0.0)), 2),
                    speaker=seg.get("speaker_label") or "Cook",
                    text=text,
                    language=seg.get("language_code") or default_language,
                )
            )
        return segments

    # Fallback: group word items into ~8-second segments
    items = [it for it in results.get("items", []) if it.get("type") == "pronunciation"]
    if not items:
        full_text = " ".join(
            t.get("transcript", "") for t in results.get("transcripts", [])
        ).strip()
        if full_text:
            segments.append(
                TranscriptSegment(
                    id="seg-1",
                    start_sec=0.0,
                    end_sec=10.0,
                    speaker="Cook",
                    text=full_text,
                    language=default_language,
                )
            )
        return segments

    chunk_words: list[str] = []
    chunk_start = float(items[0].get("start_time", 0.0))
    chunk_end = chunk_start
    seg_idx = 1

    for it in items:
        w = it["alternatives"][0]["content"]
        st = float(it.get("start_time", chunk_end))
        et = float(it.get("end_time", st + 0.3))
        if chunk_words and (st - chunk_start >= 8.0):
            segments.append(
                TranscriptSegment(
                    id=f"seg-{seg_idx}",
                    start_sec=round(chunk_start, 2),
                    end_sec=round(chunk_end, 2),
                    speaker="Cook",
                    text=" ".join(chunk_words),
                    language=default_language,
                )
            )
            seg_idx += 1
            chunk_words = []
            chunk_start = st
        chunk_words.append(w)
        chunk_end = et

    if chunk_words:
        segments.append(
            TranscriptSegment(
                id=f"seg-{seg_idx}",
                start_sec=round(chunk_start, 2),
                end_sec=round(chunk_end, 2),
                speaker="Cook",
                text=" ".join(chunk_words),
                language=default_language,
            )
        )
    return segments
