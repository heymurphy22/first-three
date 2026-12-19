import json
import re
import difflib
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin, urlparse
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — NEWS, ESTIMATES & ACCURACY
# ============================================

ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
RSS_URL = "https://abcnews.go.com/abcnews/topstories"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThree/4.0)"
}


def now_eastern():
    return datetime.now(EASTERN)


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


def clean_text(value):
    return BeautifulSoup(
        value or "", "html.parser"
    ).get_text(" ", strip=True)


def absolute_url(value):
    return urljoin(RSS_URL, (value or "").strip())


# ============================================
# VALIDATE REAL ARTICLE LINKS
# ============================================

def valid_article(title, link):
    if not title or not link:
        return False

    title_lower = title.lower()
    parsed = urlparse(link)
    host = (parsed.hostname or "").lower()
    path = parsed.path.lower()

    # Only accept actual ABC News article destinations.
    if host not in (
        "abcnews.go.com",
        "www.abcnews.go.com",
        "abcnews.com",
        "www.abcnews.com"
    ):
        return False

    # Never use the general RSS feed or homepage as an article.
    if path.rstrip("/") in (
        "/abcnews/topstories",
        "/",
        "/live",
        "/abcnews/live"
    ):
        return False

    # Exclude ABC News Live and promotional entries.
    blocked_phrases = [
        "abc news live",
        "24/7 coverage",
        "24/7 breaking news",
        "breaking news and live events",
        "live events",
        "watch live",
        "live stream",
        "livestream"
    ]

    if any(phrase in title_lower for phrase in blocked_phrases):
        return False

    if re.match(r"^(LIVE|WATCH)\s*:", title, re.I):
        return False

    # Exclude video-only destinations.
    if any(part in path for part in (
        "/video/",
        "/live/",
        "/livestream"
    )):
        return False

    return True


# ============================================
# EXTRACT IMAGE
# ============================================

def get_item_image(item):
    for element in item.iter():
        tag = element.tag.split("}")[-1].lower()

        if tag in ("thumbnail", "content", "enclosure"):
            candidate = (
                element.attrib.get("url")
                or element.attrib.get("href")
                or ""
            )

            if candidate.startswith("http"):
                return candidate

    description = item.findtext("description") or ""
    image = BeautifulSoup(
        description, "html.parser"
    ).find("img")

    if image:
        return absolute_url(image.get("src", ""))

    return ""


# ============================================
# GET THREE REAL ABC ARTICLES
# ============================================

def get_estimated_stories():
    response = requests.get(
        RSS_URL,
        headers=HEADERS,
        timeout=30
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)

    stories = []
    seen = set()

    for item in root.findall(".//item"):
        title = clean_text(item.findtext("title"))
        description = clean_text(item.findtext("description"))

        # The item link must be the individual article URL.
        link = absolute_url(item.findtext("link"))

        if not valid_article(title, link):
            print("Skipped non-article:", title, link)
            continue

        normalized = re.sub(
            r"\s+", " ", title.lower()
        ).strip()

        if normalized in seen:
            continue

        seen.add(normalized)

        story = {
            "headline": title,
            "description": description,
            "source": link,
            "image": get_item_image(item)
        }

        stories.append(story)

        print("Selected article:", title)
        print("Article link:", link)

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            f"Found only {len(stories)} valid article stories. "
            "Refusing to publish incomplete or promotional stories."
        )

    return stories


# ============================================
# GET ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def get_actual_episode(target_date):
    response = requests.get(
        ABC_URL,
        headers=HEADERS,
        timeout=30
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    page_text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]+\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(pattern, page_text, re.I):
        episode_date = None

        for fmt in ("%b %d, %Y", "%B %d, %Y"):
            try:
                episode_date = datetime.strptime(
                    match.group(1), fmt
                ).date()
                break
            except ValueError:
                pass

        if episode_date != target_date:
            continue

        headlines = [
            clean_text(item).rstrip(".")
            for item in match.group(2).split(";")
            if clean_text(item)
        ]

        if len(headlines) < 3:
            continue

        return headlines[:3], ABC_URL

    return None, None


# ============================================
# ACCURACY CALCULATION
# ============================================

