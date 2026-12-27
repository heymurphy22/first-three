# ============================================
# FIRST THREE — AUTOMATIC STORY TRACKER
# ============================================

import json
import os
import re
import hashlib

from datetime import datetime, date, timedelta
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from difflib import SequenceMatcher
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[2]

NEWS_FILE = ROOT / "news.json"
TRACKER_FILE = ROOT / "story-tracker.json"
ARCHIVE_FILE = ROOT / "edition-archive.json"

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

        # ABC sometimes publishes the same article at /amp/ and non-AMP
        # URLs. Its numeric story ID is the stable identity across both.
        query = parse_qs(parsed.query)
        story_id = (query.get("id") or [""])[0]
        if not story_id:
            match = re.search(r"-(\d{6,})$", parsed.path)
            story_id = match.group(1) if match else ""

        host = parsed.netloc.lower().removeprefix("www.")
        # A shared episode guide is not an individual story identity.
        if host == "abc.com" and "/episode-guide" in parsed.path.lower():
            return ""
        if story_id and host.endswith("abcnews.com"):
            return f"abcnews.com/story/{story_id}"

        path = re.sub(r"/amp(?=/)", "", parsed.path, flags=re.IGNORECASE)
        return host + path.rstrip("/").lower()

    except Exception:
        return ""


TOPIC_STOP_WORDS = {
    "the", "and", "for", "with", "from", "that", "this", "into",
    "after", "before", "over", "under", "about", "while", "when",
    "where", "what", "who", "why", "how", "its", "their", "they",
    "them", "there", "here", "have", "has", "had", "was", "were",
    "are", "is", "be", "been", "being", "will", "would", "could",
    "should", "may", "might", "can", "not", "but", "than", "then",
    "also", "just", "more", "most", "some", "many", "much", "one",
    "two", "three", "new", "latest", "live", "video", "photos",
    "official", "officials", "said", "says", "say", "according",
    "report", "reports", "reported", "news", "abc", "us", "u.s",
    "government", "administration", "potential", "related", "week",
    "high", "level", "into", "being", "their", "which", "whose"
}


TOPIC_ALIASES = {
    "cubans": "cuba",
    "cuban": "cuba",
    "israeli": "israel",
    "israelis": "israel",
    "russians": "russia",
    "russian": "russia",
    "ukrainian": "ukraine",
    "ukrainians": "ukraine",
    "americans": "america",
    "american": "america",
    "chinese": "china",
    "iranian": "iran",
    "iranians": "iran",
    "palestinian": "palestine",
    "palestinians": "palestine"
}


def topic_tokens(story):
    text = " ".join([
        str(story.get("headline", "")),
        str(story.get("description", ""))
    ]).lower()
    words = re.findall(r"[a-z0-9]+", text)
    tokens = set()

    for word in words:
        if word in TOPIC_STOP_WORDS or len(word) < 3:
            continue

        word = TOPIC_ALIASES.get(word, word)

        # Light singularization catches simple headline variants.
        if word.endswith("ies") and len(word) > 5:
            word = word[:-3] + "y"
        elif word.endswith("s") and not word.endswith(("ss", "us")) and len(word) > 4:
            word = word[:-1]

        tokens.add(word)

    return tokens


def topic_similarity(first, second):
    first_tokens = topic_tokens(first)
    second_tokens = topic_tokens(second)

    if not first_tokens or not second_tokens:
        return 0.0, 0

    shared = first_tokens & second_tokens
    union = first_tokens | second_tokens
    return len(shared) / len(union), len(shared)


