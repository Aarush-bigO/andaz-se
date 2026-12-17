from __future__ import annotations

import re
import subprocess
from pathlib import Path

import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

from app.config import FRAMES_DIR


def get_ffmpeg_path() -> str:
    return imageio_ffmpeg.get_ffmpeg_exe()


def probe_video_duration(video_path: Path) -> float:
    """Return video duration in seconds using ffmpeg stderr metadata."""
    ffmpeg = get_ffmpeg_path()
    cmd = [ffmpeg, "-i", str(video_path)]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    match = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", proc.stderr)
    if not match:
        return 60.0
    hours, minutes, seconds = float(match.group(1)), float(match.group(2)), float(match.group(3))
    return round(hours * 3600 + minutes * 60 + seconds, 2)


def extract_audio_wav(video_path: Path, output_wav: Path) -> Path:
    """Extract mono 16kHz WAV audio from video for AWS Transcribe / Whisper."""
    ffmpeg = get_ffmpeg_path()
    output_wav.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        ffmpeg,
        "-y",
        "-i",
        str(video_path),
        "-vn",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-ac",
        "1",
        str(output_wav),
    ]
    subprocess.run(cmd, capture_output=True, check=True)
    return output_wav


def extract_frame_at(video_path: Path, timestamp_sec: float, output_path: Path) -> Path:
    """Extract a single JPEG frame at a target timestamp."""
    ffmpeg = get_ffmpeg_path()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    ts = max(0.0, round(timestamp_sec, 2))
    cmd = [
        ffmpeg,
        "-y",
        "-ss",
        str(ts),
        "-i",
        str(video_path),
        "-frames:v",
        "1",
        "-q:v",
        "3",
        "-vf",
        "scale='min(960,iw)':-2",
        str(output_path),
    ]
    subprocess.run(cmd, capture_output=True, check=True)
    return output_path


def extract_burst_frames(
    video_path: Path,
    project_id: str,
    cue_id: str,
    center_sec: float,
    duration_sec: float,
    offsets: tuple[float, ...] = (-1.5, 0.0, 1.5, 3.0),
) -> list[str]:
    """Extract a targeted burst of frames [t-1.5s .. t+3s] around a vague cooking cue."""
    out_dir = FRAMES_DIR / project_id
    out_dir.mkdir(parents=True, exist_ok=True)
    urls: list[str] = []
    for idx, delta in enumerate(offsets):
        ts = min(max(0.2, center_sec + delta), max(0.5, duration_sec - 0.3))
        filename = f"{cue_id}_f{idx}.jpg"
        target = out_dir / filename
        try:
            extract_frame_at(video_path, ts, target)
            if target.exists() and target.stat().st_size > 0:
                urls.append(f"/media/frames/{project_id}/{filename}")
        except subprocess.CalledProcessError:
            continue
    return urls


def extract_uniform_keyframes(
    video_path: Path,
    project_id: str,
    duration_sec: float,
    count: int = 6,
) -> list[tuple[float, str]]:
    """Extract evenly spaced overview keyframes across the video."""
    out_dir = FRAMES_DIR / project_id
    out_dir.mkdir(parents=True, exist_ok=True)
    results: list[tuple[float, str]] = []
    step = max(duration_sec / (count + 1), 1.0)
    for i in range(1, count + 1):
        ts = min(round(i * step, 2), max(0.5, duration_sec - 0.5))
        filename = f"overview_{i}.jpg"
        target = out_dir / filename
        try:
            extract_frame_at(video_path, ts, target)
            if target.exists() and target.stat().st_size > 0:
                results.append((ts, f"/media/frames/{project_id}/{filename}"))
        except subprocess.CalledProcessError:
            continue
    return results


def render_annotated_cue_card(
    output_path: Path,
    title: str,
    subtitle: str,
    badge: str,
    palette: tuple[tuple[int, int, int], tuple[int, int, int]],
) -> Path:
    """Create crisp visual checkpoint illustrations for the built-in Dadi demo."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    width, height = 800, 480
    bg, accent = palette
    img = Image.new("RGB", (width, height), bg)
    draw = ImageDraw.Draw(img)

    # Kadai / cooking pan visual motif
    draw.ellipse([190, 95, 610, 385], fill=(38, 30, 26), outline=(180, 145, 110), width=6)
    draw.ellipse([215, 115, 585, 365], fill=accent)
    # Subtle texture dots inside pan
    for dx, dy, r in [(-75, -35, 14), (60, -25, 12), (-30, 45, 16), (85, 35, 10), (0, -5, 18)]:
        cx, cy = 400 + dx, 240 + dy
        shade = tuple(max(0, min(255, c + 24)) for c in accent)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=shade)

    # Top badge & bottom caption bar
    draw.rounded_rectangle([28, 24, 340, 64], radius=10, fill=(24, 20, 18))
    draw.rectangle([0, 396, width, height], fill=(20, 17, 15))

    font_lg = ImageFont.load_default(size=22)
    font_sm = ImageFont.load_default(size=16)
    draw.text((44, 34), badge, fill=(255, 214, 153), font=font_sm)
    draw.text((28, 408), title, fill=(255, 248, 240), font=font_lg)
    draw.text((28, 440), subtitle, fill=(214, 198, 180), font=font_sm)

    img.save(output_path, format="JPEG", quality=90)
    return output_path
