from __future__ import annotations

import re
from typing import Literal
from app.schemas import TranscriptSegment, VagueCue


CueRule = tuple[str, Literal["quantity", "visual_doneness", "timing", "technique"], float, str]

CUE_RULES: list[CueRule] = [
    (
        r"\b(thoda sa|thoda|zara sa|halka sa|chutki bhar|ek mutthi|mutthi bhar|andaaz se|andaze se)\b",
        "quantity",
        0.92,
        "Ask Dadi roughly how many spoons/cups or show the spoon/hand size in the frame.",
    ),
    (
        r"\b(a little bit|a splash|a pinch|handful|to taste|some|eyeball it|enough to coat)\b",
        "quantity",
        0.84,
        "Clarify exact household measure (teaspoon/tablespoon/cup) for first-time cooks.",
    ),
    (
        r"\b(jab tak|rang na badle|rang badal|naram|gal na jaye|ghee chhod|tel chhod|khushboo|golden|caramelize|glossy|sizzle|boil down)\b",
        "visual_doneness",
        0.88,
        "Anchor this step to a clear color/moisture visual checkpoint frame.",
    ),
    (
        r"\b(kuch der|thodi der|do chaar minute|dhimi aanch|tez aanch|medium flame|simmer until)\b",
        "timing",
        0.78,
        "Record approximate minute range and heat level alongside the visual cue.",
    ),
    (
        r"\b(bhun|bhuno|chalaate raho|hilao|masal|fold gently|temper|tadka)\b",
        "technique",
        0.72,
        "Capture hand motion / stirring speed from keyframes.",
    ),
]


def detect_vague_cues_from_transcript(segments: list[TranscriptSegment]) -> list[VagueCue]:
    """Scan timestamped Hindi/Hinglish/English transcript segments for intuitive cooking cues."""
    cues: list[VagueCue] = []
    seen_keys: set[tuple[str, str]] = set()
    counter = 1

    for seg in segments:
        lower = seg.text.lower()
        for pattern, category, base_score, prompt_hint in CUE_RULES:
            for match in re.finditer(pattern, lower):
                phrase = seg.text[match.start() : match.end()]
                dedup_key = (seg.id, phrase.lower())
                if dedup_key in seen_keys:
                    continue
                seen_keys.add(dedup_key)

                # Interpolate timestamp within the segment based on character offset
                ratio = match.start() / max(len(seg.text), 1)
                ts = round(seg.start_sec + ratio * max(seg.end_sec - seg.start_sec, 0.5), 2)

                cues.append(
                    VagueCue(
                        id=f"cue-{counter}",
                        phrase=phrase,
                        category=category,
                        timestamp_sec=ts,
                        segment_id=seg.id,
                        ambiguity_score=base_score,
                        clarification_prompt=prompt_hint,
                    )
                )
                counter += 1

    cues.sort(key=lambda c: c.timestamp_sec)
    return cues