def story_series(story):
    """Return a conservative editorial thread anchored to the headline's subject.

    Descriptions can be contaminated by a previous merge or shared page.
    They may confirm context, but must never introduce an unrelated subject.
    """
    headline = normalize(story.get("headline", ""))
    description = normalize(story.get("description", ""))
    headline_tokens = set(headline.split())
    context_tokens = headline_tokens | set(description.split())

    cuba_subject = headline_tokens.intersection({"cuba", "cuban", "cubans", "guantanamo"})
    if cuba_subject and context_tokens.intersection({
        "us", "military", "diplomat", "diplomats", "intervention",
        "pentagon", "pressure", "troops", "embassy", "navy", "warship"
    }):
        return "cuba-us-relations"
    if headline_tokens.intersection({"storm", "snow", "ice", "blizzard"}) and context_tokens.intersection({"travel", "holiday", "flights", "airport"}):
        return "holiday-weather"
    if headline_tokens.intersection({"ukraine", "kyiv", "zaporizhzhia"}) and context_tokens.intersection({"russia", "russian", "strike", "war", "military", "missile"}):
        return "ukraine-war"
    if headline_tokens.intersection({"gaza", "palestine", "palestinian", "israel", "israeli"}) and context_tokens.intersection({"war", "ceasefire", "strike", "military", "hostage", "protest"}):
        return "israel-gaza-conflict"
    return ""


def same_story_topic(first, second):
    first_series = story_series(first)
    second_series = story_series(second)
    if first_series and first_series == second_series:
        first_series_date = parse_date(first.get("last_seen_date") or first.get("last_seen") or first.get("date"))
        second_series_date = parse_date(second.get("last_seen_date") or second.get("last_seen") or second.get("date"))
        if not first_series_date or not second_series_date or abs((first_series_date - second_series_date).days) <= 14:
            return True

    first_url = canonical_url(first.get("source", ""))
    second_url = canonical_url(second.get("source", ""))

    if first_url and second_url and first_url == second_url:
        return True

    # A contaminated or overly broad description must not merge two
    # unrelated headlines. Topic-series matches above are the explicit
    # exception for genuinely developing coverage.
    first_headline_tokens = topic_tokens({"headline": first.get("headline", ""), "description": ""})
    second_headline_tokens = topic_tokens({"headline": second.get("headline", ""), "description": ""})
    headline_shared = len(first_headline_tokens & second_headline_tokens)
    headline_score = SequenceMatcher(
        None,
        normalize(first.get("headline", "")),
        normalize(second.get("headline", ""))
    ).ratio()
    if first_headline_tokens and second_headline_tokens and headline_shared < 2 and headline_score < 0.55:
        return False

    score, shared_count = topic_similarity(first, second)

    first_date = parse_date(
        first.get("last_seen_date") or first.get("last_seen") or first.get("date")
    )
    second_date = parse_date(
        second.get("last_seen_date") or second.get("last_seen") or second.get("date")
    )

    # Exact article identity can merge across any interval; topic matches
    # remain time-bounded to avoid merging unrelated recurrences.
    if first_date and second_date and abs((first_date - second_date).days) > 14:
        return False

    first_headline = normalize(first.get("headline", ""))
    second_headline = normalize(second.get("headline", ""))
    if first_headline and second_headline:
        headline_score = SequenceMatcher(None, first_headline, second_headline).ratio()
        if headline_score >= 0.92 and min(len(first_headline.split()), len(second_headline.split())) >= 3:
            return True

    # Long descriptions dilute Jaccard similarity, so also compare the
    # shared terms with the smaller token set.
    first_tokens = topic_tokens(first)
    second_tokens = topic_tokens(second)
    if shared_count < 3 or not first_tokens or not second_tokens:
        return False

    overlap = shared_count / min(len(first_tokens), len(second_tokens))
    return score >= 0.16 and overlap >= 0.62


