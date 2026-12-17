from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from app.config import DATA_DIR, FRAMES_DIR
from app.schemas import RecipeProject, RecipeStep, TranscriptSegment, VagueCue, VisualCheckpoint
from app.services.media_processor import render_annotated_cue_card


def save_project(project: RecipeProject) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    path = DATA_DIR / f"{project.id}.json"
    path.write_text(project.model_dump_json(indent=2), encoding="utf-8")


def load_project(project_id: str) -> RecipeProject | None:
    path = DATA_DIR / f"{project_id}.json"
    if not path.exists():
        return None
    return RecipeProject.model_validate_json(path.read_text(encoding="utf-8"))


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
    """Create the interactive Dadi's Gajar Ka Halwa showcase project with real cue frames."""
    project_id = "demo-gajar-halwa"
    frame_dir = FRAMES_DIR / project_id
    frame_dir.mkdir(parents=True, exist_ok=True)

    cards = [
        (
            "step1_ghee_carrots.jpg",
            "Step 1: Warm Ghee & Grated Red Carrots",
            "Burst [00:12 - 00:16] | 'Thoda sa ghee' = ~2.5 tbsp melted cow ghee",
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
            "Burst [01:04 - 01:08] | 'Andaaz se doodh' = ~750ml covering carrots",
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
        render_annotated_cue_card(
            output_path=frame_dir / filename,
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
            resolved_meaning="~2.5 tablespoons melted desi ghee (coats the base of a heavy kadai in a 2mm pool).",
            gesture_note="Dadi poured two quick ladles without measuring spoon; frame at 00:14 shows the pool size.",
            clarification_prompt="Did you use 2 tablespoons or 3 tablespoons for 1 kg of grated carrots?",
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
            resolved_meaning="Sauté 10–12 minutes until volume drops ~35%, raw matte orange turns deep glossy ruby-orange, and steam stops rising heavily.",
            gesture_note="Key transition: carrots must lose raw moisture BEFORE milk goes in, or milk curdles/takes twice as long.",
            clarification_prompt="Do you wait until the carrots stick slightly, or add milk right when they glisten?",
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
            resolved_meaning="~750 ml full-cream milk for 1 kg carrots — just enough so the top layer of carrots peeks slightly above the milk.",
            gesture_note="Visual fill line in kadai at 01:06 confirms milk reaches ~85% of carrot height, not submerged completely.",
            clarification_prompt="Is that full-fat buffalo/cow milk, and do you pre-boil it?",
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
            resolved_meaning="~1/2 tsp freshly crushed green cardamom powder + ~3 tbsp toasted cashews/almonds + 150g crumbled khoya.",
            gesture_note="Pinch captured at 01:38 equals roughly half a teaspoon; halwa releases ghee around the edges.",
            clarification_prompt="Are the nuts roasted separately in ghee before folding in?",
        ),
    ]

    steps = [
        RecipeStep(
            step_number=1,
            title="Warm Ghee & Coat Grated Winter Carrots",
            start_sec=6.0,
            end_sec=22.0,
            spoken_instruction=segments[0].text,
            structured_instruction="Heat 2.5 tbsp desi ghee in a heavy-bottomed kadai on medium heat. Add 1 kg freshly grated red winter carrots and toss immediately so every strand gets a thin sheen.",
            ingredients_used=["1 kg red winter carrots (grated)", "2.5 tbsp desi ghee"],
            estimated_measure="2.5 tbsp ghee",
            original_phrase="thoda sa desi ghee",
            cue_ids=["cue-1"],
            visual_checkpoint=VisualCheckpoint(
                label="Carrots glistened in melted ghee",
                expected_color="Bright crimson-orange with glossy oil sheen",
                expected_texture="Coated strands, zero dry powdery spots",
                aroma_sound_cue="Gentle warm sizzle when carrots hit the kadai",
                reference_frame_url=f"/media/frames/{project_id}/step1_ghee_carrots.jpg",
                failure_sign="Smoking ghee or dark brown spots on carrot tips",
            ),
        ),
        RecipeStep(
            step_number=2,
            title="Evaporate Moisture Before Adding Milk",
            start_sec=23.0,
            end_sec=46.0,
            spoken_instruction=segments[1].text,
            structured_instruction="Sauté on medium-low for 10–12 minutes, stirring every 90 seconds, until raw carrot moisture evaporates and volume shrinks by about a third.",
            ingredients_used=["Sautéed carrots"],
            estimated_measure="10–12 mins medium-low",
            original_phrase="rang chamakdar na ho jaye",
            cue_ids=["cue-2"],
            visual_checkpoint=VisualCheckpoint(
                label="Shrunk, deep glossy orange before milk",
                expected_color="Deep ruby-orange (noticeably darker than Step 1)",
                expected_texture="Softened strands clumping lightly, no watery puddle at bottom",
                aroma_sound_cue="Sweet roasted carrot aroma; watery steam subsides",
                reference_frame_url=f"/media/frames/{project_id}/step2_carrot_shrink.jpg",
                failure_sign="Watery pool still visible under carrots (do not pour milk yet!)",
            ),
        ),
        RecipeStep(
            step_number=3,
            title="Pour Milk to Carrot Line & Slow-Reduce",
            start_sec=47.0,
            end_sec=74.0,
            spoken_instruction=segments[2].text,
            structured_instruction="Pour ~750 ml full-cream milk until it sits just below the top of the carrots. Simmer on medium-low, scraping milk solids (malai) off the kadai walls every 4 minutes.",
            ingredients_used=["750 ml full-cream milk", "6 tbsp sugar (after milk reduces 80%)"],
            estimated_measure="~750 ml (just below carrot top)",
            original_phrase="andaaz se doodh",
            cue_ids=["cue-3"],
            visual_checkpoint=VisualCheckpoint(
                label="Thick creamy reduction coating carrots",
                expected_color="Warm saffron-amber milk solids clinging to carrots",
                expected_texture="Thick pudding-like moisture, no thin milky liquid pooling",
                aroma_sound_cue="Slow, thick bubbling ('blup-blup') rather than rapid boil",
                reference_frame_url=f"/media/frames/{project_id}/step3_milk_simmer.jpg",
                failure_sign="Milk scorching at bottom center — lower flame & scrape",
            ),
        ),
        RecipeStep(
            step_number=4,
            title="Fold Khoya, Elaichi & Nuts Until Ghee Separates",
            start_sec=75.0,
            end_sec=104.0,
            spoken_instruction=segments[3].text,
            structured_instruction="Fold in 150 g crumbled khoya, 1/2 tsp freshly crushed cardamom, and 3 tbsp roasted cashews/almonds. Cook 4–5 minutes until halwa leaves the sides cleanly.",
            ingredients_used=["150 g khoya (mawa)", "1/2 tsp green cardamom", "3 tbsp cashews & almonds"],
            estimated_measure="1/2 tsp cardamom + 150 g khoya",
            original_phrase="chutki bhar elaichi, ghee chhod de",
            cue_ids=["cue-4"],
            visual_checkpoint=VisualCheckpoint(
                label="Glossy ghee ring around kadai edge",
                expected_color="Rich caramelized brick-orange with golden ghee shine",
                expected_texture="Cohesive mass holding shape on spatula without weeping liquid",
                aroma_sound_cue="Fragrant cardamom + toasted nut aroma; faint frying crackle",
                reference_frame_url=f"/media/frames/{project_id}/step4_khoya_elaichi.jpg",
                failure_sign="Dry/crumbly texture (over-reduced) or runny syrup",
            ),
        ),
    ]

    project = RecipeProject(
        id=project_id,
        title="Dadi's Winter Gajar Ka Halwa",
        cook_name="Dadi",
        dish_name="Gajar Ka Halwa (Winter Special)",
        created_at=datetime.now(timezone.utc),
        execution_mode="demo-local",
        aws_services_used=["Amazon S3 (Ready)", "AWS Transcribe (Ready)", "AWS Strands Agents"],
        llm_provider_used="demo-seed",
        duration_sec=108.0,
        transcript_segments=segments,
        vague_cues=vague_cues,
        steps=steps,
        summary_notes=[
            "Pre-loaded winter heirloom recipe showing Hinglish speech-to-visual alignment.",
            "Upload your own cooking video above to run live ffmpeg frame bursting + AWS Transcribe + Strands Agents.",
        ],
    )
    save_project(project)
    return project
