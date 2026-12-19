# ============================================
# FIRST THREE — SOURCE COMPARISON
# ============================================

import json
import re
import requests
import xml.etree.ElementTree as ET

from datetime import datetime
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlencode
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
NEWS_FILE = ROOT / "news.json"
OUTPUT_FILE = ROOT / "source-comparison.json"

EASTERN = ZoneInfo("America/New_York")

SOURCES = [
    {"name": "ABC NEWS", "domain": "abcnews.go.com"},
    {"name": "ASSOCIATED PRESS", "domain": "apnews.com"},
    {"name": "REUTERS", "domain": "reuters.com"},
    {"name": "CBS NEWS", "domain": "cbsnews.com"},
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; FirstThreeNews/1.0)"
}

STOP_WORDS = set("""
the a an and or but for to of in on at by with from as is are
was were be been being after before over under into about how why
what who when where says said say new latest live officials
report reports reported according amid during this that their
his her its they them will could would may might
""".split())


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def save_json(path, data):
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8"
    )


def normalize(value):
    value = str(value or "").lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)
    return re.sub(r"\s+", " ", value).strip()


def words(value):
    return {
        word for word in normalize(value).split()
        if len(word) > 2 and word not in STOP_WORDS
    }


def build_queries(headline, domain):
    terms = list(words(headline))

    # Search using the full headline WITHOUT requiring an exact phrase.
    queries = [
        f"site:{domain} {headline}",
    ]

    # Search using shorter keyword combinations.
    if len(terms) >= 2:
        queries.append(
            f"site:{domain} " + " ".join(terms[:6])
        )

    # A second variation helps when publishers use different wording.
    if len(terms) >= 4:
        queries.append(
            f"site:{domain} " + " ".join(terms[-5:])
        )

    # Remove duplicates while preserving order.
    return list(dict.fromkeys(queries))


def search_url(headline, domain):
    query = f"site:{domain} {headline}"

    return (
        "https://news.google.com/search?"
        + urlencode({
            "q": query,
            "hl": "en-US",
            "gl": "US",
            "ceid": "US:en"
        })
    )


def parse_published(value):
    if not value:
        return ""

    try:
        parsed = parsedate_to_datetime(value)

        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=ZoneInfo("UTC"))

        return parsed.isoformat()

    except (TypeError, ValueError, OverflowError):
        return ""


def match_score(original, candidate):
    original_words = words(original)
    candidate_words = words(candidate)

    if not original_words or not candidate_words:
        return 0, 0

    overlap = original_words & candidate_words

    # How much of the original story's important wording is present?
    coverage = len(overlap) / len(original_words)

    # How much of the candidate headline is relevant to the story?
    precision = len(overlap) / len(candidate_words)

    similarity = SequenceMatcher(
        None,
        normalize(original),
        normalize(candidate)
    ).ratio()

    score = max(
        coverage,
        (coverage * 0.65) + (precision * 0.20) + (similarity * 0.15)
    )

    return score, len(overlap)


def fetch_query(query):
    feed_url = (
        "https://news.google.com/rss/search?"
        + urlencode({
            "q": query,
            "hl": "en-US",
            "gl": "US",
            "ceid": "US:en"
        })
    )

    response = requests.get(
        feed_url,
        headers=HEADERS,
        timeout=25
    )

    response.raise_for_status()

    root = ET.fromstring(response.content)

    return root.findall(".//item")


def search_source(headline, source):
    fallback = {
        "name": source["name"],
        "domain": source["domain"],
        "status": "not_found",
        "headline": "",
        "link": "",
        "published_at": "",
        "search_url": search_url(headline, source["domain"])
    }

    candidates = []
    search_failed = False

    queries = build_queries(headline, source["domain"])

    for query in queries:
        try:
            items = fetch_query(query)

            for item in items[:20]:
                article_headline = (
                    item.findtext("title", "").strip()
                )
                article_link = (
                    item.findtext("link", "").strip()
                )
                published = (
                    item.findtext("pubDate", "").strip()
                )

                if not article_headline or not article_link:
                    continue

                # Keep only results from the intended publisher.
                link_lower = article_link.lower()

                if source["domain"] not in link_lower:
                    # Google News may provide a redirect URL.
                    # The publisher domain is also checked in the
                    # title suffix when available.
                    title_lower = article_headline.lower()

                    publisher_names = {
                        "abcnews.go.com": ["abc news"],
                        "apnews.com": ["associated press", "ap news"],
                        "reuters.com": ["reuters"],
                        "cbsnews.com": ["cbs news"]
                    }

                    if not any(
                        name in title_lower
                        for name in publisher_names.get(
                            source["domain"], []
                        )
                    ):
                        continue

                score, overlap_count = match_score(
                    headline,
                    article_headline
                )

                candidates.append({
                    "headline": article_headline,
                    "link": article_link,
                    "published_at": parse_published(published),
                    "score": score,
                    "overlap": overlap_count
                })

        except Exception as error:
            search_failed = True
            print(
                "Search attempt failed:",
                source["name"],
                str(error)
            )

    if not candidates:
        if search_failed:
            fallback["status"] = "unverified"

        return fallback

    # Remove duplicate articles.
    unique = {}

    for candidate in candidates:
        unique[candidate["link"]] = candidate

    candidates = list(unique.values())

    candidates.sort(
        key=lambda item: (
            item["score"],
            item["overlap"]
        ),
        reverse=True
    )

    best = candidates[0]

    # Require meaningful shared wording.
    # Never fill the comparison with an unrelated article.
    if best["overlap"] < 2 or best["score"] < 0.25:
        return fallback

    return {
        "name": source["name"],
        "domain": source["domain"],
        "status": "matched",
        "headline": best["headline"],
        "link": best["link"],
        "published_at": best["published_at"],
        "search_url": fallback["search_url"],
        "match_score": round(best["score"], 3)
    }


def main():
    print("Starting First Three Source Comparison...")

    news = read_json(NEWS_FILE)

    incoming = news.get("stories", [])

    if not isinstance(incoming, list) or not incoming:
        print("No current stories found.")
        return

    comparisons = []

    for story in incoming[:3]:
        headline = str(story.get("headline", "")).strip()

        if len(headline) < 10:
            continue

        print("\nComparing:", headline)

        source_results = []

        for source in SOURCES:
            result = search_source(headline, source)
            source_results.append(result)

            print(
                source["name"],
                "—",
                result["status"],
                result.get("headline", "")
            )

        comparisons.append({
            "headline": headline,
            "sources": source_results
        })

    output = {
        "version": 2,
        "updated_at": datetime.now(EASTERN).isoformat(),
        "stories": comparisons
    }

    save_json(OUTPUT_FILE, output)

    print("\nSource Comparison saved successfully.")
    print("Stories compared:", len(comparisons))


if __name__ == "__main__":
    main()
