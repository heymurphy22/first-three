import json
import re
import difflib
import xml.etree.ElementTree as ET

from datetime import datetime, timezone, timedelta, time
from pathlib import Path
from urllib.parse import urlparse, urljoin
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup


# ============================================
# FIRST THREE — NEWS UPDATER
# ============================================

EASTERN = ZoneInfo("America/New_York")
RSS_URL = "https://abcnews.go.com/abcnews/topstories"
ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY",
]

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
    )
}

session = requests.Session()
session.headers.update(HEADERS)


# ============================================
# GENERAL HELPERS
# ============================================

def now_eastern():
    return datetime.now(EASTERN)


def clean_text(value):
    if not value:
        return ""
    return BeautifulSoup(
        str(value), "html.parser"
    ).get_text(" ", strip=True).strip()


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


def valid_image_url(url):
    if not url:
        return False

    url = url.strip()
    if url.startswith("//"):
        url = "https:" + url

    try:
        parsed = urlparse(url)
        return (
            parsed.scheme in ("http", "https")
            and bool(parsed.netloc)
            and not any(
                blocked in parsed.path.lower()
                for blocked in (".svg", "logo", "avatar", "icon")
            )
        )
    except Exception:
        return False


def is_actual_edition(data, target_date):
    return (
        data.get("date") == target_date.isoformat()
        and data.get("edition_type") == "broadcast"
        and len(data.get("stories", [])) == 3
    )


# ============================================
# ARTICLE IMAGES
# ============================================

def extract_rss_image(item):
    for element in item.iter():
        tag = element.tag.lower()

        if not any(
            word in tag
            for word in ("thumbnail", "content", "enclosure", "image")
        ):
            continue

        image = (
            element.attrib.get("url")
            or element.attrib.get("href")
            or element.attrib.get("src")
        )

        if valid_image_url(image):
            return image.strip()

    return ""


def extract_article_image(article_url):
    if not article_url:
        return ""

    try:
        response = session.get(article_url, timeout=20)
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        selectors = [
            ("meta", {"property": "og:image"}),
            ("meta", {"property": "og:image:secure_url"}),
            ("meta", {"name": "twitter:image"}),
            ("meta", {"name": "twitter:image:src"}),
        ]

        for tag, attributes in selectors:
            element = soup.find(tag, attributes)
            if not element:
                continue

            image = element.get("content", "").strip()
            image = urljoin(article_url, image)

            if valid_image_url(image):
                return image

        for image_tag in soup.select("article img, main img"):
            image = (
                image_tag.get("src")
                or image_tag.get("data-src")
                or image_tag.get("data-original")
                or ""
            ).strip()

            image = urljoin(article_url, image)

            if valid_image_url(image):
                return image

    except Exception as error:
        print("Article image lookup failed:", error)

    return ""


def get_story_image(article_url, rss_image=""):
    image = extract_article_image(article_url)

    if valid_image_url(image):
        return image

    if valid_image_url(rss_image):
        return rss_image

    return ""


# ============================================
# FILTER ABC PROMOTIONAL ITEMS
# ============================================

def is_promotion(headline, description, link):
    title = clean_text(headline).lower()
    summary = clean_text(description).lower()
    url = (link or "").lower()

    blocked = (
        "live: abc news live",
        "abc news live",
        "abc news live stream",
        "watch abc news live",
        "abc news 24/7",
        "24/7 coverage of breaking news and live events",
    )

    if any(item in title for item in blocked):
        return True

    if "24/7 coverage of breaking news" in summary:
        return True

    if "abcnews.com/video/41463246" in url:
        return True

    if "/video/" in url or "/videos/" in url:
        return True

    if re.search(r"^\s*(live|watch|video)\s*:", title):
        return True

    return title in ("abc news", "breaking news", "watch live")


def valid_article(headline, description, link):
    title = clean_text(headline)

    if len(title) < 15 or not link:
        return False

    if not link.startswith(("https://", "http://")):
        return False

    domain = urlparse(link).netloc.lower()

    if not (
        domain.endswith("abcnews.go.com")
        or domain.endswith("abcnews.com")
    ):
        return False

    if "topstories" in link.lower():
        return False

    return not is_promotion(title, description, link)


# ============================================
# GET THREE ABC NEWS STORIES
# ============================================

