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


# ============================================================
# FIRST THREE — AUTOMATED EVENING NEWS EDITION
# ============================================================

EASTERN = ZoneInfo("America/New_York")

RSS_URL = "https://abcnews.go.com/abcnews/topstories"
ABC_URL = (
    "https://abc.com/show/"
    "696ef72f-7489-4bee-8dbd-7d1a3076a875/"
    "episode-guide"
)

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")

PREDICTION_TIME = time(18, 25)
POLL_END_HOUR = 2

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY"
]

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/131.0 Safari/537.36"
    ),
    "Accept": (
        "text/html,application/xhtml+xml,"
        "application/xml;q=0.9,*/*;q=0.8"
    )
}

session = requests.Session()
session.headers.update(HEADERS)


# ============================================================
# GENERAL HELPERS
# ============================================================

def now_eastern():
    return datetime.now(EASTERN)


def clean_text(value):
    if not value:
        return ""

    return BeautifulSoup(
        str(value),
        "html.parser"
    ).get_text(" ", strip=True).strip()


def normalize(value):
    value = clean_text(value).lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def read_json(path):
    try:
        return json.loads(
            path.read_text(encoding="utf-8")
        )
    except (OSError, json.JSONDecodeError):
        return {}


def save_json(path, data):
    path.write_text(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False
        ),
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


def display_date(date_string):
    return datetime.strptime(
        date_string,
        "%Y-%m-%d"
    ).strftime("%A, %B %d, %Y")


def is_broadcast_for_date(data, target_date):
    return (
        data.get("date") == target_date.isoformat()
        and data.get("edition_type") == "broadcast"
        and len(data.get("stories", [])) >= 3
    )


# ============================================================
# ARTICLE IMAGE EXTRACTION
# ============================================================

def extract_rss_image(item):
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
    if not article_url:
        return ""

    try:
        print("Checking article image:", article_url)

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
            ("meta", {"name": "twitter:image:src"})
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
                return image

        for image_tag in soup.select(
            "article img, main img"
        ):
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
                return image

    except requests.RequestException as error:
        print("Article image request failed:", error)

    except Exception as error:
        print("Image extraction error:", error)

    return ""


def get_story_image(article_url, rss_image=""):
    image = extract_article_image(article_url)

    if valid_image_url(image):
        return image

    if valid_image_url(rss_image):
        return rss_image

    return ""


# ============================================================
# FILTER OUT PROMOTIONAL AND NON-ARTICLE CONTENT
# ============================================================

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

    if any(
        blocked in title
        for blocked in blocked_titles
    ):
        return True

    if "24/7 coverage of breaking news" in summary:
        return True

    if "abcnews.com/video/41463246" in url:
        return True

    if "/video/" in url or "/videos/" in url:
        return True

    if re.search(
        r"^\s*(live|watch|video)\s*:",
        title
    ):
        return True

    if "live stream" in title or "livestream" in title:
        return True

    if title in (
        "abc news",
        "breaking news",
        "watch live"
    ):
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


# ============================================================
# GET THE THREE PREDICTED STORIES
# ============================================================

def get_estimated_stories():
    print("Downloading ABC News top stories RSS...")

    response = session.get(
        RSS_URL,
        timeout=35
    )

    response.raise_for_status()

    root = ET.fromstring(response.content)

    stories = []
    seen = set()

    for item in root.findall(".//item"):
        headline = clean_text(
            item.findtext("title")
        )

        description = clean_text(
            item.findtext("description")
        )

        link = clean_text(
            item.findtext("link")
        )

        if not valid_article(
            headline,
            description,
            link
        ):
            print("Skipped invalid item:", headline)
            continue

        normalized = normalize(headline)

        if normalized in seen:
            continue

        seen.add(normalized)

        rss_image = extract_rss_image(item)

        image = get_story_image(
            link,
            rss_image
        )

        stories.append({
            "category": LABELS[len(stories)],
            "headline": headline,
            "description": (
                description
                or "Read the latest reporting from ABC News."
            ),
            "source": link,
            "image": image
        })

        print("Accepted prediction:", headline)

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            "ABC RSS did not provide three eligible articles. "
            "The existing edition will be preserved."
        )

    return stories