def normalize(text):
    text = text.lower()
    text = re.sub(r"[^a-z0-9 ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def compare_headlines(estimated, actual):
    comparisons = []
    used_actual = set()
    matches = 0

    for item in estimated:
        estimate_title = item["headline"]
        best_score = 0
        best_index = None

        for index, actual_title in enumerate(actual):
            if index in used_actual:
                continue

            score = difflib.SequenceMatcher(
                None,
                normalize(estimate_title),
                normalize(actual_title)
            ).ratio()

            if score > best_score:
                best_score = score
                best_index = index

        # A match requires at least 55% headline similarity.
        matched = best_index is not None and best_score >= 0.55

        if matched:
            matches += 1
            used_actual.add(best_index)

        comparisons.append({
            "estimated": estimate_title,
            "actual_match": actual[best_index] if matched else None,
            "similarity": round(best_score * 100),
            "matched": matched
        })

    percentage = round(matches / 3 * 100)

    return {
        "matched": matches,
        "total": 3,
        "percentage": percentage,
        "label": f"{percentage}% ACCURACY",
        "comparisons": comparisons
    }


# ============================================
# FORMAT STORIES
# ============================================

def estimated_cards(estimate):
    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY"
    ]

    cards = []

    for index, item in enumerate(estimate["stories"][:3]):
        cards.append({
            "category": labels[index],
            "headline": item["headline"],
            "description": item.get("description", ""),
            "image": item.get("image", ""),
            "source": item["source"]
        })

    return cards


def actual_cards(headlines):
    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY"
    ]

    descriptions = [
        "The leading story from tonight's broadcast.",
        "The second leading story from tonight's broadcast.",
        "The third leading story from tonight's broadcast."
    ]

    return [
        {
            "category": labels[i],
            "headline": headline,
            "description": descriptions[i],
            "image": "",
            "source": ABC_URL
        }
        for i, headline in enumerate(headlines[:3])
    ]


# ============================================
# PUBLISH ESTIMATE
# ============================================

def publish_estimate(estimate, now):
    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"], "%Y-%m-%d"
        ).strftime("%A, %B %d, %Y"),
        "edition_type": "estimate",
        "edition_label": "6:25 PM ESTIMATE",
        "estimated_at": estimate["estimated_at"],
        "updated_at": now.astimezone(
            timezone.utc
        ).isoformat(),
        "source_url": RSS_URL,
        "stories": estimated_cards(estimate),
        "estimate": estimate,
        "accuracy": None
    }

    save_json(OUTPUT, data)
    print("Published estimate with individual article links.")


# ============================================
# PUBLISH ACTUAL BROADCAST + ACCURACY
# ============================================

def publish_actual(estimate, headlines, now):
    accuracy = compare_headlines(
        estimate["stories"],
        headlines
    )

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"], "%Y-%m-%d"
        ).strftime("%A, %B %d, %Y"),
        "edition_type": "broadcast",
        "edition_label": "WORLD NEWS TONIGHT",
        "estimated_at": estimate["estimated_at"],
        "updated_at": now.astimezone(
            timezone.utc
        ).isoformat(),
        "source_url": ABC_URL,
        "stories": actual_cards(headlines),
        "estimate": estimate,
        "accuracy": accuracy
    }

    save_json(OUTPUT, data)

    print("Actual broadcast published.")
    print("Accuracy:", accuracy["percentage"], "%")


# ============================================
# MAIN UPDATE
# ============================================

def main():
    now = now_eastern()
    today = now.date()
    existing = read_json(OUTPUT)
    estimate = read_json(ESTIMATE_FILE)

    target_date = today

    if now.hour < 2:
        target_date = today - timedelta(days=1)

    target_string = target_date.isoformat()

    # ----------------------------------------
    # 10 PM TO 1:59 AM: CHECK ACTUAL BROADCAST
    # ----------------------------------------

    if now.hour >= 22 or now.hour < 2:
        if estimate.get("date") != target_string:
            print("No estimate saved for this broadcast date.")
            return

        try:
            headlines, episode_url = get_actual_episode(
                target_date
            )
        except Exception as error:
            print("Episode lookup failed:", error)
            headlines = None

        if headlines:
            publish_actual(estimate, headlines, now)
        else:
            print("Actual headlines not published yet.")
            publish_estimate(estimate, now)

        return

    # ----------------------------------------
    # 6:25 PM ONWARD: PUBLISH ESTIMATE
    # ----------------------------------------

    if now.hour > 18 or (
        now.hour == 18 and now.minute >= 25
    ):
        if estimate.get("date") != today.isoformat():
            stories = get_estimated_stories()

            estimate = {
                "date": today.isoformat(),
                "estimated_at": now.isoformat(),
                "stories": stories
            }

            save_json(ESTIMATE_FILE, estimate)
            print("Saved estimate for:", today.isoformat())

        publish_estimate(estimate, now)
        return

    # ----------------------------------------
    # BEFORE ESTIMATE TIME: PRESERVE EDITION
    # ----------------------------------------

    if existing.get("stories"):
        print("Keeping existing stories.")
        return

    # First-run backup if no edition exists.
    stories = get_estimated_stories()

    estimate = {
        "date": today.isoformat(),
        "estimated_at": now.isoformat(),
        "stories": stories
    }

    save_json(ESTIMATE_FILE, estimate)
    publish_estimate(estimate, now)


if __name__ == "__main__":
    main()
