import json
import os
import re
import difflib
import xml.etree.ElementTree as ET

from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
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

# Multiple official ABC feeds provide a better editorial signal than
# simply selecting the first three items in the general Top Stories feed.
ESTIMATE_FEEDS = [
    {"name": "ABC Top Stories", "url": RSS_URL, "weight": 1.35},
    {"name": "ABC Most Read", "url": "https://feeds.abcnews.com/abcnews/mostreadstories", "weight": 1.45},
    {"name": "ABC U.S.", "url": "https://feeds.abcnews.com/abcnews/usheadlines", "weight": 1.00},
    {"name": "ABC International", "url": "https://feeds.abcnews.com/abcnews/internationalheadlines", "weight": 1.00},
    {"name": "ABC Politics", "url": "https://feeds.abcnews.com/abcnews/politicsheadlines", "weight": 0.85},
    {"name": "ABC Travel", "url": "https://feeds.abcnews.com/abcnews/travelheadlines", "weight": 0.70},
    {"name": "ABC World News", "url": "https://feeds.abcnews.com/abcnews/worldnewsheadlines", "weight": 1.25},
    {"name": "ABC Business", "url": "https://feeds.abcnews.com/abcnews/moneyheadlines", "weight": 0.65},
    {"name": "ABC Health", "url": "https://feeds.abcnews.com/abcnews/healthheadlines", "weight": 0.55}
]

ABC_URL = (
    "https://abc.com/show/"
    "696ef72f-7489-4bee-8dbd-7d1a3076a875/"
    "episode-guide"
)

OUTPUT = Path("news.json")
ESTIMATE_FILE = Path("estimate.json")
PREEMPTED_FILE = Path("preempted-editions.json")

LABELS = [
    "01 / LEAD STORY",
    "02 / SECOND STORY",
    "03 / THIRD STORY"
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
        str(value),
        "html.parser"
    ).get_text(" ", strip=True).strip()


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

def valid_image_url(url):
    if not url:
        return False

    if url.startswith("//"):
        url = "https:" + url

    try:
        parsed = urlparse(url)
        path = parsed.path.lower()
        generic_markers = (
            "abc_news_default",
            "default_2000x2000",
            "placeholder",
            "default-image",
            "no-image",
            "weekday_headlines",
            "headlines_hpmain"
        )
        return (
            parsed.scheme in ("http", "https")
            and bool(parsed.netloc)
            and not any(
                blocked in path
                for blocked in (".svg", "logo", "avatar", "icon")
            )
            and not any(marker in path for marker in generic_markers)
        )
    except Exception:
        return False


def normalize(value):
    value = str(value or "").lower()
    value = re.sub(r"[^a-z0-9 ]", " ", value)

    return re.sub(r"\s+", " ", value).strip()


# ============================================
# ARTICLE IMAGE EXTRACTION
# ============================================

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
        response = session.get(
            article_url,
            timeout=20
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

            image = element.get(
                "content",
                ""
            ).strip()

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

            image = urljoin(article_url, image)

            if valid_image_url(image):
                return image

    except Exception as error:
        print("Image extraction failed:", error)

    return ""


GENERIC_DESCRIPTIONS = {
    "a leading story featured on world news tonight.",
    "read the latest reporting from abc news."
}

def usable_description(value):
    return bool(value and len(value.strip()) >= 35
                and value.strip().lower() not in GENERIC_DESCRIPTIONS)


def article_description(url):
    """Read the linked article's own summary, never invent a summary."""
    if not url:
        return ""
    try:
        response = session.get(url, timeout=15)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")
        for attrs in (
            {"property": "og:description"},
            {"name": "description"},
            {"name": "twitter:description"},
        ):
            tag = soup.find("meta", attrs=attrs)
            value = clean_text(tag.get("content", "")) if tag else ""
            if usable_description(value):
                return value
    except Exception as error:
        print("Article description unavailable:", error)
    return ""


def get_story_image(article_url, rss_image=""):
    # A generic ABC placeholder is not a story photograph. Prefer a
    # story-specific article image, then a story-specific feed image.
    image = extract_article_image(article_url)
    if valid_image_url(image):
        return image
    if valid_image_url(rss_image):
        return rss_image
    return ""


def enrich_story_metadata():
    """Repair descriptions, images and impact notes without changing headlines or scores."""
    paths = (OUTPUT, ESTIMATE_FILE, Path("edition-archive.json"))
    for path in paths:
        data = read_json(path)
        if not data:
            continue
        editions = data.get("editions", []) if path.name == "edition-archive.json" else [data]
        changed = False
        for edition in editions:
            for story in edition.get("stories", []):
                source = story.get("source", "")
                headline = story.get("headline", "")
                if not usable_description(story.get("description", "")) and valid_article(headline, "", source):
                    description = article_description(source)
                    if usable_description(description):
                        story["description"] = description
                        changed = True
                current_image = story.get("image", "")
                if not valid_image_url(current_image):
                    # Never leave a site-wide headlines image in place of a
                    # story photograph. Preempted estimates may display without
                    # a photo; confirmed broadcasts are blocked by validation.
                    if current_image:
                        story["image"] = ""
                        changed = True
                    if valid_article(headline, "", source):
                        image = extract_article_image(source)
                        if valid_image_url(image):
                            story["image"] = image
                            changed = True
                # Rebuild impact notes from this story's own headline and
                # description so a neighboring story's note cannot survive.
                why = build_why_it_matters(headline, story.get("description", ""))
                if why and story.get("why_it_matters") != why:
                    story["why_it_matters"] = why
                    changed = True
        if changed:
            save_json(path, data)


# ============================================
# ARTICLE VALIDATION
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

    if any(item in title for item in blocked_titles):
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


# ============================================
# GET ABC NEWS TOP STORIES
# ============================================

def parse_feed_date(value):
    if not value:
        return None

    try:
        parsed = parsedate_to_datetime(value)

        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)

        return parsed.astimezone(EASTERN)

    except (TypeError, ValueError, OverflowError):
        return None


def article_section(link):
    try:
        parts = [
            part.lower()
            for part in urlparse(link).path.split("/")
            if part
        ]

        if parts:
            return parts[0]

    except Exception:
        pass

    return "general"


def headline_tokens(title):
    return set(re.findall(r"[a-z0-9]+", normalize(title))) - {
        "the", "and", "for", "with", "from", "that", "says", "his", "her",
        "are", "was", "its", "has", "new", "us", "in", "to", "of"
    }


def story_similarity(a, b):
    # Shared distinctive words prevent unrelated stories with similar phrasing
    # from borrowing each other's pictures and descriptions.
    left, right = headline_tokens(a), headline_tokens(b)
    overlap = left & right
    if len(overlap) < 2:
        return 0.0
    return len(overlap) / max(1, min(len(left), len(right)))


