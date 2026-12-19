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
# FIRST THREE — COMPLETE NEWS UPDATER
# ============================================

EASTERN = ZoneInfo("America/New_York")

RSS_URL = "https://abcnews.go.com/abcnews/topstories"
ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
    )
}

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY"
]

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
        str(value),
        "html.parser"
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
                for blocked in (
                    ".svg",
                    "logo",
                    "avatar",
                    "icon"
                )
            )
        )
    except Exception:
        return False


# ============================================
# ARTICLE IMAGE EXTRACTION
# ============================================

def extract_rss_image(item):
    """
    Find an image directly in the RSS item.
    Supports media:content, media:thumbnail,
    enclosure, and image fields.
    """

    for element in item.iter():
        tag = element.tag.lower()

        if not any(
            name in tag
            for name in (
                "thumbnail",
                "content",
                "enclosure",
                "image"
            )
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
    """
    Retrieve the article page and extract its
    main image from Open Graph or Twitter metadata.
    """

    if not article_url:
        return ""

    try:
        print("Retrieving article image:", article_url)

        response = session.get(
            article_url,
            timeout=25
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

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

            if image.startswith("//"):
                image = "https:" + image

            image = urljoin(article_url, image)

            if valid_image_url(image):
                print("Article image found:", image)
                return image

        # Last attempt: look for a large article image.
        for image_tag in soup.select("article img, main img"):
            image = (
                image_tag.get("src")
                or image_tag.get("data-src")
                or image_tag.get("data-original")
                or ""
            ).strip()

            if image.startswith("//"):
                image = "https:" + image

            image = urljoin(article_url, image)

            if valid_image_url(image):
                print("Article image found in page:", image)
                return image

        print("No article image metadata found.")

    except requests.RequestException as error:
        print("Article image request failed:", error)

    except Exception as error:
        print("Image extraction error:", error)

    return ""


def get_story_image(article_url, rss_image=""):
    """
    Prefer the article's own main image.
    Use the RSS image if article extraction fails.
    """

    image = extract_article_image(article_url)

    if valid_image_url(image):
        return image

    if valid_image_url(rss_image):
        print("Using RSS image backup.")
        return rss_image

    print("No image available for this article.")
    return ""


# ============================================
# PROMOTIONAL STORY FILTER
# ============================================

def is_promotion(headline, description, link):
    title = clean_text(headline).lower()
    summary = clean_text(description).lower()
    url = (link or "").lower()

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
# GET ABC NEWS STORIES
# ============================================

def get_estimated_stories():
    print("Downloading ABC News RSS feed...")

    response = session.get(
        RSS_URL,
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

        # Get RSS image first, then article image.
        rss_image = extract_rss_image(item)

        image = get_story_image(
            link,
            rss_image
        )

        stories.append({
            "category": LABELS[len(stories)],
            "headline": headline,
            "description": description or
                "Read the latest reporting from ABC News.",
            "source": link,
            "image": image
        })

        print("Accepted article:", headline)

        if image:
            print("Image attached to:", headline)

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            "ABC RSS did not provide three eligible articles. "
            "No promotional stories will be published."
        )

    return stories


# ============================================
# CHECK AND REPAIR SAVED ESTIMATE
# ============================================

def estimate_is_valid(estimate, target_date):
    if estimate.get("date") != target_date.isoformat():
        return False

    stories = estimate.get("stories", [])

    if len(stories) != 3:
        return False

    for story in stories:
        if not valid_article(
            story.get("headline", ""),
            story.get("description", ""),
            story.get("source", "")
        ):
            print("Invalid saved headline:", story.get("headline"))
            return False

    return True


def repair_saved_images(estimate):
    """
    Repair old saved estimates that contain empty images.
    This prevents an old image-less estimate from being
    reused forever.
    """

    changed = False

    for story in estimate.get("stories", []):
        current_image = story.get("image", "")

        if valid_image_url(current_image):
            continue

        print(
            "Repairing missing image for:",
            story.get("headline", "")
        )

        image = get_story_image(
            story.get("source", "")
        )

        story["image"] = image
        changed = True

    if changed:
        save_json(ESTIMATE_FILE, estimate)

    return estimate


def get_or_create_estimate(target_date):
    estimate = read_json(ESTIMATE_FILE)

    if estimate_is_valid(estimate, target_date):
        print("Saved estimate passed validation.")

        return repair_saved_images(estimate)

    print("Saved estimate is missing or invalid.")
    print("Rebuilding stories from ABC RSS...")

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
    response = session.get(
        ABC_URL,
        timeout=35
    )

    response.raise_for_status()

    soup = BeautifulSoup(
        response.text,
        "html.parser"
    )

    page_text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(pattern, page_text):
        try:
            episode_date = datetime.strptime(
                match.group(1),
                "%b %d, %Y"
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
# MATCH ACTUAL HEADLINES TO ESTIMATED IMAGES
# ============================================

def find_matching_estimate(headline, estimates):
    best_story = None
    best_score = 0

    for story in estimates:
        score = difflib.SequenceMatcher(
            None,
            normalize(headline),
            normalize(story.get("headline", ""))
        ).ratio()

        if score > best_score:
            best_score = score
            best_story = story

    if best_score >= 0.35:
        return best_story

    return None


# ============================================
# PUBLISH ESTIMATE
# ============================================

def publish_estimate(estimate):
    now = now_eastern()

    stories = estimate["stories"]

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"],
            "%Y-%m-%d"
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

    for story in stories:
        print(
            "Published image:",
            story.get("image") or "No image available"
        )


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
        matching_story = find_matching_estimate(
            headline,
            estimate["stories"]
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
            "image": image
        })

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"],
            "%Y-%m-%d"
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

    for story in stories:
        print(
            "Broadcast image:",
            story.get("image") or "No matching image available"
        )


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

    # Evening: publish and validate the estimate.
    if 18 <= now.hour < 22:
        estimate = get_or_create_estimate(target_date)
        publish_estimate(estimate)
        return

    # 10 PM through 1:59 AM: check for actual broadcast.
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

    # Before the evening edition, preserve existing website.
    existing = read_json(OUTPUT)

    if not existing.get("stories"):
        estimate = get_or_create_estimate(target_date)
        publish_estimate(estimate)
        return

    print("Existing edition preserved.")


if __name__ == "__main__":
    main()
