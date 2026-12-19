# ============================================
# FIRST THREE — PERMANENT EDITION ARCHIVE
# ============================================

import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]

NEWS_FILE = ROOT / "news.json"
ARCHIVE_FILE = ROOT / "edition-archive.json"

EASTERN = ZoneInfo("America/New_York")


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def save_json(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8"
    )


def main():
    print("Starting First Three Edition Archive...")

    news = read_json(NEWS_FILE)

    if not news:
        print("No current edition. Archive preserved.")
        return

    edition_date = news.get("date")
    stories = news.get("stories", [])

    if not edition_date or len(stories) != 3:
        print("Invalid edition. Archive preserved.")
        return

    try:
        datetime.strptime(edition_date, "%Y-%m-%d")
    except ValueError:
        print("Invalid edition date.")
        return

    if any(
        not story.get("headline") or not story.get("source")
        for story in stories
    ):
        print("Incomplete stories. Archive preserved.")
        return

    archive = read_json(ARCHIVE_FILE)

    if not isinstance(archive, dict):
        archive = {}

    editions = archive.get("editions", [])

    if not isinstance(editions, list):
        editions = []

    edition_type = news.get("edition_type", "estimate")

    new_edition = {
        "date": edition_date,
        "display_date": news.get(
            "display_date",
            edition_date
        ),
        "edition_type": edition_type,
        "edition_label": news.get(
            "edition_label",
            "FIRST THREE DAILY EDITION"
        ),
        "updated_at": news.get("updated_at", ""),
        "archived_at": datetime.now(EASTERN).isoformat(),
        "source_url": news.get("source_url", ""),
        "accuracy": news.get("accuracy", {}),
        "stories": [
            {
                "category": story.get("category", ""),
                "headline": story.get("headline", ""),
                "description": story.get("description", ""),
                "source": story.get("source", ""),
                "image": story.get("image", "")
            }
            for story in stories
        ]
    }

    existing_index = next(
        (
            index
            for index, edition in enumerate(editions)
            if edition.get("date") == edition_date
        ),
        None
    )

    if existing_index is not None:
        existing = editions[existing_index]

        # Never replace a confirmed broadcast with an estimate.
        if (
            existing.get("edition_type") == "broadcast"
            and edition_type != "broadcast"
        ):
            print("Confirmed broadcast already archived.")
            return

        editions[existing_index] = new_edition
        print("Updated existing edition:", edition_date)

    else:
        editions.append(new_edition)
        print("Archived new edition:", edition_date)

    editions.sort(
        key=lambda edition: edition.get("date", ""),
        reverse=True
    )

    archive = {
        "version": 1,
        "updated_at": datetime.now(EASTERN).isoformat(),
        "total_editions": len(editions),
        "editions": editions
    }

    save_json(ARCHIVE_FILE, archive)

    print("Archive successfully saved.")
    print("Total archived editions:", len(editions))


if __name__ == "__main__":
    main()
