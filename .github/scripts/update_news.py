
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup

ABC_URL = "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875"
OUTPUT = Path("news.json")
EASTERN = ZoneInfo("America/New_York")


def get_latest_episode():
    response = requests.get(
        ABC_URL,
        headers={"User-Agent": "Mozilla/5.0 FirstThreeNewsBot/1.0"},
        timeout=30,
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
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

    return episode_date, headlines[:3]


def main():
    episode_date, headlines = get_latest_episode()
    today = datetime.now(EASTERN).date()

    if episode_date > today:
        print("ABC listing is dated in the future. Skipping.")
        return

    existing = None

    if OUTPUT.exists():
        try:
            existing = json.loads(OUTPUT.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            existing = None

    if existing:
        old_date = datetime.strptime(
            existing["date"], "%Y-%m-%d"
        ).date()

        if episode_date < old_date:
            print("Found an older episode. Keeping current edition.")
            return

        if (
            episode_date == old_date
            and existing.get("stories")
            and [s["headline"] for s in existing["stories"]] == headlines
        ):
            print("No changes to today's edition.")
            return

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
            "image": "",
            "source": ABC_URL,
        })

    data = {
        "date": episode_date.isoformat(),
        "display_date": episode_date.strftime("%A, %B %-d, %Y"),
        "source_url": ABC_URL,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "stories": stories,
    }

    OUTPUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print(f"Published edition for {data['display_date']}")
    for story in stories:
        print("-", story["headline"])


if __name__ == "__main__":
    main()