def merge_story_records(keeper, duplicate):
    # Combine timelines without allowing an estimate to overwrite a broadcast.
    entries = list(keeper.get("timeline", [])) + list(duplicate.get("timeline", []))
    merged = {}

    for entry in entries:
        key = (entry.get("date", ""), entry.get("edition_type", ""))
        old = merged.get(key)

        if old is None or len(str(entry)) > len(str(old)):
            merged[key] = entry

    # Preserve both an estimate and its confirmed broadcast update on the
    # same date. They are separate editorial snapshots, not duplicates.
    keeper["timeline"] = sorted(
        merged.values(),
        key=lambda item: (
            item.get("date", ""),
            0 if item.get("edition_type") == "estimate" else 1
        )
    )

    first_dates = [
        value for value in (
            keeper.get("first_seen"),
            duplicate.get("first_seen")
        ) if parse_date(value)
    ]
    if first_dates:
        keeper["first_seen"] = min(first_dates)

    # On the same date, prefer a real ABC article URL over a generic
    # episode-guide link, then retain the richest available metadata.
    latest = max(
        [keeper, duplicate],
        key=lambda item: (
            parse_date(item.get("last_seen_date") or item.get("last_seen")) or date.min,
            int(bool(canonical_url(item.get("source", ""))) and
                (urlparse(item.get("source", "")).hostname or "").endswith("abcnews.com")),
            len(str(item.get("description", ""))),
            int(bool(item.get("image")))
        )
    )

    for field in ("headline", "description", "source", "image",
                  "last_seen", "last_seen_date", "status"):
        if latest.get(field):
            keeper[field] = latest[field]

    if not keeper.get("image"):
        keeper["image"] = duplicate.get("image", "")

    return keeper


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
    best_story = None
    best_score = 0.0

    for existing in tracked_stories:
        if same_story_topic(story, existing):
            score, _ = topic_similarity(story, existing)

            # Only a non-empty canonical URL can establish exact identity.
            # Two missing URLs must never be treated as the same article.
            incoming_url = canonical_url(story.get("source", ""))
            existing_url = canonical_url(existing.get("source", ""))
            if incoming_url and incoming_url == existing_url:
                return existing

            # Exact headline matches may have no remaining topic tokens.
            if best_story is None or score > best_score:
                best_score = score
                best_story = existing

    return best_story