def learned_feed_adjustments(target_date):
    """
    Learn which ABC feeds tend to surface the next broadcast's stories.

    Only confirmed, non-preempted broadcasts are training examples. Newer
    examples count more, and each candidate is matched at most once. Feed
    multipliers stay between 0.75x and 1.25x so a small archive cannot
    overpower live editorial signals.
    """
    archive = read_json(Path("edition-archive.json"))
    feed_seen, feed_hits = {}, {}
    total_seen = 0.0
    total_hits = 0.0

    for edition in archive.get("editions", []):
        if edition.get("edition_type") != "broadcast":
            continue
        if edition.get("broadcast_status") == "preempted":
            continue
        try:
            day = datetime.strptime(edition["date"], "%Y-%m-%d").date()
        except (KeyError, ValueError, TypeError):
            continue
        age = (target_date - day).days
        if age <= 0 or age > 45:
            continue

        actual = edition.get("stories", [])
        if len(actual) != 3:
            continue
        estimate = edition.get("estimate", {})
        audit = estimate.get("candidate_pool") or estimate.get("selection_audit", [])
        if not audit:
            continue

        weight = 1 / (1 + age / 10)
        used_actual = set()
        for candidate in audit:
            headline = candidate.get("headline", "")
            best_index, best_score = None, 0.0
            for index, story in enumerate(actual):
                if index in used_actual:
                    continue
                score = story_similarity(headline, story.get("headline", ""))
                if score > best_score:
                    best_index, best_score = index, score
            hit = best_index is not None and best_score >= 0.6
            if hit:
                used_actual.add(best_index)

            feeds = candidate.get("feeds", [])
            if not isinstance(feeds, list):
                continue
            for feed_name in set(feeds):
                feed_seen[feed_name] = feed_seen.get(feed_name, 0.0) + weight
                total_seen += weight
                if hit:
                    feed_hits[feed_name] = feed_hits.get(feed_name, 0.0) + weight
                    total_hits += weight

    if not total_seen:
        return {}

    baseline = (total_hits + 2.0) / (total_seen + 6.0)
    adjustments = {}
    for feed_name, seen in feed_seen.items():
        rate = (feed_hits.get(feed_name, 0.0) + 1.0) / (seen + 4.0)
        ratio = rate / max(baseline, 0.05)
        adjustments[feed_name] = max(0.75, min(1.25, ratio ** 0.35))
    return adjustments

def editorial_topic_key(headline, description=""):
    """Identify sustained geopolitical coverage without matching unrelated culture stories."""
    text = normalize((headline or "") + " " + (description or ""))
    cuba_places = (
        "cuba", "cuban", "havana", "guantanamo", "trinidad and tobago"
    )
    cuba_context = (
        "pentagon", "military", "intervention", "pressure", "diplomat",
        "diplomatic", "embassy", "navy", "warship", "troops", "sanction",
        "government", "base", "caribbean", "security", "withdraw"
    )
    if (any(term in text for term in cuba_places)
            and any(term in text for term in cuba_context)):
        return "cuba-us-relations"
    return ""


def _story_identity(story):
    source = story.get("source", "") if isinstance(story, dict) else ""
    if source:
        parsed = urlparse(source)
        path = re.sub(r"^/amp(?=/)", "", parsed.path.rstrip("/").lower())
        article_id = re.search(r"(?:^|&)id=([^&]+)", parsed.query)
        identity = parsed.netloc.lower().removeprefix("www.") + path
        return identity + ("#id=" + article_id.group(1) if article_id else "")
    return normalize(story.get("headline", ""))


def apply_topic_momentum(candidates, target_date):
    """Reward sustained coverage of a developing topic across distinct ABC articles."""
    evidence = {}
    candidate_topics = {}
    for candidate in candidates:
        topic = editorial_topic_key(candidate.get("headline", ""), candidate.get("description", ""))
        candidate_topics[id(candidate)] = topic
        if topic:
            identity = _story_identity(candidate)
            if identity:
                evidence.setdefault(topic, set()).add(identity)

    archive = read_json(Path("edition-archive.json"))
    cutoff = target_date - timedelta(days=10)
    for edition in archive.get("editions", []):
        try:
            edition_date = datetime.strptime(edition.get("date", ""), "%Y-%m-%d").date()
        except (TypeError, ValueError):
            continue
        if edition_date < cutoff or edition_date >= target_date:
            continue
        for story in edition.get("stories", []):
            topic = editorial_topic_key(story.get("headline", ""), story.get("description", ""))
            if topic:
                identity = _story_identity(story)
                if identity:
                    evidence.setdefault(topic, set()).add(identity)

    for candidate in candidates:
        topic = candidate_topics.get(id(candidate), "")
        count = len(evidence.get(topic, set())) if topic else 0
        bonus = min(3.2, max(0, count - 1) * 0.8) if topic else 0.0
        candidate["topic_group"] = topic
        candidate["topic_momentum_count"] = count
        candidate["topic_bonus"] = round(bonus, 3)
        candidate["score"] += bonus
        if bonus:
            print("Developing-topic boost:", candidate.get("headline", ""),
                  "| topic:", topic, "| distinct recent stories:", count,
                  "| bonus:", round(bonus, 3))


def freshness_weight(age_hours):
    """Give still-featured developing stories a longer, gradual eligibility window."""
    if age_hours is None:
        return 0.72
    if age_hours <= 18:
        return 1.00
    if age_hours <= 36:
        return 0.90
    if age_hours <= 60:
        return 0.76
    if age_hours <= 96:
        return 0.58
    if age_hours <= 168:
        return 0.42
    if age_hours <= 240:
        return 0.30
    return 0.0


