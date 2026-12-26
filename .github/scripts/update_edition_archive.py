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
        raw = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return {}

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as error:
        raise RuntimeError(
            f"Refusing to continue: {path} contains invalid JSON "
            f"(line {error.lineno}, column {error.colno})."
        ) from error

    if not isinstance(data, dict):
        raise RuntimeError(
            f"Refusing to continue: {path} must contain a JSON object."
        )

    return data


def save_json(path, data):
    serialized = json.dumps(
        data,
        indent=2,
        ensure_ascii=False
    ) + "\n"

    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(serialized, encoding="utf-8")
    temporary.replace(path)

def main():

    print("Starting First Three Edition Archive...")

    news = read_json(NEWS_FILE)

    if not news:
        print("No current edition. Archive preserved.")
        return

    edition_date = news.get("date")
    stories = news.get("stories", [])

    if (
        not edition_date
        or not isinstance(stories, list)
        or len(stories) != 3
    ):
        print("Invalid edition. Archive preserved.")
        return

    try:
        datetime.strptime(
            edition_date,
            "%Y-%m-%d"
        )

    except (TypeError, ValueError):
        print("Invalid edition date. Archive preserved.")
        return

    if any(
        not isinstance(story, dict)
        or not story.get("headline")
        or not story.get("source")
        for story in stories
    ):
        print("Incomplete stories. Archive preserved.")
        return

    # Only finalized broadcasts and confirmed preemptions belong in the archive.
    # Ordinary estimates remain on the live site and in the story tracker.
    if (
        news.get("edition_type") != "broadcast"
        and news.get("broadcast_status") != "preempted"
    ):
        print("Unconfirmed estimate. Archive preserved.")
        return

    archive = read_json(ARCHIVE_FILE)

    editions = archive.get("editions", [])

    if not isinstance(editions, list):
        raise RuntimeError(
            "Existing edition archive has an invalid 'editions' field. "
            "Archive was not changed."
        )

    if any(
        not isinstance(edition, dict) or not edition.get("date")
        for edition in editions
    ):
        raise RuntimeError(
            "Existing edition archive contains an invalid edition record. "
            "Archive was not changed."
        )

    original_editions = list(editions)

    edition_type = news.get(
        "edition_type",
        "estimate"
    )

    existing_index = next(
        (
            index
            for index, edition in enumerate(editions)
            if edition.get("date") == edition_date
        ),
        None
    )

    existing_edition = (
        editions[existing_index]
        if existing_index is not None
        else {}
    )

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
        "broadcast_status": news.get(
            "broadcast_status",
            (
                "confirmed"
                if edition_type == "broadcast"
                else "awaiting_broadcast"
            )
        ),
        "broadcast_note": news.get(
            "broadcast_note",
            ""
        ),
        "preemption_reason": news.get(
            "preemption_reason",
            ""
        ),
        "updated_at": news.get(
            "updated_at",
            ""
        ),
        "archived_at": (
            existing_edition.get("archived_at")
            or datetime.now(EASTERN).isoformat()
        ),
        "source_url": news.get(
            "source_url",
            ""
        ),
        "accuracy": news.get(
            "accuracy",
            {}
        ),
        "stories": [
            {
                "category": story.get("category", ""),
                "headline": story.get("headline", ""),
                "description": story.get("description", ""),
                "why_it_matters": story.get("why_it_matters", ""),
                "source": story.get("source", ""),
                "image": story.get("image", "")
            }
            for story in stories
        ]
    }

    if existing_index is not None:

        existing = editions[existing_index]

        # A confirmed broadcast or preemption is a finalized edition.
        # Never downgrade either one to an ordinary estimate.
        existing_is_final = (
            existing.get("edition_type") == "broadcast"
            or existing.get("broadcast_status") == "preempted"
        )

        incoming_is_final = (
            edition_type == "broadcast"
            or news.get("broadcast_status") == "preempted"
        )

        if existing_is_final and not incoming_is_final:
            print("A finalized broadcast or preemption is already archived.")
            print("A non-final estimate cannot replace it.")
            print("Archive preserved.")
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

    if editions == original_editions:
        print("Archive is unchanged. No data file write needed.")
        return

    result = {
        "version": 1,
        "updated_at": datetime.now(EASTERN).isoformat(),
        "total_editions": len(editions),
        "editions": editions
    }

    save_json(ARCHIVE_FILE, result)

    print("Archive successfully saved.")
    print("Total archived editions:", len(editions))


if __name__ == "__main__":
    main()
