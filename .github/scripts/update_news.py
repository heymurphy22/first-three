import json
import re
import xml.etree.ElementTree as ET

from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — TWO DAILY EDITIONS
# ============================================

ABC_RSS = "https://abcnews.go.com/abcnews/topstories"

ABC_EPISODES = (
    "https://abc.com/show/"
    "696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
)

OUTPUT = Path("news.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThree/2.0)"
}

DAILY_LABELS = [
    "01 / DAILY NEWS UPDATE",
    "02 / DAILY NEWS UPDATE",
    "03 / DAILY NEWS UPDATE",
]

BROADCAST_LABELS = [
    "01 / WORLD NEWS TONIGHT EDITION",
    "02 / WORLD NEWS TONIGHT EDITION",
    "03 / WORLD NEWS TONIGHT EDITION",
]


# ============================================
# GENERAL HELPERS
# ============================================

def now_utc():
    return datetime.now(timezone.utc).isoformat()


def get_page(url):
    response = requests.get(
        url,
        headers=HEADERS,
        timeout=30
    )
    response.raise_for_status()
    return response


def read_existing():
    if not OUTPUT.exists():
        return None

    try:
        data = json.loads(OUTPUT.read_text(encoding="utf-8"))

        if (
            isinstance(data, dict)
            and isinstance(data.get("stories"), list)
            and len(data["stories"]) >= 3
        ):
            return data

    except Exception as error:
        print("Could not read previous edition:", error)

    return None


def save_edition(data):
    OUTPUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8"
    )

    print("--------------------------------")
    print("FIRST THREE EDITION PUBLISHED")
    print(data.get("edition_label"))
    print(data.get("display_date"))
    print("--------------------------------")

    for story in data["stories"]:
        print("-", story["headline"])


def make_date_fields(day):
    return {
        "date": day.isoformat(),
        "display_date": day.strftime("%A, %B %d, %Y"),
    }


# ============================================
# FIRST EDITION: ABC NEWS DAILY TOP STORIES
# ============================================

def get_rss_image(item):
    # Look for RSS media images.
    for element in item.iter():
        tag_name = element.tag.split("}")[-1].lower()

        if tag_name in ("content", "thumbnail", "enclosure"):
            image_url = (
                element.attrib.get("url")
                or element.attrib.get("href")
            )

            if image_url and image_url.startswith("https://"):
                return image_url

    # Look for an image inside the description.
    description = item.findtext("description") or ""
    soup = BeautifulSoup(description, "html.parser")
    image = soup.find("img")

    if image and image.get("src"):
        url = image["src"]

        if url.startswith("https://"):
            return url

    return ""


def get_daily_stories(target_date):
    print("Checking ABC News Top Stories RSS feed.")

    response = get_page(ABC_RSS)
    root = ET.fromstring(response.content)

    stories = []
    seen_links = set()

    for item in root.findall(".//item"):
        title = item.findtext("title") or ""
        link = item.findtext("link") or ""
        description = item.findtext("description") or ""
        pub_date = item.findtext("pubDate") or ""

        title = BeautifulSoup(
            title, "html.parser"
        ).get_text(" ", strip=True)

        if not title or not link:
            continue

        # Skip video-only headlines.
        if title.upper().startswith("WATCH:"):
            continue

        if "/video/" in link.lower():
            continue

        try:
            published = parsedate_to_datetime(pub_date)

            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)

            published_day = published.astimezone(EASTERN).date()

        except Exception:
            continue

        # Only use stories published on the edition date.
        if published_day != target_date:
            continue

        if link in seen_links:
            continue

        seen_links.add(link)

        summary = BeautifulSoup(
            description, "html.parser"
        ).get_text(" ", strip=True)

        image = get_rss_image(item)

        stories.append({
            "headline": title,
            "description": summary or "Read the full story from ABC News.",
            "image": image,
            "source": link,
        })

        if len(stories) == 3:
            break

    if len(stories) < 3:
        raise RuntimeError(
            f"Only found {len(stories)} suitable ABC News stories "
            f"for {target_date}. Waiting for more stories."
        )

    return stories


def publish_daily_edition(target_date, stories):
    edition = {
        **make_date_fields(target_date),
        "edition_type": "daily",
        "edition_label": "DAILY NEWS UPDATE",
        "source_url": ABC_RSS,
        "updated_at": now_utc(),
        "stories": [],
    }

    for index, story in enumerate(stories[:3]):
        edition["stories"].append({
            "category": DAILY_LABELS[index],
            "headline": story["headline"],
            "description": story["description"],
            "image": story["image"],
            "source": story["source"],
        })

    save_edition(edition)


# ============================================
# SECOND EDITION: WORLD NEWS TONIGHT
# ============================================

def parse_episode_date(value):
    for date_format in ("%b %d, %Y", "%B %d, %Y"):
        try:
            return datetime.strptime(
                value.strip(),
                date_format
            ).date()
        except ValueError:
            pass

    return None