# ============================================================
# CREATE AND PROTECT THE 6:25 PM PREDICTION
# ============================================================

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
            return False

    estimated_at = estimate.get("estimated_at")

    if not estimated_at:
        return False

    try:
        timestamp = datetime.fromisoformat(
            estimated_at
        )

        if timestamp.tzinfo is None:
            return False

        if timestamp.astimezone(EASTERN).date() != target_date:
            return False

    except (ValueError, TypeError):
        return False

    return True


def repair_saved_images(estimate):
    changed = False

    for story in estimate.get("stories", []):
        if valid_image_url(story.get("image", "")):
            continue

        print(
            "Repairing image:",
            story.get("headline", "")
        )

        image = extract_article_image(
            story.get("source", "")
        )

        if image:
            story["image"] = image
            changed = True

    if changed:
        save_json(ESTIMATE_FILE, estimate)

    return estimate


def get_or_create_estimate(target_date):
    estimate = read_json(ESTIMATE_FILE)

    if estimate_is_valid(estimate, target_date):
        print("Using the saved 6:25 PM prediction.")
        return repair_saved_images(estimate)

    print("Creating the prediction from ABC RSS.")

    stories = get_estimated_stories()

    estimate = {
        "date": target_date.isoformat(),
        "estimated_at": now_eastern().isoformat(),
        "prediction_time": "6:25 PM America/New_York",
        "stories": stories
    }

    save_json(ESTIMATE_FILE, estimate)

    return estimate


# ============================================================
# READ ABC WORLD NEWS TONIGHT EPISODE GUIDE
# ============================================================

def parse_episode_entry(text):
    """
    ABC episode entries currently appear in this general format:

    20:15 Friday, Dec 18, 2026
    Headline one; Headline two; Headline three TV-PG

    The time is optional. The date is used to identify
    the correct episode.
    """

    text = clean_text(text)

    pattern = re.compile(
        r"(?:\b\d{1,2}:\d{2}\s+)?"
        r"(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})"
        r"\s+(.*?)\s+TV-PG\b",
        re.IGNORECASE
    )

    match = pattern.search(text)

    if not match:
        return None

    date_text = match.group(2)
    headline_text = match.group(3)

    try:
        episode_date = datetime.strptime(
            date_text,
            "%b %d, %Y"
        ).date()

    except ValueError:
        return None

    headlines = [
        clean_text(part).rstrip(".")
        for part in headline_text.split(";")
        if clean_text(part)
    ]

    headlines = [
        headline
        for headline in headlines
        if len(headline) > 12
    ]

    if len(headlines) < 3:
        return None

    return {
        "date": episode_date,
        "headlines": headlines[:3]
    }


def get_actual_episode(target_date):
    print(
        "Checking ABC episode guide for:",
        target_date.isoformat()
    )

    response = session.get(
        ABC_URL,
        timeout=35
    )

    response.raise_for_status()

    soup = BeautifulSoup(
        response.text,
        "html.parser"
    )

    # First, inspect individual episode list entries.
    for item in soup.select("li"):
        parsed = parse_episode_entry(
            item.get_text(" ", strip=True)
        )

        if not parsed:
            continue

        if parsed["date"] != target_date:
            continue

        episode_url = ABC_URL

        link = item.find("a", href=True)

        if link:
            episode_url = urljoin(
                ABC_URL,
                link["href"]
            )

        print("Found matching ABC episode.")
        print("Episode URL:", episode_url)

        return parsed["headlines"], episode_url

    # Backup: inspect the complete page text.
    page_text = soup.get_text(" ", strip=True)

    parsed = parse_episode_entry(page_text)

    if parsed and parsed["date"] == target_date:
        print("Found matching episode in page text.")
        return parsed["headlines"], ABC_URL

    print("ABC has not published a matching episode yet.")

    return None, None


# ============================================================
# COMPARE THE PREDICTION WITH THE BROADCAST
# ============================================================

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
                actuals[best_index]
                if is_match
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

    # Only reuse an image when the headline match is strong.
    if best_score >= 0.55:
        return best_story

    return None


