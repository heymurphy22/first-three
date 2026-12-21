# ============================================
# FIRST THREE — SOURCE COMPARISON
# ============================================

import json
import re
import requests
import xml.etree.ElementTree as ET

from datetime import datetime, timedelta
from difflib import SequenceMatcher
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
NEWS_FILE = ROOT / "news.json"
OUTPUT_FILE = ROOT / "source-comparison.json"

EASTERN = ZoneInfo("America/New_York")

# ABC IS INTENTIONALLY EXCLUDED.
SOURCES = [
    {"name": "ASSOCIATED PRESS", "domain": "apnews.com"},
    {"name": "REUTERS", "domain": "reuters.com"},
    {"name": "CBS NEWS", "domain": "cbsnews.com"},
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 FirstThreeNews/1.0"
}

STOP_WORDS = set("""
the a an and or but for to of in on at by with from as
is are was were be been being after before over under into
about how why what who when where says said say new latest
live officials report reports reported according amid during
this that their his her its they them will could would may
might potential operation targeting additional demands
""".split())


def read_json(path):
    try:
        raw = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return {}

    try:
        data = json.loads(raw)
    except json.JSONDecodeError as error:
        raise RuntimeError(
            f"Refusing to continue: {path} contains invalid JSON "
            f"(line {error.lineno}, column {error.colno})."
        ) from error

    if not isinstance(data, dict):
        raise RuntimeError(
            f"Refusing to continue: {path} must contain a JSON object."
        )

    return data


def save_json(path, data):
    serialized = json.dumps(
        data,
        indent=2,
        ensure_ascii=False
    ) + "\n"

    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(serialized, encoding="utf-8")
    temporary.replace(path)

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
    # Preserve headline order rather than relying on randomized set iteration.
    terms = list(dict.fromkeys(
        word for word in normalize(headline).split()
        if len(word) > 2 and word not in STOP_WORDS
    ))

    queries = []

    # Search without exact-phrase restrictions.
    queries.append(f"site:{domain} {headline}")

    # Search shorter combinations.
    if len(terms) >= 3:
        queries.append(
            f"site:{domain} " + " ".join(terms[:5])
        )

    if len(terms) >= 5:
        queries.append(
            f"site:{domain} " + " ".join(terms[-5:])
        )

    return list(dict.fromkeys(queries))


def make_search_url(headline, domain):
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


def parse_date(value):
    if not value:
        return ""

    try:
        result = parsedate_to_datetime(value)

        if result.tzinfo is None:
            result = result.replace(tzinfo=ZoneInfo("UTC"))

        return result.isoformat()

    except (ValueError, TypeError, OverflowError):
        return ""


def score_match(original, candidate):
    original_words = words(original)
    candidate_words = words(candidate)

    if not original_words or not candidate_words:
        return 0, 0

    overlap = original_words & candidate_words

    coverage = len(overlap) / len(original_words)
    precision = len(overlap) / len(candidate_words)

    similarity = SequenceMatcher(
        None,
        normalize(original),
        normalize(candidate)
    ).ratio()

    score = (
        coverage * 0.65
        + precision * 0.20
        + similarity * 0.15
    )

    return score, len(overlap)


def correct_publisher(item, domain):
    source_element = item.find("source")

    if source_element is not None:
        source_url = source_element.get("url", "")

        if source_url:
            host = urlparse(source_url).hostname or ""

            if host == domain or host.endswith("." + domain):
                return True

            return False

    # Fallback for feeds without a source element.
    title = item.findtext("title", "").lower()

    publisher_names = {
        "apnews.com": ["associated press", "ap news"],
        "reuters.com": ["reuters"],
        "cbsnews.com": ["cbs news"]
    }

    return any(
        name in title
        for name in publisher_names.get(domain, [])
    )


def search_source(headline, source, edition_date):
    fallback = {
        "name": source["name"],
        "domain": source["domain"],
        "status": "not_found",
        "headline": "",
        "link": "",
        "published_at": "",
        "search_url": make_search_url(
            headline,
            source["domain"]
        )
    }

    candidates = {}
    failed = False

    for query in build_queries(headline, source["domain"]):
        feed_url = (
            "https://news.google.com/rss/search?"
            + urlencode({
                "q": query,
                "hl": "en-US",
                "gl": "US",
                "ceid": "US:en"
            })
        )

        try:
            response = requests.get(
                feed_url,
                headers=HEADERS,
                timeout=25
            )

            response.raise_for_status()

            root = ET.fromstring(response.content)

            for item in root.findall(".//item")[:20]:
                if not correct_publisher(item, source["domain"]):
                    continue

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

                published_at = parse_date(published)
                # Old or undated articles cannot establish coverage of this edition.
                try:
                    edition_day = datetime.fromisoformat(edition_date).date()
                    article_day = datetime.fromisoformat(published_at).astimezone(EASTERN).date()
                    if not edition_day - timedelta(days=3) <= article_day <= edition_day + timedelta(days=1):
                        continue
                except (ValueError, TypeError):
                    continue

                score, overlap = score_match(
                    headline,
                    article_headline
                )

                if article_link not in candidates:
                    candidates[article_link] = {
                        "headline": article_headline,
                        "link": article_link,
                        "published_at": parse_date(published),
                        "score": score,
                        "overlap": overlap
                    }

        except Exception as error:
            failed = True
            print(
                "Search failed:",
                source["name"],
                str(error)
            )

    if not candidates:
        if failed:
            fallback["status"] = "unverified"

        return fallback

    results = sorted(
        candidates.values(),
        key=lambda item: (
            item["score"],
            item["overlap"]
        ),
        reverse=True
    )

    best = results[0]

    # Require actual shared story keywords.
    if best["overlap"] < 3 or best["score"] < 0.45:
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
        print("No current stories. Existing comparison preserved.")
        return

    comparisons = []

    for story in incoming[:3]:
        headline = str(story.get("headline", "")).strip()

        if len(headline) < 10:
            continue

        print("\nComparing:", headline)

        results = []

        for source in SOURCES:
            result = search_source(headline, source, news.get("date", ""))
            results.append(result)

            print(
                source["name"],
                "—",
                result["status"]
            )

        comparisons.append({
            "headline": headline,
            "sources": results
        })

    output = {
        "version": 2,
        "edition_date": news.get("date", ""),
        "updated_at": datetime.now(EASTERN).isoformat(),
        "stories": comparisons
    }

    save_json(OUTPUT_FILE, output)

    print("\nComparison saved.")
    print("Stories compared:", len(comparisons))


if __name__ == "__main__":
    main()
