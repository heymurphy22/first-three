# ============================================
# FIRST THREE — AUTOMATIC STORY TRACKER
# ============================================

import json
import os
import re
import hashlib

from datetime import datetime, date, timedelta
from pathlib import Path
from urllib.parse import urlparse
from difflib import SequenceMatcher
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[2]

NEWS_FILE = ROOT / "news.json"
TRACKER_FILE = ROOT / "story-tracker.json"

EASTERN = ZoneInfo("America/New_York")
ARCHIVE_AFTER_DAYS = 7


# ============================================
# FILE HELPERS
# ============================================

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

# ============================================
# TEXT AND URL HELPERS
# ============================================

def normalize(value):
    value = str(value or "").lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def canonical_url(value):
    if not value:
        return ""

    try:
        parsed = urlparse(value.strip())

        if parsed.scheme not in ("http", "https"):
            return ""

        return (
            parsed.netloc.lower().removeprefix("www.")
            + parsed.path.rstrip("/").lower()
        )

    except Exception:
        return ""


def headline_similarity(first, second):
    first = normalize(first)
    second = normalize(second)

    if not first or not second:
        return 0

    return SequenceMatcher(
        None,
        first,
        second
    ).ratio()


def make_story_id(story):
    original = (
        canonical_url(story.get("source", ""))
        or normalize(story.get("headline", ""))
    )

    return hashlib.sha1(
        original.encode("utf-8")
    ).hexdigest()[:12]


# ============================================
# DATE HELPERS
# ============================================

def expected_edition_date():
    now = datetime.now(EASTERN)

    # Use the intended scheduled hour when GitHub starts a queued run late.
    schedule = os.environ.get(
        "FIRST_THREE_SCHEDULE",
        ""
    ).strip()

    fields = schedule.split()

    if len(fields) == 5 and fields[1] in ("0-1", "2"):
        return now.date() - timedelta(days=1)

    # Fallback for manual runs outside the scheduled workflow.
    if now.hour <= 2:
        return now.date() - timedelta(days=1)

    return now.date()


def parse_date(value):
    try:
        return date.fromisoformat(str(value))
    except (TypeError, ValueError):
        return None


# ============================================
# STORY MATCHING
# ============================================

def find_existing_story(story, tracked_stories):
    incoming_source = canonical_url(
        story.get("source", "")
    )

    incoming_headline = story.get("headline", "")

    best_story = None
    best_score = 0

    for existing in tracked_stories:

        existing_source = canonical_url(
            existing.get("source", "")
        )

        # An identical article URL is the strongest match.
        if (
            incoming_source
            and existing_source
            and incoming_source == existing_source
        ):
            return existing

        score = headline_similarity(
            incoming_headline,
            existing.get("headline", "")
        )

        if score > best_score:
            best_score = score
            best_story = existing

    # Avoid merging unrelated stories based on weak similarities.
    if best_score >= 0.72:
        return best_story

    return None


# ============================================
# TIMELINE HELPERS
# ============================================

def make_timeline_entry(story, edition_date, edition_type):
    return {
        "date": edition_date.isoformat(),
        "headline": story.get("headline", ""),
        "description": story.get("description", ""),
        "source": story.get("source", ""),
        "image": story.get("image", ""),
        "edition_type": edition_type
    }


def update_timeline(existing, incoming, edition_date, edition_type):
    timeline = existing.setdefault("timeline", [])

    new_entry = make_timeline_entry(
        incoming,
        edition_date,
        edition_type
    )

    for index, entry in enumerate(timeline):
        if entry.get("date") == edition_date.isoformat():

            # Prefer the actual broadcast over that day's estimate.
            old_type = entry.get("edition_type", "")

            if (
                old_type != "broadcast"
                or edition_type == "broadcast"
            ):
                timeline[index] = new_entry
                return True

            return False

    timeline.append(new_entry)

    timeline.sort(
        key=lambda item: item.get("date", "")
    )

    return True


# ============================================
# CREATE A NEW TRACKED STORY
# ============================================

def create_story(story, edition_date, edition_type):
    entry = make_timeline_entry(
        story,
        edition_date,
        edition_type
    )

    return {
        "id": make_story_id(story),
        "headline": story.get("headline", ""),
        "description": story.get("description", ""),
        "source": story.get("source", ""),
        "image": story.get("image", ""),
        "first_seen": edition_date.isoformat(),
        "last_seen": edition_date.isoformat(),
        "last_seen_date": edition_date.isoformat(),
        "status": "Developing",
        "timeline": [entry]
    }


