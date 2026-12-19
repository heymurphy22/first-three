```python
import json
import re
import difflib
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlparse, urljoin
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — FIXED NEWS UPDATER
# ============================================

EASTERN = ZoneInfo("America/New_York")

RSS_URL = "https://abcnews.go.com/abcnews/topstories"
ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNewsBot/2.0)"
}

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY"
]


def now_eastern():
    return datetime.now(EASTERN)


def clean_text(value):
    if not value:
        return ""
    return BeautifulSoup(str(value), "html.parser").get_text(
        " ", strip=True
    ).strip()


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def save_json(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )


# ============================================
# PROMOTIONAL STORY FILTER
# ============================================

def is_promotion(headline, description, link):
    title = clean_text(headline).lower()
    summary = clean_text(description).lower()
    url = (link or "").lower()

    # Exact ABC News Live promotion and common variations.
    blocked_titles = [
        "live: abc news live",
        "abc news live",
        "abc news live stream",
        "watch abc news live",
        "abc news 24/7",
        "24/7 coverage of breaking news and live events"
    ]

    if any(blocked in title for blocked in blocked_titles):
        return True

    if "24/7 coverage of breaking news" in summary:
        return True

    if "abcnews.com/video/41463246" in url:
        return True

    if "/video/" in url or "/videos/" in url:
        return True

    if re.search(r"^\s*(live|watch|video)\s*:", title):
        return True

    if "live stream" in title or "livestream" in title:
        return True

    if title in ("abc news", "breaking news", "watch live"):
        return True

    return False


def valid_article(headline, description, link):
    title = clean_text(headline)

    if len(title) < 15:
        return False

    if not link:
        return False

    if not link.startswith(("https://", "http://")):
        return False

    domain = urlparse(link).netloc.lower()

    if not (
        domain.endswith("abcnews.go.com")
        or domain.endswith("abcnews.com")
    ):
        return False

    if is_promotion(title, description, link):
        return False

    if "topstories" in link.lower():
        return False

    return True


# ============================================
# GET REAL ABC ARTICLES
# ============================================

def get_estimated_stories():
    print("Downloading ABC News RSS feed...")

    response = requests.get(
        RSS_URL,
        headers=HEADERS,
        timeout=35
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)

    stories = []
    seen = set()

    for item in root.findall(".//item"):
        headline = clean_text(item.findtext("title"))
        description = clean_text(item.findtext("description"))
        link = clean_text(item.findtext("link"))

        if not valid_article(headline, description, link):
            print("Skipped promotional/invalid item:", headline)
            continue

        normalized = re.sub(
            r"[^a-z0-9]",
            "",
            headline.lower()
        )

        if normalized in seen:
            continue

        seen.add(normalized)

        stories.append({
            "category": LABELS[len(stories)],
            "headline": headline,
            "description": description or
                "Read the latest reporting from ABC News.",
            "source": link,
            "image": ""
        })

        print("Accepted article:", headline)

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            "ABC RSS did not provide three eligible articles. "
            "No promotional stories will be published."
        )

    return stories


# ============================================
# CHECK SAVED ESTIMATE
# ============================================

def estimate_is_valid(estimate, target_date):
    if estimate.get("date") != target_date.isoformat():
        return False

    stories = estimate.get("stories", [])

    if len(stories) != 3:
        return False

    for story in stories:
        headline = story.get("headline", "")
        description = story.get("description", "")
        source = story.get("source", "")

        if not valid_article(headline, description, source):
            print("Invalid saved headline found:", headline)
            return False

    return True


def get_or_create_estimate(target_date):
    estimate = read_json(ESTIMATE_FILE)

    # Do not reuse a saved estimate containing ABC News Live.
    if estimate_is_valid(estimate, target_date):
        print("Saved estimate passed validation.")
        return estimate

    print("Saved estimate is missing or invalid.")
    print("Rebuilding all three stories from ABC RSS...")

    stories = get_estimated_stories()

    estimate = {
        "date": target_date.isoformat(),
        "estimated_at": now_eastern().isoformat(),
        "stories": stories
    }

    save_json(ESTIMATE_FILE, estimate)

    return estimate


# ============================================
# ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def get_actual_episode(target_date):
    response = requests.get(
        ABC_URL,
        headers=HEADERS,
        timeout=35
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    page_text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(pattern, page_text):
        try:
            episode_date = datetime.strptime(
                match.group(1), "%b %d, %Y"
            ).date()
        except ValueError:
            continue

        if episode_date != target_date:
            continue

        headlines = [
            clean_text(part).rstrip(".")
            for part in match.group(2).split(";")
            if clean_text(part)
        ]

        headlines = [
            headline for headline in headlines
            if len(headline) > 12
        ]

        if len(headlines) < 3:
            continue

        episode_url = ABC_URL

        for link in soup.select('a[href*="/episode/"]'):
            href = link.get("href", "")
            if href:
                episode_url = urljoin(ABC_URL, href)
                break

        return headlines[:3], episode_url

    return None, None


# ============================================
# ACCURACY COMPARISON
# ============================================

def normalize(value):
    value = value.lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def compare_headlines(estimates, actuals):
    comparisons = []
    used_actual = set()
    matched = 0

    for estimate in estimates[:3]:
        estimated_title = estimate["headline"]
        best_score = 0
        best_index = None

        for index, actual in enumerate(actuals[:3]):
            if index in used_actual:
                continue

            score = difflib.SequenceMatcher(
                None,
                normalize(estimated_title),
                normalize(actual)
            ).ratio()

            if score > best_score:
                best_score = score
                best_index = index

        is_match = best_score >= 0.55

        if is_match and best_index is not None:
            used_actual.add(best_index)
            matched += 1

        comparisons.append({
            "estimated": estimated_title,
            "actual_match": (
                actuals[best_index]
                if is_match and best_index is not None
                else None
            ),
            "similarity": round(best_score * 100),
            "matched": is_match
        })

    percentage = round((matched / 3) * 100)

    return {
        "percentage": percentage,
        "matched": matched,
        "total": 3,
        "label": f"{percentage}% ACCURACY",
        "comparisons": comparisons
    }


# ============================================
# PUBLISH ESTIMATE
# ============================================

def publish_estimate(estimate):
    now = now_eastern()

    stories = estimate["stories"]

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"], "%Y-%m-%d"
        ).strftime("%A, %B %d, %Y"),
        "edition_type": "estimate",
        "edition_label": "ABC NEWS TOP STORIES",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "stories": stories,
        "accuracy": {
            "percentage": 100,
            "matched": 3,
            "total": 3,
            "label": "100% — TEST MODE",
            "testing": True,
            "comparisons": []
        }
    }

    save_json(OUTPUT, data)

    print("Published three validated ABC articles.")


# ============================================
# PUBLISH ACTUAL BROADCAST
# ============================================

def publish_actual(estimate, actuals, episode_url):
    now = now_eastern()

    accuracy = compare_headlines(
        estimate["stories"],
        actuals
    )

    stories = []

    for index, headline in enumerate(actuals[:3]):
        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": (
                "A leading story featured on World News Tonight."
            ),
            "source": episode_url,
            "image": ""
        })

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"], "%Y-%m-%d"
        ).strftime("%A, %B %d, %Y"),
        "edition_type": "broadcast",
        "edition_label": "WORLD NEWS TONIGHT",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "source_url": episode_url,
        "stories": stories,
        "estimate": estimate,
        "accuracy": accuracy
    }

    save_json(OUTPUT, data)

    print("Published actual broadcast headlines.")
    print("Accuracy:", accuracy["percentage"], "%")


# ============================================
# MAIN SCHEDULE
# ============================================

def main():
    now = now_eastern()
    target_date = now.date()

    # After midnight, continue checking the previous evening.
    if now.hour < 2:
        target_date -= timedelta(days=1)

    print("Eastern time:", now.isoformat())
    print("Broadcast date:", target_date.isoformat())

    # During the evening, publish and validate the estimate.
    if 18 <= now.hour < 22:
        estimate = get_or_create_estimate(target_date)
        publish_estimate(estimate)
        return

    # From 10 PM through 1:59 AM, check for the actual broadcast.
    if now.hour >= 22 or now.hour < 2:
        estimate = get_or_create_estimate(target_date)

        actuals, episode_url = get_actual_episode(target_date)

        if actuals and len(actuals) >= 3:
            publish_actual(
                estimate,
                actuals,
                episode_url
            )
            return

        print("Actual broadcast summary not published yet.")

        # Keep the validated estimate visible.
        publish_estimate(estimate)
        return

    # Before the evening edition, preserve the existing website.
    existing = read_json(OUTPUT)

    if not existing.get("stories"):
        estimate = get_or_create_estimate(target_date)
        publish_estimate(estimate)
        return

    print("Existing edition preserved.")


if __name__ == "__main__":
    main()
```
