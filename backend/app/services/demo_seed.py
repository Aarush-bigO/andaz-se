from __future__ import annotations

import shutil
from datetime import datetime, timezone
from pathlib import Path

from app.config import DATA_DIR, FRAMES_DIR
from app.schemas import (
    FrameBox,
    RecipeProject,
    RecipeStep,
    TranscriptSegment,
    VagueCue,
    VisualCheckpoint,
)
from app.services.media_processor import render_annotated_cue_card

ASSETS_DIR = Path(__file__).resolve().parents[1] / "assets"


def save_project(project: RecipeProject) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    path = DATA_DIR / f"{project.id}.json"
    path.write_text(project.model_dump_json(indent=2), encoding="utf-8")


def load_project(project_id: str) -> RecipeProject | None:
    path = DATA_DIR / f"{project_id}.json"
    if not path.exists():
        return None
    return RecipeProject.model_validate_json(path.read_text(encoding="utf-8"))


def find_project_by_ask_token(token: str) -> RecipeProject | None:
    for proj in list_projects():
        if proj.ask_token and proj.ask_token == token:
            return proj
    return None


def list_projects() -> list[RecipeProject]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    projects: list[RecipeProject] = []
    for p in sorted(DATA_DIR.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
        try:
            projects.append(RecipeProject.model_validate_json(p.read_text(encoding="utf-8")))
        except Exception:
            continue
    return projects


def create_dadi_halwa_demo() -> RecipeProject:
    """Create the interactive Dadi's Gajar Ka Halwa showcase project with cue frames & boxes."""
    project_id = "demo-gajar-halwa"
    frame_dir = FRAMES_DIR / project_id
    frame_dir.mkdir(parents=True, exist_ok=True)

    cards = [
        (
            "step1_ghee_carrots.jpg",
            "Step 1: Warm Ghee & Grated Red Carrots",
            "Burst [00:12 - 00:16] | 'Thoda sa desi ghee' kept verbatim as shown",
            "VISUAL CUE 00:14",
            ((48, 30, 22), (218, 92, 42)),
        ),
        (
            "step2_carrot_shrink.jpg",
            "Step 2: Glossy, Shrunk Carrots Before Milk",
            "Burst [00:38 - 00:42] | Moisture evaporated, deep orange sheen",
            "DONENESS CHECK 00:40",
            ((44, 27, 20), (194, 74, 28)),
        ),
        (
            "step3_milk_simmer.jpg",
            "Step 3: Full-Cream Milk Simmer & Reduction",
            "Burst [01:04 - 01:08] | 'Andaaz se doodh' up to carrot line",
            "VISUAL CUE 01:06",
            ((52, 36, 26), (234, 178, 120)),
        ),
        (
            "step4_khoya_elaichi.jpg",
            "Step 4: Khoya, Chutki Bhar Elaichi & Ghee Sheen",
            "Burst [01:36 - 01:40] | Halwa pulls cleanly off kadai edges",
            "FINAL CHECKPOINT 01:38",
            ((40, 24, 18), (168, 68, 22)),
        ),
    ]

    for filename, title, subtitle, badge, palette in cards:
        asset_src = ASSETS_DIR / filename
        target_frame = frame_dir / filename
        if asset_src.exists():
            shutil.copyfile(asset_src, target_frame)
        else:
            render_annotated_cue_card(
                output_path=target_frame,
                title=title,
                subtitle=subtitle,
                badge=badge,
                palette=palette,
            )

    segments = [
        TranscriptSegment(
            id="seg-1",
            start_sec=6.0,
            end_sec=22.0,
            speaker="Dadi",
            text="Kadai garam ho jaye toh thoda sa desi ghee daalo, aur laal gajar daal ke bhuno.",
            language="hi-IN",
        ),
        TranscriptSegment(
            id="seg-2",
            start_sec=23.0,
            end_sec=46.0,
            speaker="Dadi",
            text="Isko tab tak bhuno jab tak gajar ka rang chamakdar na ho jaye aur paani sukh na jaye.",
            language="hi-IN",
        ),
        TranscriptSegment(
            id="seg-3",
            start_sec=47.0,
            end_sec=74.0,
            speaker="Dadi",
            text="Ab andaaz se doodh daal do taaki gajar doob jaye, aur dheemi aanch pe pakne do.",
            language="hi-IN",
        ),
        TranscriptSegment(
            id="seg-4",
            start_sec=75.0,
            end_sec=104.0,
            speaker="Dadi",
            text="Aakhir mein ek mutthi kaju-badam, chutki bhar elaichi aur thoda sa khoya jab ghee chhod de.",
            language="hi-IN",
        ),
    ]

    vague_cues = [
        VagueCue(
            id="cue-1",
            phrase="thoda sa",
            category="quantity",
            timestamp_sec=14.0,
            segment_id="seg-1",
            ambiguity_score=0.92,
            burst_frame_urls=[
                f"/media/frames/{project_id}/step1_ghee_carrots.jpg",
                f"/media/frames/{project_id}/step2_carrot_shrink.jpg",
            ],
            boxes=[FrameBox(label="Ladle & ghee pool", x1=260, y1=220, x2=690, y2=750)],
            resolved_meaning="Shown as a thin glistening pool across the bottom of the heavy kadai before grated carrots go in.",
            gesture_note="Dadi poured directly from the ghee katori without measuring spoons; frame at 00:14 captures the ladle pour.",
            clarification_prompt="Dadi, is that 2 big spoons of cow ghee for 1 kg carrots, and medium flame?",
        ),
        VagueCue(
            id="cue-2",
            phrase="jab tak gajar ka rang chamakdar na ho jaye",
            category="visual_doneness",
            timestamp_sec=40.0,
            segment_id="seg-2",
            ambiguity_score=0.88,
            burst_frame_urls=[
                f"/media/frames/{project_id}/step2_carrot_shrink.jpg",
            ],
            boxes=[FrameBox(label="Glossy reduced carrots", x1=270, y1=240, x2=730, y2=760)],
            resolved_meaning="Wait until volume shrinks visibly and raw matte orange turns deep glossy ruby-orange with zero watery puddle.",
            gesture_note="Critical transition: adding milk while carrots are still watery makes the halwa mushy.",
            clarification_prompt="How do you tell by smell or steam when carrots are ready for the milk?",
        ),
        VagueCue(
            id="cue-3",
            phrase="andaaz se",
            category="quantity",
            timestamp_sec=66.0,
            segment_id="seg-3",
            ambiguity_score=0.94,
            burst_frame_urls=[
                f"/media/frames/{project_id}/step3_milk_simmer.jpg",
            ],
            boxes=[FrameBox(label="Milk level at carrot top", x1=255, y1=225, x2=745, y2=770)],
            resolved_meaning="Pour full-cream milk just until the top layer of grated carrots peeks slightly above the surface.",
            gesture_note="Visual fill line in kadai at 01:06 shows milk sitting ~85% up the carrot mound.",
            clarification_prompt="Do you use raw full-cream milk or pre-boiled malai milk here?",
        ),
        VagueCue(
            id="cue-4",
            phrase="chutki bhar",
            category="quantity",
            timestamp_sec=98.0,
            segment_id="seg-4",
            ambiguity_score=0.81,
            burst_frame_urls=[
                f"/media/frames/{project_id}/step4_khoya_elaichi.jpg",
            ],
            boxes=[FrameBox(label="Halwa leaving kadai sides", x1=265, y1=235, x2=735, y2=765)],
            resolved_meaning="Pinch of freshly crushed green cardamom + a handful of roasted cashews/almonds folded in once ghee separates at the edges.",
            gesture_note="Pinch shown at 01:38 right as halwa pulls away cleanly from the kadai walls.",
            clarification_prompt="Should the cashews and almonds be roasted in ghee separately first?",
        ),
    ]

    steps = [
        RecipeStep(
            step_number=1,
            title="Warm Desi Ghee & Toss Winter Red Carrots",
            start_sec=6.0,
            end_sec=22.0,
            spoken_instruction=segments[0].text,
            structured_instruction="Heat 'thoda sa' desi ghee in a heavy kadai as shown in the frame, then fold in freshly grated winter red carrots immediately so every strand turns glossy.",
            ingredients_used=["Winter red carrots (grated)", "Desi ghee"],
            estimated_measure="thoda sa (see frame)",
            original_phrase="thoda sa desi ghee",
            cue_ids=["cue-1"],
            visual_checkpoint=VisualCheckpoint(
                label="Carrots glistened in melted ghee",
                expected_color="Bright crimson-orange with glossy oil sheen",
                expected_texture="Coated strands, zero dry powdery spots",
                aroma_sound_cue="Gentle warm sizzle when carrots hit the kadai",
                reference_frame_url=f"/media/frames/{project_id}/step1_ghee_carrots.jpg",
                failure_sign="Smoking ghee or dark brown spots on carrot tips",
                boxes=[FrameBox(label="Ghee sheen on carrots", x1=260, y1=220, x2=700, y2=750)],
            ),
        ),
        RecipeStep(
            step_number=2,
            title="Evaporate Moisture Until Carrots Turn Glossy",
            start_sec=23.0,
            end_sec=46.0,
            spoken_instruction=segments[1].text,
            structured_instruction="Sauté steadily until raw carrot moisture evaporates and the colour deepens from matte orange to glossy ruby-orange.",
            ingredients_used=["Winter red carrots (grated)"],
            estimated_measure="jab tak rang chamakdar na ho jaye",
            original_phrase="rang chamakdar na ho jaye",
            cue_ids=["cue-2"],
            visual_checkpoint=VisualCheckpoint(
                label="Shrunk, deep glossy orange before milk",
                expected_color="Deep ruby-orange (noticeably darker than Step 1)",
                expected_texture="Softened strands clumping lightly, no watery puddle at bottom",
                aroma_sound_cue="Sweet roasted carrot aroma; watery steam subsides",
                reference_frame_url=f"/media/frames/{project_id}/step2_carrot_shrink.jpg",
                failure_sign="Watery pool still visible under carrots (do not pour milk yet!)",
                boxes=[FrameBox(label="Reduced glossy carrots", x1=270, y1=240, x2=730, y2=760)],
            ),
        ),
        RecipeStep(
            step_number=3,
            title="Pour Milk 'Andaaz Se' & Slow-Reduce",
            start_sec=47.0,
            end_sec=74.0,
            spoken_instruction=segments[2].text,
            structured_instruction="Pour full-cream milk 'andaaz se' until the carrot tips just peek out, then simmer slowly while scraping malai off the kadai walls.",
            ingredients_used=["Full-cream milk", "Sugar (added after reduction)"],
            estimated_measure="andaaz se (carrot fill line)",
            original_phrase="andaaz se doodh",
            cue_ids=["cue-3"],
            visual_checkpoint=VisualCheckpoint(
                label="Thick creamy reduction coating carrots",
                expected_color="Warm saffron-amber milk solids clinging to carrots",
                expected_texture="Thick pudding-like moisture, no thin milky liquid pooling",
                aroma_sound_cue="Slow, thick bubbling rather than rapid boil",
                reference_frame_url=f"/media/frames/{project_id}/step3_milk_simmer.jpg",
                failure_sign="Milk scorching at bottom center — lower flame & scrape",
                boxes=[FrameBox(label="Milk fill line", x1=255, y1=225, x2=745, y2=770)],
            ),
        ),
        RecipeStep(
            step_number=4,
            title="Fold Khoya, Elaichi & Nuts Until Ghee Separates",
            start_sec=75.0,
            end_sec=104.0,
            spoken_instruction=segments[3].text,
            structured_instruction="Fold in crumbled khoya, 'chutki bhar' freshly crushed cardamom, and 'ek mutthi' nuts until the halwa pulls cleanly away from the kadai edges.",
            ingredients_used=["Khoya (mawa)", "Green cardamom", "Cashews & almonds"],
            estimated_measure="chutki bhar elaichi + ek mutthi nuts",
            original_phrase="chutki bhar elaichi, ghee chhod de",
            cue_ids=["cue-4"],
            visual_checkpoint=VisualCheckpoint(
                label="Glossy ghee ring around kadai edge",
                expected_color="Rich caramelized brick-orange with golden ghee shine",
                expected_texture="Cohesive mass holding shape on spatula without weeping liquid",
                aroma_sound_cue="Fragrant cardamom + toasted nut aroma; faint frying crackle",
                reference_frame_url=f"/media/frames/{project_id}/step4_khoya_elaichi.jpg",
                failure_sign="Dry/crumbly texture (over-reduced) or runny syrup",
                boxes=[FrameBox(label="Ghee releasing at edges", x1=265, y1=235, x2=735, y2=765)],
            ),
        ),
    ]

    project = RecipeProject(
        id=project_id,
        ask_token="dadi-halwa-ask",
        title="Dadi's Winter Gajar Ka Halwa",
        cook_name="Dadi",
        dish_name="Gajar Ka Halwa (Winter Special)",
        created_at=datetime.now(timezone.utc),
        execution_mode="demo-local",
        aws_services_used=["Amazon S3", "AWS Transcribe", "AWS Strands Agents"],
        llm_provider_used="demo-seed",
        duration_sec=108.0,
        transcript_segments=segments,
        vague_cues=vague_cues,
        steps=steps,
        summary_notes=[
            "Every 'thoda sa' and 'andaaz se' is kept verbatim alongside its visual frame — never converted into invented grams.",
            "Share the Cook Clarification link (/ask/dadi-halwa-ask) so Dadi can answer gaps with a 1-tap voice note.",
        ],
    )
    save_project(project)
    return project
