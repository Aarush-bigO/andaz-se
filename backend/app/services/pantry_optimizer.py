from __future__ import annotations

import math
import re
from urllib.parse import quote_plus

from app.schemas import (
    IngredientBasketItem,
    PantryOptimizeResponse,
    PlatformBasketSummary,
    PlatformItemOption,
    RecipeProject,
)

# Typical Indian winter-pantry sample catalog (in INR) for instant offline estimation.
# Users can override or check out directly via generated quick-commerce search URLs.
SAMPLE_CATALOG: list[tuple[str, str, float, str, dict[str, tuple[str, float, int]]]] = [
    (
        r"carrot|gajar",
        "Red Winter Carrots (Desi Gajar)",
        1000.0,
        "g",
        {
            "blinkit": ("Fresh Desi Red Carrots 500 g", 34.0, 500),
            "zepto": ("Winter Red Carrots 1 kg", 62.0, 1000),
            "instamart": ("Red Carrots 500 g", 36.0, 500),
        },
    ),
    (
        r"milk|doodh",
        "Full-Cream Milk",
        750.0,
        "ml",
        {
            "blinkit": ("Amul Gold Full Cream 500 ml", 34.0, 500),
            "zepto": ("Mother Dairy Full Cream 1 L", 66.0, 1000),
            "instamart": ("Amul Gold Full Cream 500 ml", 35.0, 500),
        },
    ),
    (
        r"ghee",
        "Desi Cow Ghee",
        100.0,
        "ml",
        {
            "blinkit": ("Amul Pure Cow Ghee 200 ml", 145.0, 200),
            "zepto": ("A2 Desi Ghee 200 ml", 159.0, 200),
            "instamart": ("Amul Pure Ghee 200 ml", 142.0, 200),
        },
    ),
    (
        r"khoya|mawa",
        "Fresh Khoya / Mawa",
        150.0,
        "g",
        {
            "blinkit": ("Fresh Dairy Mawa / Khoya 200 g", 118.0, 200),
            "zepto": ("Pure Khoya Block 200 g", 125.0, 200),
            "instamart": ("Dairy Khoya 200 g", 114.0, 200),
        },
    ),
    (
        r"cardamom|elaichi",
        "Green Cardamom (Hari Elaichi)",
        25.0,
        "g",
        {
            "blinkit": ("Green Cardamom Whole 25 g", 68.0, 25),
            "zepto": ("Hari Elaichi Premium 50 g", 124.0, 50),
            "instamart": ("Green Cardamom 25 g", 65.0, 25),
        },
    ),
    (
        r"cashew|almond|kaju|badam|nut",
        "Cashews & Almonds Mix",
        100.0,
        "g",
        {
            "blinkit": ("W320 Cashews + Almonds 100 g", 132.0, 100),
            "zepto": ("Dry Fruit Combo 100 g", 128.0, 100),
            "instamart": ("Cashews & Almonds 100 g", 136.0, 100),
        },
    ),
    (
        r"sugar|cheeni|jaggery|gud",
        "Cane Sugar / Desi Khand",
        500.0,
        "g",
        {
            "blinkit": ("Sulphur-Free Sugar 1 kg", 58.0, 1000),
            "zepto": ("Desi Khand / Sugar 500 g", 42.0, 500),
            "instamart": ("Refined Sugar 1 kg", 55.0, 1000),
        },
    ),
    (
        r"ginger|adrak|chai|tea|patti",
        "Fresh Ginger & Assam CTC Tea",
        250.0,
        "g",
        {
            "blinkit": ("Assam CTC Chai Patti 250 g", 125.0, 250),
            "zepto": ("Tata Tea Gold 250 g", 134.0, 250),
            "instamart": ("Taj Mahal Tea 250 g", 140.0, 250),
        },
    ),
    (
        r"sarson|mustard|bathua|palak",
        "Fresh Sarson & Winter Greens Bundle",
        500.0,
        "g",
        {
            "blinkit": ("Fresh Sarson Mustard Greens 500 g", 42.0, 500),
            "zepto": ("Winter Saag Greens Combo 500 g", 46.0, 500),
            "instamart": ("Organic Mustard Greens 500 g", 39.0, 500),
        },
    ),
    (
        r"makki|cornmeal",
        "Yellow Makki Ka Atta",
        500.0,
        "g",
        {
            "blinkit": ("Organic Makki Atta 500 g", 55.0, 500),
            "zepto": ("Punjab Makki Flour 500 g", 52.0, 500),
            "instamart": ("Fresh Makki Ka Atta 500 g", 58.0, 500),
        },
    ),
    (
        r"makkhan|butter",
        "Fresh White Makkhan / Unsalted Butter",
        200.0,
        "g",
        {
            "blinkit": ("Amul Unsalted White Butter 200 g", 112.0, 200),
            "zepto": ("Desi White Makkhan 200 g", 118.0, 200),
            "instamart": ("Fresh Unsalted Butter 200 g", 110.0, 200),
        },
    ),
    (
        r"gond|gum",
        "Edible Gum Crystals (Gond)",
        100.0,
        "g",
        {
            "blinkit": ("Pure Babool Edible Gond 100 g", 95.0, 100),
            "zepto": ("Desi Gond Crystals 100 g", 99.0, 100),
            "instamart": ("Edible Gond 100 g", 92.0, 100),
        },
    ),
    (
        r"wheat|atta",
        "Chakki Fresh Whole Wheat Atta",
        1000.0,
        "g",
        {
            "blinkit": ("Aashirvaad Chakki Atta 1 kg", 62.0, 1000),
            "zepto": ("Fortune Chakki Atta 1 kg", 59.0, 1000),
            "instamart": ("Organic Whole Wheat Atta 1 kg", 66.0, 1000),
        },
    ),
    (
        r"moong",
        "Yellow / Whole Green Moong Dal",
        500.0,
        "g",
        {
            "blinkit": ("Tata Sampann Moong Dal 500 g", 96.0, 500),
            "zepto": ("Organic Moong Dal 500 g", 92.0, 500),
            "instamart": ("Unpolished Moong Dal 500 g", 98.0, 500),
        },
    ),
    (
        r"saffron|kesar",
        "Kashmiri Mongra Saffron (Kesar)",
        1.0,
        "g",
        {
            "blinkit": ("Kashmiri Kesar Pack 1 g", 245.0, 1),
            "zepto": ("Pure Mongra Saffron 1 g", 259.0, 1),
            "instamart": ("Kashmiri Saffron 1 g", 239.0, 1),
        },
    ),
    (
        r"sesame|til",
        "Unpolished White Sesame Seeds (Til)",
        200.0,
        "g",
        {
            "blinkit": ("White Til Sesame 200 g", 74.0, 200),
            "zepto": ("Natural Sesame Seeds 200 g", 71.0, 200),
            "instamart": ("Roasted White Til 200 g", 78.0, 200),
        },
    ),
    (
        r"papdi|yam|ratalu|brinjal|muthiya",
        "Surti Papdi, Ratalu & Winter Veggies",
        500.0,
        "g",
        {
            "blinkit": ("Surti Papdi & Purple Yam 500 g", 88.0, 500),
            "zepto": ("Winter Undhiyu Veggie Pack 500 g", 94.0, 500),
            "instamart": ("Fresh Surti Papdi 500 g", 85.0, 500),
        },
    ),
    (
        r"gobindobhog|rice",
        "Aromatic Gobindobhog / Short Rice",
        500.0,
        "g",
        {
            "blinkit": ("Bengal Gobindobhog Rice 500 g", 89.0, 500),
            "zepto": ("Aromatic Short Grain Rice 500 g", 84.0, 500),
            "instamart": ("Gobindobhog Rice 500 g", 92.0, 500),
        },
    ),
    (
        r"nolen|gur",
        "Liquid Date-Palm Nolen Gur",
        400.0,
        "g",
        {
            "blinkit": ("Joynagar Nolen Gur 400 g", 175.0, 400),
            "zepto": ("Winter Date Palm Jaggery 400 g", 168.0, 400),
            "instamart": ("Nolen Gur Jar 400 g", 182.0, 400),
        },
    ),
    (
        r"chana|chickpea|amchur|anardana",
        "Kabuli Chana & Amritsari Spices",
        500.0,
        "g",
        {
            "blinkit": ("Kabuli Chana 500 g", 104.0, 500),
            "zepto": ("Organic White Chickpeas 500 g", 99.0, 500),
            "instamart": ("Pindi Chole Chana Pack 500 g", 106.0, 500),
        },
    ),
    (
        r"ragi",
        "Sprouted Finger Millet (Ragi) Flour",
        500.0,
        "g",
        {
            "blinkit": ("24 Mantra Ragi Flour 500 g", 64.0, 500),
            "zepto": ("Pure Finger Millet Flour 500 g", 60.0, 500),
            "instamart": ("Organic Ragi Atta 500 g", 62.0, 500),
        },
    ),
    (
        r"coffee|chicory|kaapi",
        "South Indian Filter Coffee (80:20)",
        200.0,
        "g",
        {
            "blinkit": ("Cothas 80:20 Filter Coffee 200 g", 128.0, 200),
            "zepto": ("Malgudi Filter Coffee 200 g", 132.0, 200),
            "instamart": ("Narasu's Filter Coffee 200 g", 124.0, 200),
        },
    ),
]

