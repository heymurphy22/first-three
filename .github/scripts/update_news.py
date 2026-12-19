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
# FIRST THREE — ESTIMATES & ACCURACY SYSTEM
# ============================================

ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
RSS_URL = "https://abcnews.go.com/abcnews/topstories"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNews/2.0)"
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


def get_page(url):
    response = requests.get(
        url,
        headers=HEADERS,
        timeout=30
    )
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


# ============================================
# GET THREE ESTIMATED STORIES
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
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        description = (item.findtext("description") or "").strip()

        if not title or not link:
            continue

        title = BeautifulSoup(
            title, "html.parser"
        ).get_text(" ", strip=True)

        description = BeautifulSoup(
            description, "html.parser"
        ).get_text(" ", strip=True)

        normalized = re.sub(
            r"\s+", " ", title.lower()
        ).strip()

        if normalized in seen:
            continue

        if re.search(
            r"\b(video|watch|live stream)\b",
            title,
            re.I
        ):
            continue

        seen.add(normalized)

        image = ""

        for element in item:
            tag = element.tag.split("}")[-1].lower()

            if tag in ("thumbnail", "content", "enclosure"):
                candidate = (
                    element.attrib.get("url")
                    or element.attrib.get("href")
                    or ""
                )

                if candidate.startswith("http"):
                    image = candidate
                    break

        if not image and description:
            description_soup = BeautifulSoup(
                description, "html.parser"
            )
            image_tag = description_soup.find("img")

            if image_tag:
                image = image_tag.get("src", "")

        stories.append({
            "headline": title,
            "description": description,
            "source": link,
            "image": image
        })

        if len(stories) == 3:
            break

    if len(stories) < 3:
        raise RuntimeError(
            "ABC RSS returned fewer than three eligible stories."
        )

    return stories


# ============================================
# GET ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def get_actual_episode(target_date):
    soup = get_page(ABC_URL)
    page_text = soup.get_text(" ", strip=True)

    date_pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]+\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(
        date_pattern,
        page_text,
        re.I
    ):
        date_text = match.group(1)

        episode_date = None

        for date_format in ("%b %d, %Y", "%B %d, %Y"):
            try:
                episode_date = datetime.strptime(
                    date_text, date_format
                ).date()
                break
            except ValueError:
                pass

        if episode_date != target_date:
            continue

        headlines = [
            headline.strip().rstrip(".")
            for headline in match.group(2).split(";")
            if headline.strip()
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

        for tag in (
            soup.find("meta", property="og:image"),
            soup.find("meta", attrs={"name": "twitter:image"})
        ):
            if tag and tag.get("content"):
                return urljoin(
                    episode_url,
                    tag["content"]
                )

    except Exception as error:
        print("Could not retrieve episode image:", error)

    return ""


# ============================================
# COMPARE ESTIMATES WITH ACTUAL HEADLINES
# ============================================

def normalize(text):
    text = text.lower()
    text = re.sub(r"[^a-z0-9 ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def compare_headlines(estimates, actuals):
    comparisons = []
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

        is_match = (
            best_score >= 0.55
            and best_index is not None
        )

        if is_match:
            used_actual.add(best_index)
            matched += 1

        comparisons.append({
            "estimated": estimated_title,
            "actual_match": (
                actuals[best_index] if is_match else None
            ),
            "similarity": round(best_score * 100),
            "matched": is_match
        })

    percentage = round((matched / 3) * 100)

    return {
        "matched": matched,
        "total": 3,
        "percentage": percentage,
        "label": f"{percentage}% ACCURACY",
        "comparisons": comparisons
    }


# ============================================
# BUILD STORY CARDS
# ============================================

def build_stories(headlines, source_url, descriptions=None, images=None):
    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY"
    ]

    descriptions = descriptions or ["", "", ""]
    images = images or ["", "", ""]

    stories = []

    for index, headline in enumerate(headlines[:3]):
        stories.append({
            "category": labels[index],
            "headline": headline,
            "description": descriptions[index],
            "image": images[index],
            "source": source_url
        })

    return stories


def stories_from_estimate(estimate):
    original = estimate["stories"]

    headlines = [story["headline"] for story in original]
    descriptions = [
        story.get("description", "") for story in original
    ]
    images = [
        story.get("image", "") for story in original
    ]

    return build_stories(
        headlines,
        RSS_URL,
        descriptions,
        images
    )


# ============================================
# PUBLISH ESTIMATED EDITION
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
        "stories": stories_from_estimate(estimate),
        "estimate": estimate,
        "accuracy": None
    }

    save_json(OUTPUT, data)
    print("Published estimated stories.")


