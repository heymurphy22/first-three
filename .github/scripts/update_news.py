
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875/episode-guide"
OUTPUT = Path("news.json")
EASTERN = ZoneInfo("America/New_York")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNewsBot/1.0)"
}


def get_page(url):
    response = requests.get(url, headers=HEADERS, timeout=30)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")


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
        raise RuntimeError("Could not find the latest ABC episode.")

    episode_date = datetime.strptime(
        match.group(1), "%b %d, %Y"
    ).date()

    headlines = [
        item.strip().rstrip(".")
        for item in match.group(2).split(";")
        if item.strip()
    ]

    if len(headlines) < 3:
        raise RuntimeError("ABC has not published three headlines yet.")

    episode_url = None

    for link in soup.select('a[href*="/episode/"]'):
        href = link.get("href", "")
        if href:
            episode_url = urljoin(ABC_URL, href)
            break

    if not episode_url:
        raise RuntimeError("Could not find the ABC episode page.")

    return episode_date, headlines[:3], episode_url


def get_episode_image(episode_url):
    soup = get_page(episode_url)

    # Try the official episode's social-sharing image first.
    image_candidates = [
        soup.find("meta", property="og:image"),
        soup.find("meta", attrs={"name": "twitter:image"}),
        soup.find("meta", attrs={"property": "og:image:secure_url"}),
    ]

    for tag in image_candidates:
        if tag and tag.get("content"):
            image_url = urljoin(episode_url, tag["content"].strip())
            parsed = urlparse(image_url)

            if (
                parsed.scheme == "https"
                and parsed.netloc
                and parsed.netloc.endswith(
                    ("abc.com", "abcnews.com", "go.com",
                     "disneyplus.com", "watchdisneyfe.com")
                )
            ):
                return image_url

    # Try structured episode data if social metadata is unavailable.
    for tag in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(tag.string or tag.get_text())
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


def main():
    episode_date, headlines, episode_url = get_latest_episode()
    today = datetime.now(EASTERN).date()

    if episode_date > today:
        print("ABC listing is dated in the future. Skipping.")
        return

    existing = None

    if OUTPUT.exists():
        try:
            existing = json.loads(
                OUTPUT.read_text(encoding="utf-8")
            )
        except (json.JSONDecodeError, OSError):
            existing = None

    if existing:
        old_date = datetime.strptime(
            existing["date"], "%Y-%m-%d"
        ).date()

        if episode_date < old_date:
            print("Found an older episode. Keeping current edition.")
            return

    old_image = ""

    if existing and existing.get("stories"):
        old_image = existing["stories"][0].get("image", "")

    # If ABC has not published the image yet, preserve the old one.
    try:
        lead_image = get_episode_image(episode_url) or old_image
    except Exception as error:
        print(f"Could not retrieve episode image: {error}")
        lead_image = old_image

    stories = []

    labels = [
        "01 / LEAD STORY",
        "02 / SECOND STORY",
        "03 / THIRD STORY",
    ]

    descriptions = [
        "The leading story from tonight's broadcast.",
        "The second leading story from tonight's broadcast.",
        "The third leading story from tonight's broadcast.",
    ]

    for index, headline in enumerate(headlines):
        stories.append({
            "category": labels[index],
            "headline": headline,
            "description": descriptions[index],
            "image": lead_image if index == 0 else "",
            "source": episode_url,
        })

    data = {
        "date": episode_date.isoformat(),
        "display_date": episode_date.strftime("%A, %B %d, %Y"),
        "source_url": episode_url,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "stories": stories,
    }

    OUTPUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print(f"Published edition for {data['display_date']}")
    print(f"Lead image: {lead_image or 'Not available yet'}")

    for story in stories:
        print("-", story["headline"])


if __name__ == "__main__":
    main()