# ============================================================
# PUBLISH THE PREDICTION
# ============================================================

def publish_estimate(estimate):
    now = now_eastern()

    data = {
        "date": estimate["date"],
        "display_date": display_date(estimate["date"]),
        "edition_type": "estimate",
        "edition_label": "ABC NEWS TOP STORIES",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "prediction_time": estimate.get(
            "prediction_time",
            "6:25 PM America/New_York"
        ),
        "stories": estimate["stories"],
        "accuracy": {
            "percentage": 0,
            "matched": 0,
            "total": 3,
            "label": "AWAITING BROADCAST",
            "testing": False,
            "comparisons": []
        }
    }

    # Last safety check: never replace a broadcast
    # with a prediction.
    existing = read_json(OUTPUT)

    if is_broadcast_for_date(
        existing,
        datetime.strptime(
            estimate["date"],
            "%Y-%m-%d"
        ).date()
    ):
        print("Broadcast already exists. Prediction blocked.")
        return

    save_json(OUTPUT, data)

    print("Published the three-story prediction.")


# ============================================================
# PUBLISH THE ACTUAL WORLD NEWS TONIGHT BROADCAST
# ============================================================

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

        if matching_story:
            image = matching_story.get("image", "")

        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": (
                "A leading story featured on "
                "World News Tonight with David Muir."
            ),
            "source": episode_url,
            "image": image
        })

    data = {
        "date": estimate["date"],
        "display_date": display_date(estimate["date"]),
        "edition_type": "broadcast",
        "edition_label": "WORLD NEWS TONIGHT",
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "source_url": episode_url,
        "stories": stories,
        "estimate": estimate,
        "accuracy": accuracy
    }

    save_json(OUTPUT, data)

    print("========================================")
    print("ACTUAL BROADCAST PUBLISHED")
    print("Accuracy:", accuracy["percentage"], "%")
    print("========================================")

    for story in stories:
        print("Actual headline:", story["headline"])


# ============================================================
# MAIN AUTOMATION
# ============================================================

def main():
    now = now_eastern()

    target_date = now.date()

    # The overnight polling window belongs to
    # the previous evening's broadcast.
    if now.hour < POLL_END_HOUR:
        target_date -= timedelta(days=1)

    print("========================================")
    print("FIRST THREE AUTOMATION")
    print("Eastern time:", now.isoformat())
    print("Edition date:", target_date.isoformat())
    print("========================================")

    existing = read_json(OUTPUT)

    # Once an actual broadcast is published,
    # never allow a later run to replace it.
    if is_broadcast_for_date(existing, target_date):
        print("Today's actual broadcast is already published.")
        print("Preserving the broadcast edition.")
        return

    # Do not create or publish an estimate before 6:25 PM.
    if now.date() == target_date:
        if now.time() < PREDICTION_TIME:
            print("Before 6:25 PM. No prediction will be published.")
            return

    # Stop polling after the overnight window.
    if now.date() != target_date and now.hour >= POLL_END_HOUR:
        print("Overnight polling window has ended.")
        return

    # Retrieve the frozen prediction. The first successful
    # run after 6:25 PM creates it; later runs reuse it.
    estimate = get_or_create_estimate(target_date)

    # Check ABC on every scheduled run after 6:25 PM.
    try:
        actuals, episode_url = get_actual_episode(
            target_date
        )

    except requests.RequestException as error:
        print("ABC episode guide request failed:", error)
        actuals = None
        episode_url = None

    except Exception as error:
        print("ABC episode detection failed:", error)
        actuals = None
        episode_url = None

    # Publish actual headlines as soon as ABC provides
    # a matching episode with three headlines.
    if actuals and len(actuals) >= 3:
        publish_actual(
            estimate,
            actuals,
            episode_url or ABC_URL
        )
        return

    # If ABC has not published the episode yet,
    # keep the original 6:25 PM prediction visible.
    publish_estimate(estimate)

    print("Prediction remains live.")
    print("Next scheduled check: approximately five minutes.")


if __name__ == "__main__":
    main()