def get_latest_episode(target_date):
    print("Checking World News Tonight episode guide.")

    response = get_page(ABC_EPISODES)
    soup = BeautifulSoup(response.text, "html.parser")
    text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2,8}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    matches = list(re.finditer(pattern, text))

    for match in matches:
        episode_date = parse_episode_date(match.group(1))

        if episode_date != target_date:
            continue

        headlines = [
            headline.strip().rstrip(".")
            for headline in match.group(2).split(";")
            if headline.strip()
        ]

        if len(headlines) < 3:
            continue

        episode_url = None

        date_variants = [
            target_date.strftime("%b %d, %Y"),
            target_date.strftime("%B %d, %Y"),
        ]

        for link in soup.select('a[href*="/episode/"]'):
            href = link.get("href", "")
            surrounding_text = (
                link.get_text(" ", strip=True)
                + " "
                + link.parent.get_text(" ", strip=True)
            )

            if any(
                date_text in surrounding_text
                for date_text in date_variants
            ):
                episode_url = urljoin(ABC_EPISODES, href)
                break

        if not episode_url:
            for link in soup.select('a[href*="/episode/"]'):
                href = link.get("href", "")

                if href:
                    episode_url = urljoin(ABC_EPISODES, href)
                    break

        if not episode_url:
            continue

        return episode_date, headlines[:3], episode_url

    return None


def get_episode_image(episode_url):
    try:
        response = get_page(episode_url)
        soup = BeautifulSoup(response.text, "html.parser")

        candidates = [
            soup.find("meta", property="og:image"),
            soup.find("meta", attrs={"name": "twitter:image"}),
        ]

        for tag in candidates:
            if not tag or not tag.get("content"):
                continue

            image_url = urljoin(
                episode_url,
                tag["content"].strip()
            )

            parsed = urlparse(image_url)

            if (
                parsed.scheme == "https"
                and parsed.netloc.endswith(
                    ("abc.com", "abcnews.com", "go.com")
                )
            ):
                return image_url

    except Exception as error:
        print("Could not retrieve episode image:", error)

    return ""


def publish_broadcast_edition(
    episode_date,
    headlines,
    episode_url,
    previous
):
    lead_image = ""

    if previous and previous.get("stories"):
        lead_image = previous["stories"][0].get("image", "")

    lead_image = get_episode_image(episode_url) or lead_image

    edition = {
        **make_date_fields(episode_date),
        "edition_type": "broadcast",
        "edition_label": "WORLD NEWS TONIGHT EDITION",
        "source_url": episode_url,
        "updated_at": now_utc(),
        "stories": [],
    }

    descriptions = [
        "The leading story from David Muir's broadcast.",
        "The second leading story from David Muir's broadcast.",
        "The third leading story from David Muir's broadcast.",
    ]

    for index, headline in enumerate(headlines[:3]):
        edition["stories"].append({
            "category": BROADCAST_LABELS[index],
            "headline": headline,
            "description": descriptions[index],
            "image": lead_image if index == 0 else "",
            "source": episode_url,
        })

    save_edition(edition)


# ============================================
# SAFE FALLBACK
# ============================================

def create_placeholder(target_date):
    edition = {
        **make_date_fields(target_date),
        "edition_type": "daily",
        "edition_label": "DAILY NEWS UPDATE",
        "source_url": ABC_RSS,
        "updated_at": now_utc(),
        "stories": [],
    }

    messages = [
        "Today's first ABC News story is being prepared.",
        "Today's second ABC News story is being prepared.",
        "Today's third ABC News story is being prepared.",
    ]

    for index, message in enumerate(messages):
        edition["stories"].append({
            "category": DAILY_LABELS[index],
            "headline": "Today's edition is being prepared.",
            "description": message,
            "image": "",
            "source": ABC_RSS,
        })

    return edition


# ============================================
# MAIN
# ============================================

def main():
    now = datetime.now(EASTERN)
    today = now.date()

    # The overnight checks belong to the previous
    # evening's broadcast.
    target_date = (
        today - timedelta(days=1)
        if now.hour < 2
        else today
    )

    broadcast_check = now.hour >= 22 or now.hour < 2

    previous = read_existing()

    print("Current Eastern time:", now.isoformat())
    print("Edition date:", target_date)
    print(
        "Mode:",
        "WORLD NEWS TONIGHT CHECK"
        if broadcast_check
        else "DAILY NEWS UPDATE"
    )

    # ----------------------------------------
    # EVENING: CHECK FOR BROADCAST EDITION
    # ----------------------------------------

    if broadcast_check:
        try:
            episode = get_latest_episode(target_date)

            if episode:
                episode_date, headlines, episode_url = episode

                publish_broadcast_edition(
                    episode_date,
                    headlines,
                    episode_url,
                    previous
                )

                return

            print(
                "Tonight's episode summary is not available yet."
            )

        except Exception as error:
            print("Broadcast check failed:", error)

        # Preserve today's daily edition while waiting.
        if (
            previous
            and previous.get("date") == target_date.isoformat()
        ):
            print("Keeping the existing edition until ABC updates.")
            save_edition(previous)
            return

        # If no edition exists yet, try to create the daily one.
        try:
            stories = get_daily_stories(target_date)
            publish_daily_edition(target_date, stories)
            return

        except Exception as error:
            print("Daily fallback failed:", error)

        save_edition(create_placeholder(target_date))
        return

    # ----------------------------------------
    # 6:45 PM: DAILY NEWS UPDATE
    # ----------------------------------------

    # Never replace a completed broadcast edition
    # with the earlier daily edition.
    if (
        previous
        and previous.get("date") == target_date.isoformat()
        and previous.get("edition_type") == "broadcast"
    ):
        print("Broadcast edition already published. Keeping it.")
        return

    try:
        stories = get_daily_stories(target_date)
        publish_daily_edition(target_date, stories)

    except Exception as error:
        print("Daily edition could not be retrieved:", error)

        if (
            previous
            and previous.get("date") == target_date.isoformat()
        ):
            print("Keeping the previous edition.")
            save_edition(previous)
        else:
            save_edition(create_placeholder(target_date))


if __name__ == "__main__":
    main()