def get_estimated_stories(target_date=None):
    """
    Rank a broader pool of ABC stories using multiple ABC editorial signals.

    The previous version selected the first three eligible Top Stories RSS
    entries. That treated a general website feed as if it were the evening
    broadcast rundown. This version combines Top Stories, Most Read, and
    relevant section feeds, rewards stories appearing in multiple feeds,
    and discounts older articles.
    """

    print("Building estimate from multiple ABC editorial feeds...")
    target_date = target_date or now_eastern().date()

    candidates = {}
    learned = learned_feed_adjustments(now_eastern().date())

    for feed in ESTIMATE_FEEDS:
        print("Checking feed:", feed["name"])

        try:
            response = session.get(
                feed["url"],
                timeout=25
            )
            response.raise_for_status()
            root = ET.fromstring(response.content)

        except Exception as error:
            print("Feed unavailable:", feed["name"], error)
            continue

        items = root.findall(".//item")

        for rank, item in enumerate(items):
            headline = clean_text(item.findtext("title"))
            description = clean_text(item.findtext("description"))
            link = clean_text(item.findtext("link"))

            if not valid_article(headline, description, link):
                continue

            parsed_link = urlparse(link)
            canonical = (
                parsed_link.netloc.lower().removeprefix("www.")
                + parsed_link.path.rstrip("/").lower()
            )

            if not canonical:
                canonical = normalize(headline)

            published_text = clean_text(item.findtext("pubDate"))
            published_at = parse_feed_date(published_text)

            # Ignore very old feed entries. A long-running story can still
            # qualify when ABC continues to feature it in current feeds.
            age_hours = None
            if published_at:
                age_hours = max(
                    0,
                    (now_eastern() - published_at).total_seconds() / 3600
                )

                # A story may remain editorially important beyond four days.
                # Keep it eligible for up to ten days when ABC still features it,
                # but progressively reduce its freshness contribution.
                if age_hours > 240:
                    continue

            freshness = freshness_weight(age_hours)

            # Feed position is a useful but imperfect prominence signal.
            position_score = 1 / (1 + (rank * 0.10))
            contribution = feed["weight"] * position_score * freshness * learned.get(feed["name"], 1.0)

            if canonical not in candidates:
                candidates[canonical] = {
                    "headline": headline,
                    "description": description,
                    "source": link,
                    "rss_image": extract_rss_image(item),
                    "section": article_section(link),
                    "published_at": (
                        published_at.isoformat()
                        if published_at else ""
                    ),
                    "score": 0.0,
                    "feeds": [],
                    "best_rank": rank
                }

            candidate = candidates[canonical]
            candidate["score"] += contribution

            if feed["name"] not in candidate["feeds"]:
                candidate["feeds"].append(feed["name"])

            candidate["best_rank"] = min(
                candidate["best_rank"],
                rank
            )

            # Keep the richest available description and image.
            if len(description) > len(candidate["description"]):
                candidate["description"] = description

            if not candidate["rss_image"]:
                candidate["rss_image"] = extract_rss_image(item)

    apply_topic_momentum(list(candidates.values()), target_date)

    if not candidates:
        raise RuntimeError(
            "No eligible stories were found in the ABC feeds. "
            "Existing edition will be preserved."
        )

    ranked = sorted(
        candidates.values(),
        key=lambda item: (
            item["score"],
            len(item["feeds"]),
            -item["best_rank"]
        ),
        reverse=True
    )

    # Greedy selection with a modest same-section penalty. This helps avoid
    # an estimate made up entirely of political or domestic stories when
    # ABC is also prominently featuring international or weather coverage.
    selected = []
    section_counts = {}
    topic_counts = {}
    selected_sources = set()
    selected_image_paths = set()

    # Verify each candidate's image before committing it to the estimate.
    # A missing or reused image should disqualify that candidate, not abort
    # the entire update when other eligible ABC stories remain.
    while ranked and len(selected) < 3:
        best_index = None
        best_adjusted = float("-inf")

        for index, candidate in enumerate(ranked):
            section = candidate["section"]
            topic = candidate.get("topic_group", "")
            section_penalty = 0.18 * section_counts.get(section, 0)
            topic_penalty = 0.70 * topic_counts.get(topic, 0) if topic else 0.0
            adjusted = candidate["score"] - section_penalty - topic_penalty

            if adjusted > best_adjusted:
                best_adjusted = adjusted
                best_index = index

        candidate = ranked.pop(best_index)
        source = candidate["source"]
        image = get_story_image(source, candidate.get("rss_image", ""))
        image_path = urlparse(image).path if valid_image_url(image) else ""

        if (not valid_image_url(image)
                or source in selected_sources
                or image_path in selected_image_paths):
            print(
                "Skipping estimate candidate without a distinct verified image:",
                candidate.get("headline", "")
            )
            continue

        candidate["verified_image"] = image
        selected.append(candidate)
        selected_sources.add(source)
        selected_image_paths.add(image_path)

        section = candidate["section"]
        section_counts[section] = section_counts.get(section, 0) + 1
        topic = candidate.get("topic_group", "")
        if topic:
            topic_counts[topic] = topic_counts.get(topic, 0) + 1

    if len(selected) != 3:
        raise RuntimeError(
            "ABC feeds did not provide three eligible stories. "
            "Existing edition will be preserved."
        )

    # Preserve a compact record of the full candidate pool. Once the
    # broadcast is confirmed, this becomes the training set for future runs.
    candidate_pool = [
        {
            "headline": candidate["headline"],
            "score": round(candidate["score"], 3),
            "topic_group": candidate.get("topic_group", ""),
            "topic_momentum_count": candidate.get("topic_momentum_count", 0),
            "topic_bonus": candidate.get("topic_bonus", 0.0),
            "feeds": candidate["feeds"],
            "section": candidate["section"],
            "best_rank": candidate["best_rank"],
            "published_at": candidate["published_at"]
        }
        for candidate in sorted(
            candidates.values(),
            key=lambda item: item["score"],
            reverse=True
        )[:40]
    ]

    stories = []
    audit = []
    for index, candidate in enumerate(selected):
        source = candidate["source"]
        headline = candidate["headline"]
        image = candidate["verified_image"]

        story_description = candidate["description"]
        if not usable_description(story_description):
            story_description = article_description(source)
        if not usable_description(story_description):
            raise RuntimeError(
                "ABC did not provide a usable story description for estimate: " + headline
            )
        stories.append({
            "category": LABELS[index],
            "headline": candidate["headline"],
            "description": story_description,
            "source": candidate["source"],
            "image": image,
            "why_it_matters": build_why_it_matters(
                candidate["headline"], story_description
            )
        })

        audit.append({
            "headline": candidate["headline"],
            "score": round(candidate["score"], 3),
            "feeds": candidate["feeds"],
            "section": candidate["section"],
            "published_at": candidate["published_at"]
        })

        print(
            "Selected:",
            candidate["headline"],
            "| score:",
            round(candidate["score"], 3),
            "| feeds:",
            ", ".join(candidate["feeds"])
        )

    return stories, audit, candidate_pool


# ============================================
# ESTIMATE VALIDATION
# ============================================

