
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

# ============================================
# FIRST THREE — AUTOMATIC NEWS UPDATER
# ============================================

ABC_URL = (
    "https://abc.com/show/"
    "696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
)

OUTPUT = Path("news.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNewsBot/1.0)"
}

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY",
]

PLACEHOLDER_HEADLINES = [
    "Tonight's first story will appear here.",
    "Your second headline will appear here.",
    "Your third headline will appear here.",
]

PLACEHOLDER_DESCRIPTIONS = [
    "The next edition will appear when ABC publishes its headlines.",
    "The second leading story from the broadcast.",
    "The third leading story from the broadcast.",
]


# ============================================
# TIME AND FILE HELPERS
# ============================================

def current_time():
    return datetime.now(timezone.utc).isoformat()


def today_eastern():
    return datetime.now(EASTERN).date()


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

    except (json.JSONDecodeError, OSError) as error:
        print(f"Could not read existing news.json: {error}")

    return None


def save_news(data):
    OUTPUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print("Successfully created/updated news.json.")
    print(f"Edition date: {data['display_date']}")
    print(f"Updated at: {data['updated_at']}")


# ============================================
# FALLBACK EDITION
# ============================================

def create_fallback(existing=None):
    """
    Creates a valid news.json when ABC has not
    published a usable episode yet.

    If an older valid edition exists, preserve it.
    """

    if existing:
        print("Keeping the previous valid edition.")
        return existing

    today = today_eastern()

    stories = []

    for index in range(3):
        stories.append({
            "category": LABELS[index],
            "headline": PLACEHOLDER_HEADLINES[index],
            "description": PLACEHOLDER_DESCRIPTIONS[index],
            "image": "",
            "source": ABC_URL,
        })

    return {
        "date": today.isoformat(),
        "display_date": today.strftime("%A, %B %d, %Y"),
        "source_url": ABC_URL,
        "updated_at": current_time(),
        "stories": stories,
    }


# ============================================
# DOWNLOAD ABC EPISODE GUIDE
# ============================================

def get_page(url):
    response = requests.get(
        url,
        headers=HEADERS,
        timeout=30,
    )

    response.raise_for_status()

    return BeautifulSoup(response.text, "html.parser")


# ============================================
# FIND THE LATEST EPISODE
# ============================================

def get_latest_episode():
    soup = get_page(ABC_URL)
    text = soup.get_text(" ", strip=True)

    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    match = re.search(pattern, text)

    if not match:
        raise RuntimeError(
            "Could not find an episode in the ABC episode guide."
        )

    episode_date = datetime.strptime(
        match.group(1),
        "%b %d, %Y",
    ).date()

    headlines = [
        item.strip().rstrip(".")
        for item in match.group(2).split(";")
        if item.strip()
    ]

    if len(headlines) < 3:
        raise RuntimeError(
            "ABC has not published three headlines yet."
        )

    episode_url = None

    for link in soup.select('a[href*="/episode/"]'):
        href = link.get("href", "")

        if href:
            episode_url = urljoin(ABC_URL, href)
            break

    if not episode_url:
        raise RuntimeError(
            "Could not find the episode's source page."
        )

    return episode_date, headlines[:3], episode_url


# ============================================
# FIND EPISODE IMAGE
# ============================================

def get_episode_image(episode_url):
    soup = get_page(episode_url)

    image_candidates = [
        soup.find("meta", property="og:image"),
        soup.find("meta", attrs={"name": "twitter:image"}),
        soup.find("meta", attrs={"property": "og:image:secure_url"}),
    ]

    allowed_domains = (
        "abc.com",
        "abcnews.com",
        "go.com",
        "disneyplus.com",
        "watchdisneyfe.com",
    )

    for tag in image_candidates:
        if tag and tag.get("content"):
            image_url = urljoin(
                episode_url,
                tag["content"].strip(),
            )

            parsed = urlparse(image_url)

            if (
                parsed.scheme == "https"
                and parsed.netloc
                and parsed.netloc.endswith(allowed_domains)
            ):
                return image_url

    # Try structured episode data.

    for tag in soup.find_all(
        "script",
        type="application/ld+json",
    ):
        try:
            data = json.loads(
                tag.string or tag.get_text()
            )

        except (json.JSONDecodeError, TypeError):
            continue

        if isinstance(data, dict):
            data = [data]

        for item in data:
            if not isinstance(item, dict):
                continue

            image = item.get("image")

            if isinstance(image, dict):
                image = image.get("url")

            elif isinstance(image, list):
                image = image[0] if image else None

            if isinstance(image, str):
                image_url = urljoin(episode_url, image)
                parsed = urlparse(image_url)

                if (
                    parsed.scheme == "https"
                    and parsed.netloc
                    and parsed.netloc.endswith(
                        ("abc.com", "abcnews.com", "go.com")
                    )
                ):
                    return image_url

    return None


# ============================================
# BUILD THE THREE STORIES
# ============================================

def build_stories(headlines, episode_url, lead_image):
    stories = []

    descriptions = [
        "The leading story from tonight's broadcast.",
        "The second leading story from tonight's broadcast.",
        "The third leading story from tonight's broadcast.",
    ]

    for index, headline in enumerate(headlines[:3]):
        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": descriptions[index],
            "image": lead_image if index == 0 else "",
            "source": episode_url,
        })

    return stories


# ============================================
# MAIN UPDATE PROCESS
# ============================================

def main():
    print("Starting First Three news update.")

    existing = read_existing()

    try:
        episode_date, headlines, episode_url = (
            get_latest_episode()
        )

        today = today_eastern()

        print(f"ABC episode date: {episode_date}")
        print(f"Today's date: {today}")

        # Never publish a future episode.

        if episode_date > today:
            print(
                "ABC has listed a future episode. "
                "It will not be published yet."
            )

            save_news(create_fallback(existing))
            return

        # Never replace a newer edition with an older one.

        if existing:
            try:
                old_date = datetime.strptime(
                    existing["date"],
                    "%Y-%m-%d",
                ).date()

                if episode_date < old_date:
                    print(
                        "ABC returned an older episode. "
                        "Keeping the current edition."
                    )

                    save_news(existing)
                    return

            except (KeyError, ValueError, TypeError):
                print("Existing edition date is invalid.")

        # Retrieve the episode image.

        old_image = ""

        if existing and existing.get("stories"):
            old_image = existing["stories"][0].get(
                "image",
                "",
            )

        try:
            lead_image = (
                get_episode_image(episode_url)
                or old_image
            )

        except Exception as error:
            print(f"Image retrieval failed: {error}")
            lead_image = old_image

        # Build the new edition.

        stories = build_stories(
            headlines,
            episode_url,
            lead_image,
        )

        data = {
            "date": episode_date.isoformat(),
            "display_date": episode_date.strftime(
                "%A, %B %d, %Y"
            ),
            "source_url": episode_url,
            "updated_at": current_time(),
            "stories": stories,
        }

        save_news(data)

        print("NEW EDITION PUBLISHED:")

        for story in stories:
            print("-", story["headline"])

    except Exception as error:
        print(f"News update could not be completed: {error}")

        # Even if ABC is unavailable, make sure
        # the website has a valid news.json file.

        fallback = create_fallback(existing)
        save_news(fallback)


# ============================================
# RUN
# ============================================

if __name__ == "__main__":
    main()