PLATFORM_RULES: dict[str, dict] = {
    "blinkit": {
        "name": "Blinkit",
        "delivery_fee": 25.0,
        "free_above": 199.0,
        "handling_fee": 5.0,
        "eta_min": 11,
        "search_template": "https://blinkit.com/s/?q={q}",
    },
    "zepto": {
        "name": "Zepto",
        "delivery_fee": 29.0,
        "free_above": 199.0,
        "handling_fee": 6.0,
        "eta_min": 10,
        "search_template": "https://www.zeptonow.com/search?query={q}",
    },
    "instamart": {
        "name": "Swiggy Instamart",
        "delivery_fee": 30.0,
        "free_above": 249.0,
        "handling_fee": 5.0,
        "eta_min": 14,
        "search_template": "https://www.swiggy.com/instamart/search?custom_back=true&query={q}",
    },
}


def extract_unique_ingredients(project: RecipeProject) -> list[str]:
    """Collect deduplicated ingredient strings from all steps in a recipe."""
    seen: set[str] = set()
    items: list[str] = []
    for step in project.steps:
        for raw in step.ingredients_used:
            cleaned = raw.strip()
            if not cleaned:
                continue
            key = re.sub(r"\s+", " ", cleaned.lower())
            if key not in seen:
                seen.add(key)
                items.append(cleaned)
    if not items:
        items = ["Fresh seasonal produce", "Desi ghee", "Whole spices"]
    return items


