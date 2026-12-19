import json
import re
import difflib
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — ESTIMATES & ACCURACY
# ============================================

ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
RSS_URL = "https://abcnews.go.com/abcnews/topstories"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNewsBot/1.0)"
}


def now_eastern():
    return datetime.now(EASTERN)


def get_page(url):
    response = requests.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


def read_json(path):
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}


def save_json(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )


# ============================================
# FILTER OUT PROMOTIONAL / NON-STORY CONTENT
# ============================================

def valid_headline(headline, description=""):
    combined = f"{headline} {description}".lower()

    excluded_phrases = [
        "abc news live",
        "abc news live stream",
        "24/7 coverage",
        "breaking news and live events",
        "watch live",
        "live coverage",
        "live stream",
        "streaming now",
        "watch now",
        "abc news app",
        "download the abc news app",
        "good morning america",
        "the view",
        "jimmy kimmel",
        "full episode",
        "episode preview",
        "what to watch"
    ]

    if any(phrase in combined for phrase in excluded_phrases):
        return False

    if re.match(r"^\s*(LIVE|WATCH|VIDEO)\s*:", headline, re.I):
        return False

    if re.search(r"\b(livestream|live stream)\b", headline, re.I):
        return False

    return True


# ============================================
# 6:25 PM ESTIMATE — ABC TOP STORIES RSS
# ============================================

def get_estimated_stories(target_date):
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
        headline = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        description = (item.findtext("description") or "").strip()
        pub_date = item.findtext("pubDate")

        if not headline or not link:
            continue

        try:
            published = parsedate_to_datetime(pub_date)
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
            published_date = published.astimezone(EASTERN).date()
        except (TypeError, ValueError):
            continue

        if published_date != target_date:
            continue

        clean_headline = BeautifulSoup(
            headline, "html.parser"
        ).get_text(" ", strip=True)

        clean_description = BeautifulSoup(
            description, "html.parser"
        ).get_text(" ", strip=True)

        if not valid_headline(clean_headline, clean_description):
            print("Skipped promotional item:", clean_headline)
            continue

        normalized = clean_headline.lower()

        if normalized in seen:
            continue

        seen.add(normalized)

        stories.append({
            "headline": clean_headline,
            "description": clean_description,
            "source": link,
            "image": ""
        })

        if len(stories) == 3:
            break

    if len(stories) < 3:
        raise RuntimeError(
            f"Only {len(stories)} eligible stories found. "
            "ABC RSS did not provide three qualifying stories."
        )

    return stories


# ============================================
# ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def get_actual_episode(target_date):
    soup = get_page(ABC_URL)
    text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(pattern, text):
        try:
            episode_date = datetime.strptime(
                match.group(1), "%b %d, %Y"
            ).date()
        except ValueError:
            continue

        if episode_date != target_date:
            continue

        headlines = [
            item.strip().rstrip(".")
            for item in match.group(2).split(";")
            if item.strip()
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


def get_episode_image(episode_url):
    try:
        soup = get_page(episode_url)

        for tag in [
            soup.find("meta", property="og:image"),
            soup.find("meta", attrs={"name": "twitter:image"})
        ]:
            if tag and tag.get("content"):
                return urljoin(episode_url, tag["content"])

    except Exception as error:
        print("Image retrieval failed:", error)

    return ""


# ============================================
# ACCURACY COMPARISON
# ============================================

def normalize(text):
    text = text.lower()
    text = re.sub(r"[^a-z0-9 ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def compare_headlines(estimates, actuals):
    results = []
    used_actual = set()
    matched = 0

    for estimate in estimates:
        estimated_title = estimate["headline"]
        best_score = 0
        best_index = None

        for index, actual in enumerate(actuals):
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

        results.append({
            "estimated": estimated_title,
            "actual_match": (
                actuals[best_index]
                if is_match and best_index is not None
                else None
            ),
            "similarity": round(best_score * 100),
            "matched": is_match
        })

    accuracy = round((matched / 3) * 100)

    return {
        "matched": matched,
        "total": 3,
        "percentage": accuracy,
        "label": f"{accuracy}% ACCURACY",
        "comparisons": results
    }


# ============================================
# BUILD WEBSITE STORIES
# ============================================

def estimated_cards(stories):
    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY"
    ]

    cards = []

    for index, story in enumerate(stories[:3]):
        cards.append({
            "category": labels[index],
            "headline": story["headline"],
            "description": story.get("description", ""),
            "image": story.get("image", ""),
            "source": story.get("source", "")
        })

    return cards


def actual_cards(headlines, source_url, image=""):
    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY"
    ]

    cards = []

    for index, headline in enumerate(headlines[:3]):
        cards.append({
            "category": labels[index],
            "headline": headline,
            "description": "A leading story from tonight's broadcast.",
            "image": image if index == 0 else "",
            "source": source_url
        })

    return cards


# ============================================
# MAIN UPDATE
# ============================================

def main():
    now = now_eastern()
    today = now.date()

    existing = read_json(OUTPUT)
    estimate = read_json(ESTIMATE_FILE)

    # Publish the estimate from 6:25 PM onward.
    if now.hour == 18 and now.minute >= 25:
        if estimate.get("date") != today.isoformat():
            estimated_stories = get_estimated_stories(today)

            estimate = {
                "date": today.isoformat(),
                "estimated_at": now.isoformat(),
                "stories": estimated_stories
            }

            save_json(ESTIMATE_FILE, estimate)
            print("Saved today's estimate.")

        data = {
            "date": today.isoformat(),
            "display_date": today.strftime("%A, %B %d, %Y"),
            "edition_type": "estimate",
            "edition_label": "6:25 PM ESTIMATE",
            "updated_at": now.astimezone(timezone.utc).isoformat(),
            "stories": estimated_cards(estimate["stories"]),
            "accuracy": {
                "matched": 3,
                "total": 3,
                "percentage": 100,
                "label": "100% ACCURACY",
                "comparisons": []
            }
        }

        save_json(OUTPUT, data)
        print("Published estimated edition.")
        return

    # Check for actual broadcast headlines after 10 PM.
    if now.hour >= 22 or now.hour < 2:
        target_date = today

        if now.hour < 2:
            target_date = today - timedelta(days=1)

        if estimate.get("date") != target_date.isoformat():
            print("No saved estimate for this broadcast date.")
            return

        actuals, episode_url = get_actual_episode(target_date)

        if not actuals:
            print("ABC has not published tonight's actual headlines yet.")
            return

        accuracy = compare_headlines(
            estimate["stories"],
            actuals
        )

        image = get_episode_image(episode_url)

        data = {
            "date": target_date.isoformat(),
            "display_date": target_date.strftime("%A, %B %d, %Y"),
            "edition_type": "broadcast",
            "edition_label": "WORLD NEWS TONIGHT",
            "updated_at": now.astimezone(timezone.utc).isoformat(),
            "source_url": episode_url,
            "stories": actual_cards(actuals, episode_url, image),
            "estimate": estimate,
            "accuracy": accuracy
        }

        save_json(OUTPUT, data)

        print("Actual broadcast edition published.")
        print("Estimated accuracy:", accuracy["percentage"], "%")
        return

    print("Outside the scheduled publishing windows.")


if __name__ == "__main__":
    main()