# ============================================
# UPDATE AN EXISTING STORY
# ============================================

def update_existing_story(
    existing,
    incoming,
    edition_date,
    edition_type
):
    incoming_headline = incoming.get("headline", "")
    old_headline = existing.get("headline", "")

    previous_date = parse_date(
        existing.get("last_seen_date")
    )

    if previous_date and edition_date < previous_date:
        return False

    headline_changed = (
        normalize(incoming_headline)
        != normalize(old_headline)
    )

    timeline_changed = update_timeline(
        existing,
        incoming,
        edition_date,
        edition_type
    )

    changed = timeline_changed

    if headline_changed:
        existing["headline"] = incoming_headline
        existing["status"] = "Updated"
        changed = True

    elif previous_date and edition_date > previous_date:
        existing["status"] = "Developing"
        changed = True

    elif existing.get("status") == "No Recent Coverage":
        existing["status"] = "Developing"
        changed = True

    for field in ("description", "source", "image"):
        new_value = incoming.get(field, "")

        if new_value and existing.get(field) != new_value:
            existing[field] = new_value
            changed = True

    if edition_date > (previous_date or edition_date):
        existing["last_seen"] = edition_date.isoformat()
        existing["last_seen_date"] = edition_date.isoformat()
        changed = True

    return changed


# ============================================
# AUTOMATIC ARCHIVING
# ============================================

def update_archive_status(stories, edition_date):
    changed = False

    for story in stories:
        last_seen = parse_date(
            story.get("last_seen_date")
        )

        if not last_seen:
            continue

        days_since_seen = (edition_date - last_seen).days

        if (
            days_since_seen >= ARCHIVE_AFTER_DAYS
            and story.get("status") != "No Recent Coverage"
            and story.get("status") != "Resolved"
        ):
            story["status"] = "No Recent Coverage"
            changed = True

    return changed


# ============================================
# MAIN TRACKER UPDATE
# ============================================

def main():
    print("Starting First Three Story Tracker...")

    news = read_json(NEWS_FILE)

    if not news:
        print("No news.json found. Tracker was not changed.")
        return

    edition_date = parse_date(news.get("date"))

    if not edition_date:
        print("News edition has no valid date.")
        return

    expected_date = expected_edition_date()

    if edition_date != expected_date:
        print(
            "The current news edition is not today's expected edition."
        )
        print("Expected:", expected_date.isoformat())
        print("Found:", edition_date.isoformat())
        print("Tracker was not changed.")
        return

    incoming_stories = news.get("stories", [])

    if not isinstance(incoming_stories, list) or not incoming_stories:
        print("No stories found in the current edition.")
        return

    edition_type = news.get("edition_type", "estimate")

    tracker = read_json(TRACKER_FILE)

    if not isinstance(tracker, dict):
        tracker = {}

    tracked_stories = tracker.get("stories", [])

    if not isinstance(tracked_stories, list):
        raise RuntimeError(
            "Existing Story Tracker has an invalid 'stories' field. "
            "Tracker was not changed."
        )

    if any(not isinstance(story, dict) for story in tracked_stories):
        raise RuntimeError(
            "Existing Story Tracker contains an invalid story record. "
            "Tracker was not changed."
        )

    changed = False

    for incoming in incoming_stories:
        headline = incoming.get("headline", "").strip()

        if len(headline) < 10:
            continue

        existing = find_existing_story(
            incoming,
            tracked_stories
        )

        if existing:
            story_changed = update_existing_story(
                existing,
                incoming,
                edition_date,
                edition_type
            )

            if story_changed:
                print("Updated tracked story:", headline)
                changed = True

        else:
            new_story = create_story(
                incoming,
                edition_date,
                edition_type
            )

            tracked_stories.append(new_story)

            print("New tracked story:", headline)
            changed = True

    if update_archive_status(tracked_stories, edition_date):
        print("Updated archive statuses.")
        changed = True

    tracked_stories.sort(
        key=lambda item: item.get("last_seen_date", ""),
        reverse=True
    )

    if changed or not TRACKER_FILE.exists():
        tracker = {
            "version": 1,
            "updated_at": datetime.now(EASTERN).isoformat(),
            "stories": tracked_stories
        }

        save_json(TRACKER_FILE, tracker)

        print("Story Tracker saved successfully.")

    else:
        print("No tracker changes were needed.")

    print("Total tracked stories:", len(tracked_stories))


if __name__ == "__main__":
    main()