def estimate_is_valid(estimate, target_date):
    """
    A saved estimate is reusable only if it was created for this edition
    on the target date at or after 6:25 PM Eastern.

    This rejects stale same-day estimates created overnight or earlier
    in the day, while keeping the 6:25 PM estimate fixed during the
    five-minute broadcast checks.
    """

    if not isinstance(estimate, dict):
        return False

    if estimate.get("date") != target_date.isoformat():
        print("Saved estimate belongs to a different edition date.")
        return False

    estimated_at_text = estimate.get("estimated_at")

    if not estimated_at_text:
        print("Saved estimate has no creation timestamp.")
        return False

    try:
        estimated_at = datetime.fromisoformat(estimated_at_text)

        if estimated_at.tzinfo is None:
            print("Saved estimate timestamp has no timezone.")
            return False

        estimated_at = estimated_at.astimezone(EASTERN)

    except (TypeError, ValueError, OverflowError):
        print("Saved estimate timestamp is invalid.")
        return False

    if estimated_at.date() != target_date:
        print("Saved estimate was not created on the edition date.")
        return False

    edition_start = estimated_at.replace(
        hour=18,
        minute=25,
        second=0,
        microsecond=0
    )

    if estimated_at < edition_start:
        print(
            "Saved estimate predates 6:25 PM Eastern. "
            "A fresh estimate is required."
        )
        return False

    stories = estimate.get("stories", [])

    if not isinstance(stories, list) or len(stories) != 3:
        print("Saved estimate does not contain exactly three stories.")
        return False

    for story in stories:
        if not isinstance(story, dict):
            return False

        if not valid_article(
            story.get("headline", ""),
            story.get("description", ""),
            story.get("source", "")
        ):
            print("Saved estimate contains an invalid story.")
            return False

    return True


def get_or_create_estimate(target_date):

    # Recover the frozen estimate from a published edition before consulting
    # the rolling estimate file. Never regenerate a published prediction.
    published = read_json(OUTPUT)
    if published.get("date") == target_date.isoformat():
        frozen = published.get("estimate", {})
        if estimate_is_valid(frozen, target_date):
            return frozen
    archive = read_json(Path("edition-archive.json"))
    for edition in archive.get("editions", []):
        if edition.get("date") == target_date.isoformat():
            frozen = edition.get("estimate", {})
            if estimate_is_valid(frozen, target_date):
                return frozen

    estimate = read_json(ESTIMATE_FILE)

    if estimate_is_valid(estimate, target_date):

        print("Using saved estimate.")

        return estimate

    print("Creating a fresh estimate.")

    stories, selection_audit, candidate_pool = get_estimated_stories(target_date)

    estimate = {
        "date": target_date.isoformat(),
        "estimated_at": now_eastern().isoformat(),
        "prediction_method": "Multi-feed ABC editorial signal scoring",
        "selection_audit": selection_audit,
        "candidate_pool": candidate_pool,
        "stories": stories
    }

    save_json(
        ESTIMATE_FILE,
        estimate
    )

    return estimate


# ============================================
# ACTUAL WORLD NEWS TONIGHT HEADLINES
# ============================================

def parse_episode_headlines(page_text, target_date):
    """Extract three distinct headlines for the requested ABC episode."""
    pattern = (
        r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),"
        r"\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})\s+"
        r"(.*?)\s+TV-PG\b"
    )

    for match in re.finditer(pattern, page_text):
        try:
            episode_date = datetime.strptime(match.group(1), "%b %d, %Y").date()
        except ValueError:
            continue
        if episode_date != target_date:
            continue

        headlines = []
        seen = set()
        for part in match.group(2).split(";"):
            headline = clean_text(part).rstrip(".")
            key = re.sub(r"[^a-z0-9]+", " ", headline.lower()).strip()
            if len(headline) <= 12 or not key:
                continue
            if any(
                key == previous
                or difflib.SequenceMatcher(None, key, previous).ratio() >= 0.94
                for previous in seen
            ):
                continue
            seen.add(key)
            headlines.append(headline)

        if len(headlines) >= 3:
            return headlines[:3]

    return None


def merge_compound_headlines(headlines, video_titles):
    """Rejoin adjacent semicolon fragments when ABC lists them as one video title."""
    normalized_titles = {normalize(title) for title in video_titles if title}
    merged = []
    index = 0
    while index < len(headlines):
        if index + 1 < len(headlines):
            combined = headlines[index] + "; " + headlines[index + 1]
            if normalize(combined) in normalized_titles:
                merged.append(combined)
                index += 2
                continue
        merged.append(headlines[index])
        index += 1
    return merged


def youtube_broadcast_description(video_id):
    """Fetch the description and chapter list from an official ABC YouTube video."""
    url = "https://www.youtube.com/watch?v=" + video_id
    response = session.get(url, timeout=30)
    response.raise_for_status()
    match = re.search(
        r'"shortDescription"\s*:\s*"((?:\\.|[^"\\])*)"',
        response.text
    )
    if match:
        try:
            return json.loads('"' + match.group(1) + '"')
        except json.JSONDecodeError:
            pass
    soup = BeautifulSoup(response.text, "html.parser")
    tag = soup.find("meta", attrs={"name": "description"})
    return clean_text(tag.get("content", "")) if tag else ""


def parse_broadcast_chapters(description):
    """Return the first three distinct story segments from the full broadcast."""
    chapters = []
    pattern = re.compile(r"^\s*(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+?)\s*$")
    weather_terms = {
        "storm", "weather", "snow", "rain", "wind", "flood", "tornado",
        "blizzard", "travel", "forecast", "hurricane"
    }
    for line in (description or "").splitlines():
        match = pattern.match(line)
        if not match:
            continue
        headline = clean_text(match.group(2)).strip(" .")
        normalized = normalize(headline)
        if not headline or normalized in {"intro", "outro", "closing"}:
            continue
        if normalized.startswith(("made in america", "tracking santa")):
            continue

        tokens = set(normalized.split())
        duplicate = False
        for previous in chapters:
            previous_tokens = set(normalize(previous).split())
            if len(tokens & previous_tokens) >= 3:
                duplicate = True
                break
            # A forecast/update chapter can be a continuation of the same
            # weather event even when ABC words the chapter differently.
            if tokens & weather_terms and previous_tokens & weather_terms:
                duplicate = True
                break
            if difflib.SequenceMatcher(None, normalized, normalize(previous)).ratio() >= 0.58:
                duplicate = True
                break
        if duplicate:
            continue
        chapters.append(headline)
        if len(chapters) == 3:
            return chapters
    return chapters


