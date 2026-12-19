import json
import re
import difflib
import html
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — AUTOMATIC NEWS SYSTEM
# ============================================

EASTERN = ZoneInfo("America/New_York")

RSS_URL = "https://abcnews.go.com/abcnews/topstories"
EPISODE_URL = (
    "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
)

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 Chrome/120 Safari/537.36"
    )
}

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY"
]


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
    if not value:
        return ""

    value = html.unescape(str(value))
    return BeautifulSoup(value, "html.parser").get_text(
        " ", strip=True
    ).strip()


def get_xml_value(item, name):
    element = item.find(name)
    if element is None:
        return ""
    return clean_text(element.text or "")


def valid_article(headline, link):
    title = headline.lower().strip()
    url = link.lower().strip()

    if not title or not link:
        return False

    if not url.startswith(("http://", "https://")):
        return False

    # Reject promotional, live-stream and video-only entries.
    blocked_phrases = [
        "abc news live",
        "24/7 coverage",
        "live coverage",
        "watch live",
        "watch:",
        "video:",
        "live updates",
        "live stream",
        "livestream",
        "what to know about popular",
        "from the set"
    ]

    if any(phrase in title for phrase in blocked_phrases):
        return False

    if re.match(r"^(live|watch|video)\s*:", title):
        return False

    # ABC article links should lead to an actual ABC News story.
    if "abcnews.go.com" not in url and "abcnews.com" not in url:
        return False

    # Do not use the RSS feed itself as an article.
    if "topstories" in url:
        return False

    return True


def get_item_image(item):
    image_tags = [
        ".//{http://search.yahoo.com/mrss/}content",
        ".//{http://search.yahoo.com/mrss/}thumbnail",
        ".//{http://search.yahoo.com/mrss/}group"
    ]

    for path in image_tags:
        element = item.find(path)
        if element is not None:
            url = element.attrib.get("url", "")
            if url.startswith("https://"):
                return url

    for element in item.iter():
        if element.tag.lower().endswith("image"):
            url = element.attrib.get("url", "")
            if url.startswith("https://"):
                return url

    return ""


# ============================================
# ABC TOP STORIES RSS
# ============================================

def get_estimated_stories():
    response = requests.get(
        RSS_URL,
        headers=HEADERS,
        timeout=35
    )
    response.raise_for_status()

    root = ET.fromstring(response.content)

    items = root.findall(".//item")

    if not items:
        raise RuntimeError(
            "The ABC RSS feed returned no readable articles."
        )

    stories = []
    seen = set()

    for item in items:
        headline = get_xml_value(item, "title")
        link = get_xml_value(item, "link")
        description = get_xml_value(item, "description")
        image = get_item_image(item)

        if not valid_article(headline, link):
            continue

        key = re.sub(
            r"[^a-z0-9]",
            "",
            headline.lower()
        )

        if key in seen:
            continue

        seen.add(key)

        stories.append({
            "category": LABELS[len(stories)],
            "headline": headline,
            "description": description or (
                "Read the latest reporting from ABC News."
            ),
            "source": link,
            "image": image
        })

        if len(stories) == 3:
            break

    if len(stories) != 3:
        raise RuntimeError(
            f"ABC RSS returned only {len(stories)} eligible articles."
        )

    return stories


# ============================================
# WORLD NEWS TONIGHT EPISODE GUIDE
# ============================================

def get_actual_episode(target_date):
    response = requests.get(
        EPISODE_URL,
        headers=HEADERS,
        timeout=35
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    page_text = soup.get_text(" ", strip=True)

    # ABC episode descriptions list the broadcast date and
    # separate story summaries with semicolons.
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

        episode_link = EPISODE_URL

        for link in soup.select('a[href*="/episode/"]'):
            href = link.get("href", "")
            if href:
                episode_link = urljoin(EPISODE_URL, href)
                break

        return headlines[:3], episode_link

    return None, None


def get_episode_image(url):
    try:
        response = requests.get(
            url,
            headers=HEADERS,
            timeout=25
        )
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        for tag in [
            soup.find("meta", property="og:image"),
            soup.find("meta", attrs={"name": "twitter:image"})
        ]:
            if tag and tag.get("content"):
                return urljoin(url, tag["content"])

    except Exception as error:
        print("Episode image unavailable:", error)

    return ""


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
# BUILD EDITION
# ============================================

def publish_estimate(estimate, now):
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
    print("Published three ABC News articles.")


def publish_actual(estimate, actuals, episode_url, now):
    accuracy = compare_headlines(
        estimate["stories"],
        actuals
    )

    image = get_episode_image(episode_url)

    stories = []

    for index, headline in enumerate(actuals[:3]):
        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": (
                "A leading story featured on World News Tonight."
            ),
            "source": episode_url,
            "image": image if index == 0 else ""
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

    print("Published actual World News Tonight edition.")
    print("Calculated accuracy:", accuracy["percentage"], "%")


# ============================================
# MAIN SCHEDULE
# ============================================

def main():
    now = now_eastern()

    # After midnight, the broadcast date is yesterday.
    target_date = now.date()

    if now.hour < 2:
        target_date = target_date - timedelta(days=1)

    target_string = target_date.isoformat()

    existing = read_json(OUTPUT)
    estimate = read_json(ESTIMATE_FILE)

    print("Current Eastern time:", now.isoformat())
    print("Target broadcast date:", target_string)

    # Create an estimate from 6:25 PM onward.
    # This also repairs a missed first run later in the evening.
    if 18 <= now.hour < 22:

        if estimate.get("date") != target_string:
            print("Creating today's estimate from ABC RSS.")

            stories = get_estimated_stories()

            estimate = {
                "date": target_string,
                "estimated_at": now.isoformat(),
                "stories": stories
            }

            save_json(ESTIMATE_FILE, estimate)

        if len(estimate.get("stories", [])) == 3:
            publish_estimate(estimate, now)
            return

    # At 10 PM and afterward, poll the episode guide.
    if now.hour >= 22 or now.hour < 2:

        if estimate.get("date") != target_string:
            print("No saved estimate. Creating one from ABC RSS.")

            stories = get_estimated_stories()

            estimate = {
                "date": target_string,
                "estimated_at": now.isoformat(),
                "stories": stories
            }

            save_json(ESTIMATE_FILE, estimate)

        actuals, episode_url = get_actual_episode(target_date)

        if actuals and len(actuals) >= 3:
            publish_actual(
                estimate,
                actuals,
                episode_url,
                now
            )
            return

        print("Actual broadcast summary is not available yet.")

        if len(estimate.get("stories", [])) == 3:
            # Keep the estimate visible while waiting.
            if existing.get("date") != target_string:
                publish_estimate(estimate, now)
            elif existing.get("edition_type") != "broadcast":
                publish_estimate(estimate, now)

        return

    # If manually run before the evening schedule and the site
    # has no valid edition, publish a usable ABC RSS edition.
    if not existing.get("stories"):
        print("Bootstrapping the website with ABC articles.")

        stories = get_estimated_stories()

        estimate = {
            "date": target_string,
            "estimated_at": now.isoformat(),
            "stories": stories
        }

        save_json(ESTIMATE_FILE, estimate)
        publish_estimate(estimate, now)
        return

    print("Existing edition preserved.")


if __name__ == "__main__":
    main()