def deduplicate_stories(stories):
    """Merge duplicate records without discarding their edition timelines."""
    deduplicated = []
    merged_count = 0

    for story in stories:
        match = next(
            (existing for existing in deduplicated
             if same_story_topic(story, existing)),
            None
        )
        if match is None:
            deduplicated.append(story)
            continue

        merge_story_records(match, story)
        merged_count += 1
        print("Merged duplicate tracked story:", story.get("headline", ""))

    return deduplicated, merged_count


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
        if (
            entry.get("date") == edition_date.isoformat()
            and entry.get("edition_type", "") == edition_type
        ):
            if entry == new_entry:
                return False
            timeline[index] = new_entry
            return True

    timeline.append(new_entry)

    timeline.sort(
        key=lambda item: (
            item.get("date", ""),
            0 if item.get("edition_type") == "estimate" else 1
        )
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
        "topic_group": story_series(story),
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
        # Same-day headline revisions are wording changes, not new developments.
        # Only a later edition with a changed headline earns the Updated status.
        if previous_date and edition_date > previous_date:
            existing["status"] = "Updated"
        elif existing.get("status") == "Updated":
            existing["status"] = "Developing"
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

    series = story_series(incoming)
    if series:
        if existing.get("topic_group") != series:
            existing["topic_group"] = series
            changed = True
        if existing.get("status") != "Developing":
            existing["status"] = "Developing"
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

    is_preempted_edition = news.get("broadcast_status") == "preempted"
    if edition_date != expected_date and not is_preempted_edition:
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

    # Retain confirmed broadcasts and estimates from explicitly preempted episodes.
    archive = read_json(ARCHIVE_FILE)
    preempted_editions = [
        edition for edition in archive.get("editions", [])
        if edition.get("broadcast_status") == "preempted"
    ]
    preempted_dates = {edition.get("date") for edition in preempted_editions}

    retained_stories = []
    for story in tracked_stories:
        timeline = story.get("timeline", [])
        retained_timeline = []
        for entry in timeline:
            entry_date = entry.get("date", "")
            entry_type = entry.get("edition_type", "")
            if entry_type in ("broadcast", "preempted"):
                retained_timeline.append(entry)
            elif entry_type == "estimate" and entry_date in preempted_dates:
                entry["edition_type"] = "preempted"
                retained_timeline.append(entry)
            elif entry_type == "estimate" and any(
                item.get("edition_type") == "broadcast"
                for item in timeline
            ):
                # Keep the original estimate as the first update in a story
                # that later received confirmed broadcast coverage.
                retained_timeline.append(entry)

        if not retained_timeline:
            print("Removed ordinary unconfirmed estimate:",
                  story.get("headline", ""))
            changed = True
            continue

        if len(retained_timeline) != len(timeline):
            changed = True
        story["timeline"] = retained_timeline
        broadcast_entries = [e for e in retained_timeline if e.get("edition_type") == "broadcast"]
        visible_entries = broadcast_entries or retained_timeline
        dates = [e.get("date", "") for e in visible_entries if e.get("date")]
        if dates:
            story["first_seen"] = min(dates)
            story["last_seen"] = max(dates)
            story["last_seen_date"] = max(dates)
        if not broadcast_entries:
            story["status"] = "Preempted Estimate"
        retained_stories.append(story)

    tracked_stories = retained_stories

    # Restore all preempted estimates from the permanent archive so they
    # remain discoverable even if earlier cleanup removed them.
    for edition in preempted_editions:
        preempted_date = parse_date(edition.get("date"))
        if not preempted_date:
            continue
        for archived in edition.get("stories", []):
            if not archived.get("headline"):
                continue
            incoming = {
                "headline": archived.get("headline", ""),
                "description": archived.get("description", ""),
                "source": archived.get("source", ""),
                "image": archived.get("image", "")
            }
            existing = find_existing_story(incoming, tracked_stories)
            entry = make_timeline_entry(incoming, preempted_date, "preempted")
            if existing:
                timeline = existing.setdefault("timeline", [])
                if not any(
                    item.get("date") == entry["date"]
                    and item.get("edition_type") in ("broadcast", "preempted")
                    for item in timeline
                ):
                    timeline.append(entry)
                    timeline.sort(key=lambda item: item.get("date", ""))
                    changed = True
            else:
                restored = create_story(incoming, preempted_date, "preempted")
                restored["status"] = "Preempted Estimate"
                tracked_stories.append(restored)
                changed = True
                print("Restored preempted estimate:", incoming["headline"])

    # Repair duplicates on every run, including estimates and preemptions.
    tracked_stories, merged_count = deduplicate_stories(tracked_stories)
    if merged_count:
        changed = True

    is_preempted = news.get("broadcast_status") == "preempted"
    if edition_type != "broadcast" and not is_preempted:
        if changed:
            tracker = {
                "version": 1,
                "updated_at": datetime.now(EASTERN).isoformat(),
                "stories": tracked_stories
            }
            save_json(TRACKER_FILE, tracker)
            print("Removed ordinary estimates and preserved preemptions.")
        else:
            print("Ordinary estimate ignored. Story Tracker unchanged.")
        return

    if is_preempted:
        for incoming in incoming_stories:
            headline = incoming.get("headline", "").strip()
            if len(headline) < 10:
                continue
            existing = find_existing_story(incoming, tracked_stories)
            if existing:
                update_timeline(existing, incoming, edition_date, "preempted")
                if not any(
                    item.get("date") == edition_date.isoformat()
                    and item.get("edition_type") == "broadcast"
                    for item in existing.get("timeline", [])
                ):
                    existing["status"] = "Preempted Estimate"
            else:
                story = create_story(incoming, edition_date, "preempted")
                story["status"] = "Preempted Estimate"
                tracked_stories.append(story)
            changed = True
        tracker = {
            "version": 1,
            "updated_at": datetime.now(EASTERN).isoformat(),
            "stories": tracked_stories
        }
        save_json(TRACKER_FILE, tracker)
        print("Preempted estimates saved without implying a broadcast.")
        return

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