def get_actual_episode(target_date):
    """Use ABC's official full-broadcast chapters, not its episode-guide promo list.

    The episode guide summarizes selected highlights and does not reliably list
    the first three stories in broadcast order. If the official full-broadcast
    upload or its chapter list is unavailable, keep the frozen estimate and retry.
    """
    print("Checking ABC's official full-broadcast upload...")
    feed_url = "https://www.youtube.com/feeds/videos.xml?channel_id=UCBi2mrWuNuyYy4gbM6fU18Q"
    try:
        response = session.get(feed_url, timeout=25)
        response.raise_for_status()
        root = ET.fromstring(response.content)
    except Exception as error:
        print("ABC full-broadcast feed unavailable:", error)
        return None, None

    atom = "{http://www.w3.org/2005/Atom}"
    yt = "{http://www.youtube.com/xml/schemas/2015}"
    for entry in root.findall(atom + "entry"):
        title = clean_text(entry.findtext(atom + "title", ""))
        video_id = clean_text(entry.findtext(yt + "videoId", ""))
        if "world news tonight" not in title.lower() or "full broadcast" not in title.lower():
            continue
        date_match = re.search(
            r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2}),\s*(\d{4})\b",
            title,
            re.IGNORECASE
        )
        if not date_match or not video_id:
            continue
        date_text = date_match.group(1).title().replace("Sept", "Sep") + " " + date_match.group(2) + ", " + date_match.group(3)
        try:
            video_date = datetime.strptime(date_text, "%b %d, %Y").date()
        except ValueError:
            continue
        if video_date != target_date:
            continue

        try:
            description = youtube_broadcast_description(video_id)
        except Exception as error:
            print("Official broadcast description unavailable:", error)
            return None, None
        headlines = parse_broadcast_chapters(description)
        if len(headlines) < 3:
            print("Official broadcast did not provide three distinct story chapters; preserving estimate.")
            return None, None
        print("Found three distinct story segments in ABC's full broadcast.")
        return headlines, "https://www.youtube.com/watch?v=" + video_id

    print("ABC has not published the official full broadcast for this edition yet.")
    return None, None

# ============================================
# ACCURACY COMPARISON
# ============================================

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
            best_score >= 0.40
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

    percentage = round(
        (matched / 3) * 100
    )

    return {
        "percentage": percentage,
        "matched": matched,
        "total": 3,
        "label": f"{percentage}% ACCURACY",
        "testing": False,
        "comparisons": comparisons
    }


# ============================================
# MATCH ACTUAL STORIES TO ESTIMATED IMAGES
# ============================================

def find_matching_estimate(headline, estimates):
    # Require distinctive shared terms, not just similar sentence structure.
    ranked = sorted(
        ((story_similarity(headline, s.get("headline", "")), s) for s in estimates),
        key=lambda pair: pair[0], reverse=True
    )
    if not ranked or ranked[0][0] < 0.75:
        return None
    if len(ranked) > 1 and ranked[0][0] - ranked[1][0] < 0.20:
        return None
    return ranked[0][1]


def verified_story_image(headline, source, candidate):
    """Use an image only when its source page identifies the same story."""
    if not candidate or not source or not valid_image_url(candidate):
        return ""
    try:
        response = session.get(source, timeout=20)
        response.raise_for_status()
        soup = BeautifulSoup(response.text, "html.parser")
        tag = soup.find("meta", property="og:title")
        title = tag.get("content", "") if tag else ""
        if not title and soup.title:
            title = soup.title.get_text(" ", strip=True)
        if story_similarity(headline, title) < 0.60:
            return ""
        # Require the image to be explicitly attached to this source page.
        for attrs in ({"property": "og:image"}, {"property": "og:image:secure_url"},
                      {"name": "twitter:image"}, {"name": "twitter:image:src"}):
            meta = soup.find("meta", attrs=attrs)
            if meta and meta.get("content"):
                image = urljoin(response.url, meta["content"])
                if urlparse(image).path == urlparse(candidate).path:
                    return candidate
        return ""
    except Exception as error:
        print("Image verification failed:", error)
        return ""


def unique_story_images(stories):
    """Never show the same image for two different headlines."""
    seen = set()
    for story in stories:
        image = story.get("image", "")
        key = urlparse(image).path if image else ""
        if key and key in seen:
            story["image"] = ""
        elif key:
            seen.add(key)


# ============================================
# BROADCAST PROTECTION
# ============================================

def existing_broadcast(target_date):

    existing = read_json(OUTPUT)

    return (
        existing.get("date") == target_date.isoformat()
        and existing.get("edition_type") == "broadcast"
        and len(existing.get("stories", [])) == 3
    )


# ============================================
# BROADCAST PREEMPTION
# ============================================

def get_preemption(target_date):
    """Return a confirmed preemption entry for the requested date."""

    config = read_json(PREEMPTED_FILE)
    editions = config.get("editions", [])

    if not isinstance(editions, list):
        return None

    target_text = target_date.isoformat()

    for entry in editions:

        if not isinstance(entry, dict):
            continue

        if (
            entry.get("date") == target_text
            and entry.get("confirmed") is True
        ):
            return entry

    return None


def publish_preempted(target_date, preemption):
    """Publish the original estimate with accuracy explicitly not scored."""

    if existing_broadcast(target_date):
        print(
            "A confirmed broadcast already exists; "
            "preemption will not replace it."
        )
        return False

    current = read_json(OUTPUT)

    if (
        current.get("date") == target_date.isoformat()
        and current.get("broadcast_status") == "preempted"
    ):
        print("This preempted edition is already published.")
        return True

    estimate = read_json(ESTIMATE_FILE)

    if estimate.get("date") != target_date.isoformat():
        estimate = {}

    stories = estimate.get("stories", [])

    # If estimate.json is unavailable, preserve the same-date estimate
    # already displayed on the website rather than inventing new stories.
    if not isinstance(stories, list) or len(stories) != 3:

        if (
            current.get("date") == target_date.isoformat()
            and current.get("edition_type") == "estimate"
            and isinstance(current.get("stories"), list)
            and len(current.get("stories")) == 3
        ):
            stories = current["stories"]

            estimate = {
                "date": target_date.isoformat(),
                "stories": stories
            }

        else:
            print(
                "Cannot finalize preemption: "
                "no saved three-story estimate was found."
            )
            print("Existing website data preserved.")
            return False

    now = now_eastern()

    reason = clean_text(
        preemption.get(
            "reason",
            "ABC World News Tonight did not air."
        )
    )

    display_date = target_date.strftime("%A, %B %d, %Y")

    data = {
        "date": target_date.isoformat(),
        "display_date": display_date,
        "edition_type": "estimate",
        "edition_label": (
            "ABC NEWS TOP STORIES — BROADCAST PREEMPTED"
        ),
        "updated_at": now.astimezone(timezone.utc).isoformat(),
        "broadcast_status": "preempted",
        "broadcast_note": (
            "No World News Tonight broadcast aired. "
            "Accuracy was not scored."
        ),
        "preemption_reason": reason,
        "stories": stories,
        "estimate": estimate,
        "accuracy": {
            "percentage": None,
            "matched": 0,
            "total": 3,
            "label": "NOT SCORED — BROADCAST PREEMPTED",
            "testing": False,
            "comparisons": []
        }
    }

    save_json(OUTPUT, data)

    print(
        "Confirmed preemption published for:",
        target_date.isoformat()
    )
    print("Original three estimate stories preserved.")
    print("Accuracy status: NOT SCORED — BROADCAST PREEMPTED")

    return True