def _unit_label(price: float, pack_amount: int, unit: str) -> str:
    if unit == "pc":
        return f"₹{price / max(pack_amount, 1):.0f}/pc"
    per = "kg" if unit == "g" else "L"
    return f"₹{(price / max(pack_amount, 1)) * 1000:.0f}/{per}"


def _match_catalog_item(ingredient: str, multiplier: float):
    lower = ingredient.lower()
    for pattern, display_name, base_needed, unit, store_map in SAMPLE_CATALOG:
        if re.search(pattern, lower):
            return display_name, round(base_needed * multiplier, 1), unit, store_map

    # Generic fallback for arbitrary uploaded dishes
    fallback_map = {
        "blinkit": (f"{ingredient} (250 g pack)", 75.0, 250),
        "zepto": (f"{ingredient} (250 g pack)", 79.0, 250),
        "instamart": (f"{ingredient} (250 g pack)", 72.0, 250),
    }
    return ingredient, round(250.0 * multiplier, 1), "g", fallback_map


def optimize_pantry_basket(
    project: RecipeProject,
    owned_ingredients: list[str],
    servings_multiplier: float = 1.0,
) -> PantryOptimizeResponse:
    """
    Compute missing ingredients from the recipe, optimize pack counts (e.g. 2x500ml vs 1L),
    apply delivery/free-delivery thresholds across Blinkit, Zepto, and Swiggy Instamart,
    and evaluate single-app vs split-basket savings.
    """
    all_ingredients = extract_unique_ingredients(project)
    owned_lower = {o.strip().lower() for o in owned_ingredients}
    missing = [ing for ing in all_ingredients if ing.strip().lower() not in owned_lower]

    basket_items: list[IngredientBasketItem] = []
    store_subtotals: dict[str, float] = {p: 0.0 for p in PLATFORM_RULES}
    store_line_details: dict[str, list[str]] = {p: [] for p in PLATFORM_RULES}

    best_split_items_total = 0.0
    split_platforms_used: set[str] = set()
    split_assignments: list[str] = []

    for raw_ing in missing:
        display_name, needed_amt, unit, store_map = _match_catalog_item(raw_ing, servings_multiplier)
        options: list[PlatformItemOption] = []
        cheapest_opt: PlatformItemOption | None = None

        for pid, (pack_title, pack_price, pack_amt) in store_map.items():
            packs_needed = max(1, math.ceil(needed_amt / max(pack_amt, 1)))
            line_total = round(packs_needed * pack_price, 2)
            rule = PLATFORM_RULES[pid]
            search_url = rule["search_template"].format(q=quote_plus(display_name))

            opt = PlatformItemOption(
                platform_id=pid,
                platform_name=rule["name"],
                product_title=pack_title,
                pack_amount=pack_amt,
                pack_unit=unit,
                pack_price_inr=pack_price,
                packs_needed=packs_needed,
                line_total_inr=line_total,
                unit_price_label=_unit_label(pack_price, pack_amt, unit),
                search_url=search_url,
            )
            options.append(opt)
            store_subtotals[pid] += line_total
            store_line_details[pid].append(f"{packs_needed}x {pack_title} (₹{line_total:.0f})")

            if cheapest_opt is None or line_total < cheapest_opt.line_total_inr:
                cheapest_opt = opt

        if cheapest_opt is not None:
            best_split_items_total += cheapest_opt.line_total_inr
            split_platforms_used.add(cheapest_opt.platform_id)
            split_assignments.append(
                f"{display_name} -> {cheapest_opt.platform_name} (₹{cheapest_opt.line_total_inr:.0f})"
            )

        basket_items.append(
            IngredientBasketItem(
                ingredient=raw_ing,
                normalized_name=display_name,
                needed_label=f"{needed_amt:g} {unit}",
                options=sorted(options, key=lambda o: o.line_total_inr),
                cheapest_platform=cheapest_opt.platform_name if cheapest_opt else "",
            )
        )

    platform_summaries: list[PlatformBasketSummary] = []
    for pid, rule in PLATFORM_RULES.items():
        subtotal = round(store_subtotals[pid], 2)
        if not missing:
            delivery = 0.0
            handling = 0.0
            gap_to_free = 0.0
        else:
            delivery = 0.0 if subtotal >= rule["free_above"] else rule["delivery_fee"]
            handling = rule["handling_fee"]
            gap_to_free = max(0.0, round(rule["free_above"] - subtotal, 2))
        total = round(subtotal + delivery + handling, 2)
        platform_summaries.append(
            PlatformBasketSummary(
                platform_id=pid,
                platform_name=rule["name"],
                items_subtotal_inr=subtotal,
                delivery_fee_inr=delivery,
                handling_fee_inr=handling,
                total_inr=total,
                eta_min=rule["eta_min"],
                free_delivery_gap_inr=gap_to_free,
                line_items=store_line_details[pid],
            )
        )

    platform_summaries.sort(key=lambda s: s.total_inr)
    best_single = platform_summaries[0] if platform_summaries else None

    split_fees = sum(
        (0.0 if store_subtotals[p] >= PLATFORM_RULES[p]["free_above"] else PLATFORM_RULES[p]["delivery_fee"])
        + PLATFORM_RULES[p]["handling_fee"]
        for p in split_platforms_used
        if missing
    )
    split_total = round(best_split_items_total + split_fees, 2)

    if not missing:
        verdict = "Your kitchen already has every ingredient for this recipe!"
        split_recommended = False
    elif best_single and split_total + 10 < best_single.total_inr and len(split_platforms_used) > 1:
        savings = round(best_single.total_inr - split_total, 2)
        verdict = (
            f"Split across {len(split_platforms_used)} apps for ₹{split_total:.0f} "
            f"(saves ₹{savings:.0f} vs {best_single.platform_name}'s ₹{best_single.total_inr:.0f})."
        )
        split_recommended = True
    elif best_single:
        tip = (
            f" Add ₹{best_single.free_delivery_gap_inr:.0f} more to unlock free delivery."
            if best_single.free_delivery_gap_inr > 0
            else " Free delivery unlocked!"
        )
        verdict = (
            f"Order all on {best_single.platform_name} for ₹{best_single.total_inr:.0f} "
            f"(ETA ~{best_single.eta_min} min).{tip}"
        )
        split_recommended = False
    else:
        verdict = "No platforms evaluated."
        split_recommended = False

    return PantryOptimizeResponse(
        project_id=project.id,
        all_ingredients=all_ingredients,
        missing_ingredients=missing,
        servings_multiplier=servings_multiplier,
        items=basket_items,
        platform_totals=platform_summaries,
        split_total_inr=split_total,
        split_recommended=split_recommended,
        split_breakdown=split_assignments,
        verdict=verdict,
        pricing_note="Estimated sample Indian winter store rates & pack sizes; click any item to open live store search.",
    )
