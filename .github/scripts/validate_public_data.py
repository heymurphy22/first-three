"""Validate generated public data before it is published."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def main():
    news = read("news.json")
    stories = news.get("stories")
    if not news.get("date") or not isinstance(stories, list) or len(stories) != 3:
        raise ValueError("Current edition must have a date and exactly three stories")
    headlines = []
    for story in stories:
        if not isinstance(story, dict) or not str(story.get("headline") or "").strip():
            raise ValueError("Current edition contains a missing headline")
        source = str(story.get("source") or "").strip()
        if not source.startswith("https://"):
            raise ValueError("Current edition contains a missing or insecure source link")
        if not str(story.get("description") or "").strip() or len(story["description"].strip()) < 35:
            raise ValueError("Current edition contains a missing or unusable story description")
        if not str(story.get("why_it_matters") or "").strip():
            raise ValueError("Current edition contains a missing Why It Matters explanation")
        image = str(story.get("image") or "").strip().lower()
        generic_image_markers = (
            "abc_news_default", "default_2000x2000", "placeholder",
            "default-image", "no-image", "weekday_headlines",
            "headlines_hpmain"
        )
        if image and any(marker in image for marker in generic_image_markers):
            raise ValueError("Current edition contains a generic placeholder image instead of a story image")
        if news.get("broadcast_status") == "confirmed" and not image:
            raise ValueError("Confirmed broadcast contains a story without an image")
        headlines.append(story["headline"].strip().casefold())
    if len(set(headlines)) != 3:
        raise ValueError("Current edition contains duplicate headlines")
    for name, key in (
        ("edition-archive.json", "editions"),
        ("story-tracker.json", "stories"),
        ("source-comparison.json", "stories"),
    ):
        if not isinstance(read(name).get(key), list):
            raise ValueError(f"{name} has an invalid {key} collection")
    print("Public data integrity checks passed.")


if __name__ == "__main__":
    main()