# ============================================
# PUBLISH ESTIMATE
# ============================================

def publish_estimate(estimate):

    if existing_broadcast(
        datetime.strptime(
            estimate["date"],
            "%Y-%m-%d"
        ).date()
    ):
        print("Confirmed broadcast protected. Estimate not published.")
        return

    now = now_eastern()

    existing = read_json(OUTPUT)

    if (
        existing.get("date") == estimate["date"]
        and existing.get("broadcast_status") == "preempted"
    ):
        print("This edition was confirmed as preempted. Estimate preserved.")
        return

    same_estimate = (
        existing.get("date") == estimate["date"]
        and existing.get("edition_type") == "estimate"
        and existing.get("stories") == estimate["stories"]
        and existing.get("broadcast_status") != "preempted"
    )

    unique_story_images(estimate["stories"])

    data = {
        "date": estimate["date"],
        "display_date": datetime.strptime(
            estimate["date"],
            "%Y-%m-%d"
        ).strftime("%A, %B %d, %Y"),
        "edition_type": "estimate",
        "edition_label": "ABC NEWS TOP STORIES",
        "updated_at": (
            existing.get("updated_at")
            if same_estimate and existing.get("updated_at")
            else now.astimezone(timezone.utc).isoformat()
        ),
        "stories": estimate["stories"],
        "accuracy": {
            "percentage": None,
            "matched": 0,
            "total": 3,
            "label": "AWAITING BROADCAST",
            "testing": False,
            "comparisons": []
        }
    }

    if data != existing:
        save_json(OUTPUT, data)
        print("Published or refreshed the three-story estimate.")
    else:
        print("Estimate is unchanged. No data file write needed.")


def find_abc_story_page(headline, excluded_sources=None, excluded_images=None):
    """Resolve a headline to a distinct ABC page and an image unique to this edition."""
    excluded_sources = set(excluded_sources or ())
    excluded_images = set(excluded_images or ())

    # ABC's video landing page sometimes omits usable article metadata in its
    # HTML response even though the linked video page is fully published.
    # Keep this verified fallback for the Dec. 23 broadcast video.
    verified_fallbacks = {
        "criticizes bipartisan bill to control ai chip exports": (
            "https://abcnews.com/video/139156545/",
            "Pres. Trump suggested that he is not on board with a bipartisan export control bill for AI chips. Trump said it could spark a trade war with China.",
            "https://i.abcnewsfe.com/a/3e4da4b8-4509-442d-af0e-1d8034c06ca6/261223_wn_portnoy_hpMain_16x9.jpg?w=992",
        )
    }
    normalized_headline = normalize(headline)
    for verified_headline, metadata in verified_fallbacks.items():
        source, description, image = metadata
        if (verified_headline in normalized_headline
                and source not in excluded_sources
                and urlparse(image).path not in excluded_images):
            return source, description, image

    def specific_page_match(left_text, right_text):
        left_tokens = headline_tokens(left_text)
        right_tokens = headline_tokens(right_text)
        shared = len(left_tokens & right_tokens)
        return (
            shared >= 3
            and shared / max(1, len(left_tokens), len(right_tokens)) >= 0.50
        )

    pages = (
        "https://abcnews.com/video",
        "https://abcnews.com/world-news-tonight-with-david-muir",
    )
    candidates = []
    for page_url in pages:
        try:
            response = session.get(page_url, timeout=25)
            response.raise_for_status()
            soup = BeautifulSoup(response.text, "html.parser")
            for link in soup.find_all("a", href=True):
                label = clean_text(link.get_text(" ", strip=True))
                href = urljoin(response.url, link["href"])
                parsed = urlparse(href)
                if parsed.hostname not in ("abcnews.com", "www.abcnews.com"):
                    continue
                if specific_page_match(headline, label) and href not in excluded_sources:
                    score = len(headline_tokens(headline) & headline_tokens(label)) / max(
                        1, len(headline_tokens(headline)), len(headline_tokens(label))
                    )
                    candidates.append((score, href))
        except Exception as error:
            print("ABC story lookup failed:", page_url, error)

    seen = set()
    for score, href in sorted(candidates, reverse=True):
        if href in seen:
            continue
        seen.add(href)
        try:
            response = session.get(href, timeout=20)
            response.raise_for_status()
            soup = BeautifulSoup(response.text, "html.parser")
            title_tag = soup.find("meta", property="og:title")
            page_title = clean_text(title_tag.get("content", "")) if title_tag else ""
            if not page_title and soup.title:
                page_title = clean_text(soup.title.get_text(" ", strip=True))
            if not specific_page_match(headline, page_title):
                continue
            source = response.url
            description = article_description(source)
            image = extract_article_image(source)
            image_key = urlparse(image).path if image else ""
            if (usable_description(description) and valid_image_url(image)
                    and image_key not in excluded_images):
                return source, description, image
        except Exception as error:
            print("ABC candidate rejected:", href, error)
    return "", "", ""


def build_why_it_matters(headline, description):
    """Create a restrained impact note from the confirmed story topic."""
    text = (headline + " " + description).lower()
    # Handle the story's primary event before incidental words such as
    # "travel" in a background sentence can select an unrelated template.
    if any(term in text for term in ("pleads guilty", "guilty", "fraud", "tax", "misused", "charitable funds")):
        return "The case raises questions about accountability and oversight, and about how the affected funds or institutions can be protected."
    if any(term in text for term in ("dies", "died", "death", "dead at")):
        return "The story marks the loss of a prominent figure and brings renewed attention to the person's work and lasting public legacy."
    if any(term in text for term in ("stampede", "crowd", "crush", "emergency", "disaster", "killed", "deadly", "stabbing", "shooting", "collapse")):
        return "The incident raises questions about public safety, emergency response and the conditions that led to the harm. Investigators' findings and any changes to safety practices will be important next steps."
    if any(term in text for term in ("storm", "snow", "ice", "weather", "wind", "travel")):
        return "The conditions could affect travel, public safety and daily plans. Forecasts and local advisories will matter as the system develops."
    if any(term in text for term in ("election", "judge", "court", "ruling", "lawsuit")):
        return "The outcome could affect the people and institutions involved, while setting up the next steps in the legal or political process."
    if any(term in text for term in ("war", "strike", "military", "troops", "iran", "ukraine")):
        return "The development could shape regional security and the decisions facing governments and civilians in the area."
    if any(term in text for term in ("president", "administration", "congress", "senate", "federal", "policy")):
        return "The decision could have consequences beyond the immediate announcement, affecting public policy and the people subject to it."
    if any(term in text for term in ("cuba", "diplomat", "diplomatic", "embassy", "regional tension")):
        return "The development could reshape diplomatic relations and regional stability. Statements from the governments involved, any changes in diplomatic staffing and further policy decisions will help show whether tensions are easing or escalating."
    if any(term in text for term in ("stampede", "crowd", "crush", "emergency", "disaster", "killed", "deadly")):
        return "The incident raises questions about public safety, emergency response and the conditions that led to the harm. Investigators' findings and any changes to safety practices will be important next steps."
    if any(term in text for term in ("king charles", "royal family", "prince", "princess", "celebrity", "actor", "artist", "music")):
        return "The event draws attention to a prominent public figure and the institution or cultural legacy surrounding them. Its broader significance is primarily public and cultural rather than a change in government policy."
    if any(term in text for term in ("police", "shooting", "crime", "arrest", "charged", "investigation")):
        return "The case has implications for public safety and accountability. Investigators' findings, court proceedings and any official response will determine what is established and what happens next."
    return "The broader impact will depend on what the reporting establishes and how the people and institutions involved respond. Follow-up reporting and confirmed developments will clarify the consequences."