# ============================================
# PUBLISH ACTUAL BROADCAST + ACCURACY
# ============================================

def publish_actual(estimate, actuals, episode_url, now):
    accuracy = compare_headlines(
        estimate["stories"],
        actuals
    )

    image = get_episode_image(episode_url)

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
        "source_url": episode_url,
        "stories": build_stories(
            actuals,
            episode_url,
            [
                "The leading story from tonight's broadcast.",
                "The second leading story from tonight's broadcast.",
                "The third leading story from tonight's broadcast."
            ],
            [image, "", ""]
        ),
        "estimate": estimate,
        "accuracy": accuracy
    }

    save_json(OUTPUT, data)

    print("Published actual World News Tonight edition.")
    print("Accuracy:", accuracy["percentage"], "%")


# ============================================
# MAIN
# ============================================

def main():
    now = now_eastern()
    today = now.date()
    today_string = today.isoformat()

    existing = read_json(OUTPUT)
    estimate = read_json(ESTIMATE_FILE)

    # After midnight, check the previous evening's broadcast.
    target_date = today

    if now.hour < 2:
        target_date = today - timedelta(days=1)

    target_string = target_date.isoformat()

    # ----------------------------------------
    # 10 PM THROUGH 1:55 AM:
    # CHECK FOR THE ACTUAL BROADCAST
    # ----------------------------------------

    if now.hour >= 22 or now.hour < 2:
        if estimate.get("date") != target_string:
            print("No saved estimate for this broadcast date.")

            if existing.get("date") == target_string and existing.get("stories"):
                print("Keeping the existing edition visible.")
                return

            return

        try:
            actuals, episode_url = get_actual_episode(
                target_date
            )
        except Exception as error:
            print("ABC episode check failed:", error)
            actuals, episode_url = None, None

        if actuals:
            publish_actual(
                estimate,
                actuals,
                episode_url,
                now
            )
            return

        print("Actual episode is not available yet.")
        publish_estimate(estimate, now)
        return

    # ----------------------------------------
    # 6:25 PM THROUGH 9:59 PM:
    # PUBLISH OR KEEP THE ESTIMATE
    # ----------------------------------------

    if now.hour > 18 or (
        now.hour == 18 and now.minute >= 25
    ):
        if estimate.get("date") != today_string:
            try:
                new_stories = get_estimated_stories()

                estimate = {
                    "date": today_string,
                    "estimated_at": now.isoformat(),
                    "stories": new_stories
                }

                save_json(ESTIMATE_FILE, estimate)
                print("Saved today's estimate.")

            except Exception as error:
                print("Could not create estimate:", error)

                if existing.get("stories"):
                    print("Keeping the previous edition visible.")
                    return

                raise

        publish_estimate(estimate, now)
        return

    # ----------------------------------------
    # OTHER TIMES:
    # NEVER ERASE A WORKING EDITION
    # ----------------------------------------

    if existing.get("stories"):
        print("Keeping the existing edition.")
        return

    # Bootstrap the website if no stories exist.
    try:
        stories = get_estimated_stories()

        data = {
            "date": today_string,
            "display_date": today.strftime("%A, %B %d, %Y"),
            "edition_type": "daily",
            "edition_label": "DAILY NEWS UPDATE",
            "updated_at": now.astimezone(
                timezone.utc
            ).isoformat(),
            "source_url": RSS_URL,
            "stories": build_stories(
                [story["headline"] for story in stories],
                RSS_URL,
                [story["description"] for story in stories],
                [story["image"] for story in stories]
            ),
            "accuracy": None
        }

        save_json(OUTPUT, data)
        print("Published backup daily edition.")

    except Exception as error:
        print("Unable to create backup edition:", error)
        raise


if __name__ == "__main__":
    main()