def get_estimated_stories():
    print("Retrieving ABC News RSS feed...")

    response = session.get(RSS_URL, timeout=30)
    response.raise_for_status()

    root = ET.fromstring(response.content)

    stories = []
    seen = set()

    for item in root.findall(".//item"):
        headline = clean_text(item.findtext("title"))
        description = clean_text(item.findtext("description"))
        link = clean_text(item.findtext("link"))

        if not valid_article(headline, description, link):
            print("Skipped invalid/promotional item:", headline)
            continue

        normalized = re.sub(r"[^a-z0-9]", "", headline.lower())

        if normalized in seen:
            continue

        seen.add(normalized)

        rss_image = extract_rss_image(item)
        image = get_story_image(link, rss_image)

        stories.append({
            "category": LABELS[len(stories)],
            "headline": headline,
            "description": description or (
                "Read the latest reporting from ABC News."
            ),
            "source": link,
            "image": image,
        })

        print("Accepted:", headline)

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            "ABC RSS did not provide three eligible stories. "
            "The existing edition will be preserved."
        )

    return stories


# ============================================
# ESTIMATE VALIDATION AND STORAGE
# ============================================

def estimate_is_valid(estimate, target_date):
    if estimate.get("date") != target_date.isoformat():
        return False

    stories = estimate.get("stories", [])

    if len(stories) != 3:
        return False

    timestamp = estimate.get("estimated_at")

    if not timestamp:
        return False

    try:
        estimated_at = datetime.fromisoformat(timestamp)
        if estimated_at.tzinfo is None:
            return False

        estimated_at = estimated_at.astimezone(EASTERN)

        if estimated_at.date() != target_date:
            return False

        if estimated_at.time() < time(18, 25):
            return False

    except (ValueError, TypeError):
        return False

    for story in stories:
        if not valid_article(
            story.get("headline", ""),
            story.get("description", ""),
            story.get("source", ""),
        ):
            return False

    return True


def repair_saved_images(estimate):
    changed = False

    for story in estimate.get("stories", []):
        if valid_image_url(story.get("image", "")):
            continue

        print("Repairing image:", story.get("headline", ""))

        story["image"] = get_story_image(
            story.get("source", "")
        )
        changed = True

    if changed:
        save_json(ESTIMATE_FILE, estimate)

    return estimate


def get_or_create_estimate(target_date):
    estimate = read_json(ESTIMATE_FILE)

    if estimate_is_valid(estimate, target_date):
        print("Using the saved estimate.")
        return repair_saved_images(estimate)

    print("Creating the estimate for this date.")

    stories = get_estimated_stories()

    estimate = {
        "date": target_date.isoformat(),
        "estimated_at": now_eastern().isoformat(),
        "stories": stories,
    }

    save_json(ESTIMATE_FILE, estimate)
    return estimate


# ============================================
# FIND ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def get_actual_episode(target_date):
    print("Checking ABC World News Tonight episode guide...")

    response = session.get(ABC_URL, timeout=30)
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")

    episode_pattern = re.compile(
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    page_text = soup.get_text(" ", strip=True)

    for match in episode_pattern.finditer(page_text):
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
            if len(clean_text(part)) > 12
        ]

        if len(headlines) < 3:
            continue

        episode_url = ABC_URL

        for link in soup.select('a[href*="/episode/"]'):
            href = link.get("href", "")
            if href:
                episode_url = urljoin(ABC_URL, href)
                break

        print("Found actual episode for:", target_date.isoformat())
        return headlines[:3], episode_url

    print("No matching actual episode is available yet.")
    return None, None


# ============================================
# ACCURACY COMPARISON
# ============================================

def normalize(value):
    value = (value or "").lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def compare_headlines(estimates, actuals):
    comparisons = []
    used_actual = set()
    matched = 0

    for estimate in estimates[:3]:
        estimated_title = estimate.get("headline", "")

        best_score = 0
        best_index = None

        for index, actual in enumerate(actuals[:3]):
            if index in used_actual:
                continue

            score = difflib.SequenceMatcher(
                None,
                normalize(estimated_title),
                normalize(actual),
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
            "matched": is_match,
        })

    percentage = round((matched / 3) * 100)

    return {
        "percentage": percentage,
        "matched": matched,
        "total": 3,
        "label": f"{percentage}% ACCURACY",
        "testing": False,
        "comparisons": comparisons,
    }