# ============================================
# PUBLISH ACTUAL BROADCAST
# ============================================

def publish_actual(estimate, actuals, episode_url):

    now = now_eastern()
    accuracy = compare_headlines(estimate["stories"], actuals)
    stories = []
    used_sources = set()
    used_image_paths = set()

    for index, headline in enumerate(actuals[:3]):
        matching_story = find_matching_estimate(headline, estimate["stories"])
        source, description, image = find_abc_story_page(headline)

        # A broad ABC landing page can match more than one headline. If its
        # image/source has already been assigned, resolve this headline again
        # while excluding earlier stories instead of publishing a duplicate.
        image_path = urlparse(image).path if image else ""
        if source in used_sources or image_path in used_image_paths:
            source, description, image = find_abc_story_page(
                headline, used_sources, used_image_paths
            )
            image_path = urlparse(image).path if image else ""

        # An estimated story may supply metadata only when its headline is a
        # strong match and its own source page independently verifies it.
        if not source and matching_story:
            candidate_source = matching_story.get("source", "")
            candidate_image = extract_article_image(candidate_source)
            if story_similarity(headline, matching_story.get("headline", "")) >= 0.75:
                verified = verified_story_image(headline, candidate_source, candidate_image)
                candidate_description = article_description(candidate_source)
                if verified and usable_description(candidate_description):
                    source, description, image = candidate_source, candidate_description, verified

        if not source or not usable_description(description) or not valid_image_url(image):
            raise RuntimeError(
                "Refusing to publish incomplete broadcast metadata for: " + headline
            )

        # Never copy an impact note from an estimate into a confirmed broadcast.
        # A headline match does not guarantee the note was generated from the
        # confirmed article's own reporting.
        why = build_why_it_matters(headline, description)

        image_path = urlparse(image).path
        if source in used_sources or image_path in used_image_paths:
            raise RuntimeError(
                "ABC returned no distinct verified image for broadcast story: " + headline
            )
        used_sources.add(source)
        used_image_paths.add(image_path)

        stories.append({
            "category": LABELS[index],
            "headline": headline,
            "description": description,
            "source": source,
            "image": image,
            "why_it_matters": why
        })

    unique_story_images(stories)
    if any(not story.get("image") for story in stories):
        missing = [story["headline"] for story in stories if not story.get("image")]
        raise RuntimeError(
            "Refusing to publish broadcast with missing or duplicate story images: "
            + " | ".join(missing)
        )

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
    print("Actual broadcast published with verified story metadata.")
    print("Accuracy:", accuracy["percentage"], "%")


def try_publish_actual(estimate, actuals, episode_url):
    """Publish only when all broadcast metadata is verified; otherwise retry later."""
    try:
        publish_actual(estimate, actuals, episode_url)
        return True
    except RuntimeError as error:
        print(
            "ABC returned three headlines, but verified story metadata is incomplete. "
            "Keeping the existing estimate; the next scheduled check will retry:",
            error
        )
        return False


# ============================================
# MAIN SCHEDULE
# ============================================

# Keep scheduled and manually recovered runs on the same edition safeguards.
# Broadcast image assignments are unique per confirmed story.

def scheduled_hour_field():

    schedule = os.environ.get(
        "FIRST_THREE_SCHEDULE",
        ""
    ).strip()

    if not schedule:
        return ""

    fields = schedule.split()

    if len(fields) != 5:
        return ""

    return fields[1]


def in_edition_window(now):

    # Scheduled runs use their intended cron window, even if GitHub
    # starts a queued run after its nominal time.
    scheduled_hour = scheduled_hour_field()

    if scheduled_hour:
        return scheduled_hour in ("18", "19-23", "0-1", "2")

    if now.hour < 2 or now.hour == 2:
        return True

    if now.hour > 18:
        return True

    if now.hour == 18 and now.minute >= 25:
        return True

    return False


def recover_previous_broadcast():
    """Retry a missed broadcast without creating or replacing a newer edition."""
    now = now_eastern()
    if now.hour >= 18:
        print("Recovery skipped: today's edition window is approaching.")
        return
    target = now.date() - timedelta(days=1)
    current = read_json(OUTPUT)
    if current.get("date") != target.isoformat():
        print("Recovery skipped: the displayed edition is not yesterday's.")
        return
    if existing_broadcast(target) or current.get("broadcast_status") == "preempted":
        print("Previous edition is already finalized.")
        return
    estimate = current.get("estimate", {})
    if not estimate_is_valid(estimate, target):
        estimate = read_json(ESTIMATE_FILE)
    if not estimate_is_valid(estimate, target):
        print("Recovery skipped: no valid frozen estimate.")
        return
    preemption = get_preemption(target)
    if preemption:
        publish_preempted(target, preemption)
        return
    actuals, episode_url = get_actual_episode(target)
    if actuals and len(actuals) >= 3:
        if not try_publish_actual(estimate, actuals, episode_url):
            print("Previous broadcast metadata is incomplete; preserving the estimate.")
    else:
        print("Previous broadcast still unavailable; preserving the estimate.")


def repair_verified_metadata():
    # Repair verified article metadata without changing the broadcast or prediction.
    # These links were matched to ABC's December 21 episode, not inferred from
    # a weak similarity score.
    if read_json(OUTPUT).get("date") == "2026-12-21":
        current = read_json(OUTPUT)
        if current.get("date") == "2026-12-21" and current.get("edition_type") == "broadcast":
            repairs = {
                "JonBenét Ramsey's family marks 30 years since daughter's murder": {
                    "source": "https://abcnews.com/GMA/News/jonbent-ramseys-family-30-years-after-murder-fight/story?id=139082660",
                    "description": "The Ramsey family is marking three decades since JonBenét's murder, saying advances in forensic science give them hope that the unsolved case can be resolved.",
                    "why_it_matters": "The case remains unsolved three decades later. Advances in DNA analysis may offer investigators new ways to examine evidence and pursue leads."
                },
                "Tributes pour in for Frankie Valli": {
                    "source": "https://abcnews.com/video/139105610/",
                    "description": "Tributes recognize Frankie Valli's musical legacy, including his distinctive voice and his work with the Four Seasons.",
                    "why_it_matters": "Valli's work with the Four Seasons and as a solo performer helped shape American popular music."
                }
            }
            changed = False
            for story in current.get("stories", []):
                patch = repairs.get(story.get("headline"))
                if patch:
                    for key, value in patch.items():
                        if story.get(key) != value:
                            story[key] = value
                            changed = True
                    if not story.get("image"):
                        image = extract_article_image(patch["source"])
                        if valid_image_url(image):
                            story["image"] = image
                            changed = True
            if changed:
                save_json(OUTPUT, current)


def main():
    repair_verified_metadata()

    if scheduled_hour_field() in ("8", "12"):
        recover_previous_broadcast()
        return
    enrich_story_metadata()
    now = now_eastern()

    # Finalize a known previous-day preemption before the daytime guard.
    # Push-triggered/manual runs have no cron-hour hint, so this recovery
    # must not depend on a scheduled event.
    if now.hour < 18:
        previous_date = now.date() - timedelta(days=1)
        previous_preemption = get_preemption(previous_date)
        current = read_json(OUTPUT)
        if (previous_preemption
                and current.get("date") == previous_date.isoformat()
                and current.get("broadcast_status") != "preempted"):
            print("Finalizing confirmed preemption for previous edition.")
            publish_preempted(previous_date, previous_preemption)
            return

    target_date = now.date()

    # Scheduled checks in the overnight hours belong to the previous
    # evening, even when GitHub starts the job after 2:00 AM.
    scheduled_hour = scheduled_hour_field()

    if scheduled_hour in ("0-1", "2"):
        target_date -= timedelta(days=1)
    elif not scheduled_hour and now.hour <= 2:
        target_date -= timedelta(days=1)

    # A queued, manual, or misclassified run must never create an edition
    # for today before 6:25 PM Eastern. Overnight checks belong to yesterday.
    today_start = now.replace(hour=18, minute=25, second=0, microsecond=0)
    if target_date == now.date() and now < today_start:
        print("Before 6:25 PM Eastern. Today's estimate is not due.")
        return

    print("Eastern time:", now.isoformat())
    print("Edition date:", target_date.isoformat())

    # A confirmed preemption from yesterday must still be finalized
    # on the following morning. Do this only before today's 6:25 PM
    # edition begins.
    #
    # Once published, news.json records the preempted date, preventing
    # repeated processing. The archive step runs immediately afterward.
    is_overnight_run = (
        scheduled_hour in ("0-1", "2")
        or (
            not scheduled_hour
            and now.hour >= 2
            and not (
                now.hour > 18
                or (now.hour == 18 and now.minute >= 25)
            )
        )
    )

    if is_overnight_run:

        previous_date = now.date() - timedelta(days=1)

        previous_preemption = get_preemption(previous_date)

        if previous_preemption:

            current = read_json(OUTPUT)

            already_done = (
                current.get("date") == previous_date.isoformat()
                and current.get("broadcast_status") == "preempted"
            )

            if not already_done:

                print(
                    "Confirmed broadcast preemption found "
                    "for previous edition."
                )

                publish_preempted(
                    previous_date,
                    previous_preemption
                )

                return

            print(
                "Previous day's preemption is already published; "
                "continuing normally."
            )

            # At the 2:00 AM final-check boundary, a preempted edition
            # is already finalized and must not be processed a second time.
            if target_date < now.date():
                return

    # A preemption for the active edition takes priority
    # over normal episode-guide polling.
    active_preemption = get_preemption(target_date)

    if active_preemption:

        print("Confirmed broadcast preemption found for active edition.")

        publish_preempted(
            target_date,
            active_preemption
        )

        return

    # Do not publish the edition before 6:25 PM.
    if not in_edition_window(now):

        print("Before edition time. Existing website preserved.")
        return

    # Deduplicate presentation images before preserving a confirmed edition.
    current = read_json(OUTPUT)
    if current.get("date") == target_date.isoformat():
        stories = current.get("stories", [])
        before = [story.get("image", "") for story in stories]
        if current.get("edition_type") == "broadcast":
            for story in stories:
                image = story.get("image", "")
                if image and not verified_story_image(story.get("headline", ""), story.get("source", ""), image):
                    story["image"] = ""
        unique_story_images(stories)
        if before != [story.get("image", "") for story in stories]:
            save_json(OUTPUT, current)

    # Never replace an already confirmed broadcast. However, keep enriching
    # missing article images from the confirmed ABC story URLs. This is safe:
    # it changes presentation metadata only, never the original prediction,
    # actual headlines, links, or accuracy score.
    if existing_broadcast(target_date):

        current = read_json(OUTPUT)
        images_changed = False

        for story in current.get("stories", []):
            if story.get("image"):
                continue

            article_url = story.get("source", "")
            if not valid_article(
                story.get("headline", ""),
                story.get("description", ""),
                article_url
            ):
                continue

            image = extract_article_image(article_url)

            if verified_story_image(story.get("headline", ""), article_url, image):
                story["image"] = image
                images_changed = True
                print("Added article image for:", story.get("headline", ""))

        if images_changed:
            save_json(OUTPUT, current)
            print("Saved missing images for the confirmed broadcast.")
        else:
            print("No additional verified article images were found.")

        print("Today's confirmed broadcast is preserved.")
        return

    try:

        estimate = get_or_create_estimate(target_date)

    except Exception as error:

        print("Unable to prepare estimate:", error)
        print("Existing website data preserved.")
        raise

    # Check the ABC episode guide on every scheduled run.
    try:

        actuals, episode_url = get_actual_episode(target_date)

    except Exception as error:

        print("ABC broadcast check failed:", error)

        actuals = None
        episode_url = None

    if actuals and len(actuals) >= 3:

        if try_publish_actual(estimate, actuals, episode_url):
            return

        # Incomplete metadata is an upstream publishing delay, not a reason
        # to fail the whole workflow or discard the last good estimate.
        publish_estimate(estimate)
        return

    # If no broadcast has been published, show the estimate.
    publish_estimate(estimate)


if __name__ == "__main__":
    main()