def find_matching_estimate(headline, estimates):
    best_story = None
    best_score = 0

    for story in estimates:
        score = difflib.SequenceMatcher(
            None,
            normalize(headline),
            normalize(story.get("headline", "")),
        ).ratio()

        if score > best_score:
            best_score = score
            best_story = story

    return best_story if best_score >= 0.35 else None


# ============================================
# PUBLISH THE ESTIMATE
# ============================================

def publish_estimate(estimate):
    target_date = datetime.strptime(
        estimate["date"], "%Y-%m-%d"
    ).date()

    existing = read_json(OUTPUT)

    # Never replace an actual broadcast with an estimate.
    if is_actual_edition(existing, target_date):
        print("Actual broadcast already published. Keeping it.")
        return

    now = now_eastern()

    data = {
        "date": estimate["date"],
        "display_date": target_date.strftime("%A, %B %d, %Y"),
        "edition_type": "estimate",
        "edition_label": "ABC NEWS TOP STORIES",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "stories": estimate["stories"],
        "accuracy": {
            "percentage": 0,
            "matched": 0,
            "total": 3,
            "label": "AWAITING BROADCAST",
            "testing": False,
            "comparisons": [],
        },
    }

    save_json(OUTPUT, data)
    print("Published the three-story estimate.")


# ============================================
# PUBLISH THE ACTUAL BROADCAST
# ============================================

def publish_actual(estimate, actuals, episode_url):
    target_date = datetime.strptime(
        estimate["date"], "%Y-%m-%d"
    ).date()

    existing = read_json(OUTPUT)

    # Do not overwrite an actual edition already published today.
    if is_actual_edition(existing, target_date):
        print("Actual broadcast already exists. No overwrite.")
        return

    now = now_eastern()

    accuracy = compare_headlines(
        estimate["stories"],
        actuals,
    )

    stories = []

    for index, headline in enumerate(actuals[:3]):
        matching_story = find_matching_estimate(
            headline,
            estimate["stories"],
        )

        image = ""
        source = episode_url

        if matching_story:
            image = matching_story.get("image", "")
            source = matching_story.get("source", episode_url)

        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": (
                "A leading story featured on World News Tonight."
            ),
            "source": source,
            "image": image,
        })

    data = {
        "date": estimate["date"],
        "display_date": target_date.strftime("%A, %B %d, %Y"),
        "edition_type": "broadcast",
        "edition_label": "WORLD NEWS TONIGHT",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "source_url": episode_url,
        "stories": stories,
        "estimate": estimate,
        "accuracy": accuracy,
    }

    save_json(OUTPUT, data)

    print("Published actual World News Tonight headlines.")
    print("Calculated accuracy:", accuracy["percentage"], "%")


# ============================================
# MAIN SCHEDULE
# ============================================

def main():
    now = now_eastern()
    target_date = now.date()

    # Runs after midnight still belong to the previous evening's edition.
    if now.hour < 2:
        target_date -= timedelta(days=1)

    print("Eastern time:", now.isoformat())
    print("Edition date:", target_date.isoformat())

    # Do not create or publish an estimate before 6:25 PM Eastern.
    if now.date() == target_date and now.time() < time(18, 25):
        print("Before 6:25 PM Eastern. No edition update.")
        return

    # The workflow is intended to stop checking at 2:00 AM.
    if now.hour >= 2 and now.hour < 18:
        print("Outside the evening update window.")
        return

    existing = read_json(OUTPUT)

    # Once actual headlines are published, preserve them.
    if is_actual_edition(existing, target_date):
        print("Today's actual broadcast is already published.")
        return

    try:
        estimate = get_or_create_estimate(target_date)
    except Exception as error:
        print("Could not prepare estimate:", error)
        return

    try:
        actuals, episode_url = get_actual_episode(target_date)
    except Exception as error:
        print("ABC episode lookup failed:", error)
        actuals, episode_url = None, None

    if actuals and len(actuals) == 3:
        publish_actual(estimate, actuals, episode_url)
    else:
        publish_estimate(estimate)
        print("Estimate remains visible. Will check ABC again next run.")


if __name__ == "__main__":
    main()
