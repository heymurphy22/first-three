"""Regression tests for FIRST THREE story identity and broadcast safety."""
import importlib.util
import tempfile
import unittest
from unittest.mock import patch
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, ROOT / path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

tracker = load_module("first_three_tracker", ".github/scripts/update_story_tracker.py")
updater = load_module("first_three_updater", ".github/scripts/update_news.py")


class StoryDeduplicationTests(unittest.TestCase):
    def test_related_cuba_coverage_connects_to_same_developing_thread(self):
        first = {
            "headline": "Mounting US pressure on Cuban government",
            "description": "Pentagon officials review options involving Cuba.",
            "last_seen_date": "2026-12-20"
        }
        second = {
            "headline": "Trinidad and Tobago pulls diplomats from Cuba amid fears of US military intervention",
            "description": "The diplomatic move follows rising regional tension.",
            "last_seen_date": "2026-12-25"
        }
        self.assertEqual(tracker.story_series(first), "cuba-us-relations")
        self.assertTrue(tracker.same_story_topic(first, second))

    def test_unrelated_cuba_culture_story_does_not_join_policy_thread(self):
        policy = {"headline": "US military pressure on Cuba", "last_seen_date": "2026-12-20"}
        culture = {"headline": "Cuban musicians celebrate holiday concert", "last_seen_date": "2026-12-21"}
        self.assertFalse(tracker.same_story_topic(policy, culture))

    def test_episode_guide_is_not_a_story_identity(self):
        guide = "https://abc.com/show/example/episode-guide"
        self.assertEqual(tracker.canonical_url(guide), "")
        first = {"headline": "Storm threatens holiday travel", "source": guide}
        second = {"headline": "Cuba faces mounting US pressure", "source": guide}
        self.assertFalse(tracker.same_story_topic(first, second))

    def test_exact_headline_without_topic_tokens_can_be_found(self):
        first = {"headline": "The latest news", "source": ""}
        second = {"headline": "The latest news", "source": ""}
        self.assertIs(tracker.find_existing_story(first, [second]), second)

    def test_amp_and_canonical_abc_urls_share_identity(self):
        first = "https://abcnews.com/amp/International/example/story?id=139050930"
        second = "https://abcnews.com/International/example/story?id=139050930"
        self.assertEqual(tracker.canonical_url(first), tracker.canonical_url(second))

    def test_same_headline_with_changed_description_merges(self):
        first = {
            "headline": "Mounting US pressure on Cuban government",
            "description": "A leading story featured on World News Tonight.",
            "source": "https://abc.com/show/episode-guide",
            "last_seen_date": "2026-12-20",
            "timeline": [{"date": "2026-12-20", "edition_type": "broadcast"}]
        }
        second = {
            "headline": "Mounting US pressure on Cuban government",
            "description": "The administration is increasing pressure on Cuba as Pentagon officials review military options.",
            "source": "https://abcnews.com/International/example/story?id=139050930",
            "last_seen_date": "2026-12-20",
            "timeline": [{"date": "2026-12-20", "edition_type": "broadcast"}]
        }
        self.assertTrue(tracker.same_story_topic(first, second))
        merged, count = tracker.deduplicate_stories([first, second])
        self.assertEqual(count, 1)
        self.assertEqual(len(merged), 1)
        self.assertIn("abcnews.com", merged[0]["source"])
        self.assertEqual(len(merged[0]["timeline"]), 1)

    def test_different_topics_are_not_merged(self):
        first = {
            "headline": "Cuba announces new trade restrictions",
            "description": "Officials announced new import rules.",
            "source": "https://abcnews.com/story?id=111111111",
            "last_seen_date": "2026-12-20"
        }
        second = {
            "headline": "Cuba hurricane recovery effort expands",
            "description": "Emergency crews are repairing homes after severe weather.",
            "source": "https://abcnews.com/story?id=222222222",
            "last_seen_date": "2026-12-20"
        }
        self.assertFalse(tracker.same_story_topic(first, second))

    def test_missing_source_urls_do_not_create_false_exact_match(self):
        first = {"headline": "Local school board approves new budget plan", "source": ""}
        second = {"headline": "City council debates downtown parking changes", "source": ""}
        self.assertFalse(tracker.find_existing_story(first, [second]))

    def test_deduplication_is_idempotent(self):
        story = {
            "headline": "Massive storm threatens holiday travel",
            "description": "A major storm threatens travel.",
            "source": "https://abcnews.com/story?id=139063380",
            "last_seen_date": "2026-12-20",
            "timeline": [{"date": "2026-12-20", "edition_type": "broadcast"}]
        }
        once, first_count = tracker.deduplicate_stories([dict(story), dict(story)])
        twice, second_count = tracker.deduplicate_stories(once)
        self.assertEqual(first_count, 1)
        self.assertEqual(second_count, 0)
        self.assertEqual(len(twice), 1)


class BroadcastPipelineTests(unittest.TestCase):
    def test_generic_abc_placeholder_is_not_a_valid_story_image(self):
        self.assertFalse(updater.valid_image_url(
            "https://s.abcnews.com/images/US/abc_news_default_2000x2000_update_16x9_992.jpg"
        ))

    def test_still_featured_developing_stories_remain_eligible_for_ten_days(self):
        self.assertEqual(updater.freshness_weight(120), 0.42)
        self.assertEqual(updater.freshness_weight(200), 0.30)
        self.assertEqual(updater.freshness_weight(241), 0.0)

    def test_cuba_geopolitical_coverage_is_recognized_as_one_topic(self):
        self.assertEqual(updater.editorial_topic_key(
            "US Navy warship spotted near Cuba",
            "The Pentagon said the US is conducting training events."
        ), "cuba-us-relations")
        self.assertEqual(updater.editorial_topic_key(
            "Trinidad and Tobago pulls diplomats from Cuba",
            "The country is withdrawing diplomatic personnel from Havana."
        ), "cuba-us-relations")

    def test_cuban_cultural_story_is_not_counted_as_geopolitical_momentum(self):
        self.assertEqual(updater.editorial_topic_key(
            "Cuban musicians celebrate holiday concert",
            "Artists perform traditional music in Havana."
        ), "")

    def test_repeated_cuba_coverage_adds_a_capped_ranking_bonus(self):
        from datetime import date
        candidates = [{
            "headline": "US Navy warship spotted near Cuba",
            "description": "The Pentagon said the US is conducting training events.",
            "source": "https://abcnews.com/International/warship-cuba/story?id=1",
            "score": 2.0
        }]
        archive = {"editions": [
            {"date": "2026-12-25", "stories": [{
                "headline": "Trinidad and Tobago pulls diplomats from Cuba",
                "description": "Diplomats withdrawn amid fears of US military intervention.",
                "source": "https://abcnews.com/International/diplomats-cuba/story?id=2"
            }]},
            {"date": "2026-12-21", "stories": [{
                "headline": "Mounting US pressure on Cuban government",
                "description": "Pentagon officials review military options involving Cuba.",
                "source": "https://abcnews.com/International/pressure-cuba/story?id=3"
            }]}
        ]}
        with patch.object(updater, "read_json", return_value=archive):
            updater.apply_topic_momentum(candidates, date(2026, 12, 26))
        self.assertEqual(candidates[0]["topic_momentum_count"], 3)
        self.assertEqual(candidates[0]["topic_bonus"], 1.6)
        self.assertEqual(candidates[0]["score"], 3.6)

    def test_cuba_topic_momentum_bonus_is_capped(self):
        from datetime import date
        candidates = [{
            "headline": "US military pressure on Cuba",
            "description": "Diplomats and military officials discuss intervention.",
            "source": "https://abcnews.com/story?id=1",
            "score": 1.0
        }]
        archive_stories = [{
            "headline": f"US military developments involving Cuba {index}",
            "description": "Diplomatic pressure and military intervention.",
            "source": f"https://abcnews.com/story?id={index + 1}"
        } for index in range(1, 10)]
        archive = {"editions": [{"date": "2026-12-25", "stories": archive_stories}]}
        with patch.object(updater, "read_json", return_value=archive):
            updater.apply_topic_momentum(candidates, date(2026, 12, 26))
        self.assertEqual(candidates[0]["topic_bonus"], 3.2)

    def test_why_it_matters_has_topic_specific_cuba_context(self):
        note = updater.build_why_it_matters(
            "Trinidad and Tobago pulls diplomats from Cuba amid fears of US intervention",
            "The country is withdrawing diplomatic personnel from Havana."
        )
        self.assertIn("diplomatic relations", note.lower())

    def test_parser_removes_repeated_headline_and_returns_three_unique(self):
        text = (
            "Sunday, Dec 20, 2026 "
            "Storm threatens travel; Storm threatens travel; "
            "Cuba pressure increases; Israeli protests turn violent TV-PG"
        )
        parsed = updater.parse_episode_headlines(text, date(2026, 12, 20))
        self.assertEqual(len(parsed), 3)
        self.assertEqual(len({item.lower() for item in parsed}), 3)

    def test_parser_rejects_near_duplicate_headline_variants(self):
        text = (
            "Sunday, Dec 20, 2026 "
            "Storm threatens holiday travel; Storm threatens holiday travel!; "
            "Cuba pressure increases; Israeli protests turn violent TV-PG"
        )
        parsed = updater.parse_episode_headlines(text, date(2026, 12, 20))
        self.assertEqual(len(parsed), 3)

    def test_parser_rejects_episode_with_fewer_than_three_unique_stories(self):
        text = (
            "Sunday, Dec 20, 2026 "
            "Storm threatens travel; Storm threatens travel; "
            "Cuba pressure increases TV-PG"
        )
        self.assertIsNone(updater.parse_episode_headlines(text, date(2026, 12, 20)))

    def test_full_broadcast_chapters_skip_follow_up_on_same_weather_story(self):
        description = """
00:00 Intro
02:16 Coast-to-coast storm system snarls Christmas week travel
04:46 Tracking the cross-country storm hitting the East Coast on Christmas Eve
05:43 U.S. Marines to be sent to Guantanamo, sources say
06:25 OpenAI: Rogue agents traded messages and hosted "wedding"
08:30 Killer who fatally shot 10 Black people in Buffalo supermarket guilty of hate crimes
"""
        self.assertEqual(
            updater.parse_broadcast_chapters(description),
            [
                "Coast-to-coast storm system snarls Christmas week travel",
                "U.S. Marines to be sent to Guantanamo, sources say",
                "OpenAI: Rogue agents traded messages and hosted \"wedding\""
            ]
        )

    def test_full_broadcast_parser_does_not_count_weather_follow_up_as_new_story(self):
        self.assertEqual(
            updater.parse_broadcast_chapters(
                "00:00 Intro\n01:00 Major winter storm disrupts travel\n02:00 Follow-up forecast for the storm"
            ),
            ["Major winter storm disrupts travel"]
        )

    def test_parser_rejoins_semicolon_fragments_matching_one_abc_video_title(self):
        fragments = [
            "Trump signs massive farm bill",
            "criticizes bipartisan bill to control AI chip exports",
            "Winter storm disrupts holiday travel"
        ]
        merged = updater.merge_compound_headlines(
            fragments,
            ["Trump signs massive farm bill; criticizes bipartisan bill to control AI chip exports"]
        )
        self.assertEqual(len(merged), 2)
        self.assertEqual(
            merged[0],
            "Trump signs massive farm bill; criticizes bipartisan bill to control AI chip exports"
        )

    def test_accuracy_matching_recognizes_same_story_with_different_headline(self):
        estimates = [
            {"headline": "Hundreds of flights cancelled as Christmas Eve storm batters the East Coast"}
        ]
        actuals = ["Holiday storm disrupts Christmas Eve travel"]
        result = updater.compare_headlines(estimates, actuals)
        self.assertEqual(result["matched"], 1)
        self.assertTrue(result["comparisons"][0]["matched"])

    def test_tracker_does_not_merge_frankie_valli_with_cuba_due_to_description(self):
        cuba = {
            "headline": "Mounting US pressure on Cuban government",
            "description": "Pentagon officials review options related to Cuba.",
            "last_seen_date": "2026-12-20"
        }
        frankie = {
            "headline": "Tributes pour in for Frankie Valli",
            "description": "The main force of several hundred troops heading to Guantanamo Bay, Cuba, will be Marines.",
            "last_seen_date": "2026-12-21"
        }
        self.assertFalse(tracker.same_story_topic(cuba, frankie))

    def test_accuracy_matching_never_reuses_an_actual_story(self):
        estimates = [
            {"headline": "Storm threatens holiday travel"},
            {"headline": "Storm threatens travel before Christmas"},
            {"headline": "Cuba pressure increases"}
        ]
        actuals = [
            "Storm threatens travel before Christmas",
            "Cuba pressure increases",
            "Israeli protests turn violent"
        ]
        result = updater.compare_headlines(estimates, actuals)
        matches = [item["actual_match"] for item in result["comparisons"] if item["matched"]]
        self.assertEqual(len(matches), len(set(matches)))

    def test_actual_broadcast_is_published_with_three_stories_and_score(self):
        with tempfile.TemporaryDirectory() as directory:
            original_output = updater.OUTPUT
            updater.OUTPUT = Path(directory) / "news.json"
            try:
                estimate = {
                    "date": "2026-12-20",
                    "stories": [
                        {"headline": "Israeli protests turn violent", "description": "A sufficiently detailed estimate description for the first story.", "source": "https://abcnews.com/story?id=111111111", "image": ""},
                        {"headline": "Massive storm threatens holiday travel", "description": "A sufficiently detailed estimate description for the second story.", "source": "https://abcnews.com/story?id=222222222", "image": ""},
                        {"headline": "Mounting US pressure on Cuban government", "description": "A sufficiently detailed estimate description for the third story.", "source": "https://abcnews.com/story?id=333333333", "image": ""}
                    ]
                }
                actuals = [story["headline"] for story in estimate["stories"]]
                def fake_story_page(headline):
                    slug = updater.normalize(headline).replace(" ", "-")
                    return (
                        "https://abcnews.com/video/" + slug,
                        "ABC News reports the confirmed details of " + headline + " in this broadcast story.",
                        "https://images.example.com/" + slug + ".jpg"
                    )
                with patch.object(updater, "find_abc_story_page", side_effect=fake_story_page):
                    updater.publish_actual(estimate, actuals, "https://abc.com/world-news-tonight")
                published = updater.read_json(updater.OUTPUT)
                self.assertEqual(published["edition_type"], "broadcast")
                self.assertEqual(len(published["stories"]), 3)
                self.assertEqual(published["accuracy"]["matched"], 3)
                self.assertEqual(published["estimate"], estimate)
            finally:
                updater.OUTPUT = original_output

    def test_broadcast_retries_duplicate_image_with_exclusions(self):
        with tempfile.TemporaryDirectory() as directory:
            original_output = updater.OUTPUT
            updater.OUTPUT = Path(directory) / "news.json"
            try:
                estimate = {
                    "date": "2026-12-20",
                    "stories": [
                        {"headline": "First confirmed story"},
                        {"headline": "Second confirmed story"},
                        {"headline": "Third confirmed story"}
                    ]
                }
                calls = {}
                def fake_story_page(headline, excluded_sources=None, excluded_images=None):
                    calls[headline] = calls.get(headline, 0) + 1
                    slug = updater.normalize(headline).replace(" ", "-")
                    image = "https://images.example.com/" + slug + ".jpg"
                    if headline == "Second confirmed story" and not excluded_images:
                        image = "https://images.example.com/first-confirmed-story.jpg"
                    return (
                        "https://abcnews.com/video/" + slug,
                        "ABC News reports confirmed details about " + headline + " for viewers.",
                        image
                    )
                actuals = [story["headline"] for story in estimate["stories"]]
                with patch.object(updater, "find_abc_story_page", side_effect=fake_story_page):
                    updater.publish_actual(estimate, actuals, "https://abc.com/world-news-tonight")
                published = updater.read_json(updater.OUTPUT)
                images = [updater.urlparse(story["image"]).path for story in published["stories"]]
                self.assertEqual(len(images), len(set(images)))
                self.assertEqual(calls["Second confirmed story"], 2)
            finally:
                updater.OUTPUT = original_output

    def test_incomplete_broadcast_metadata_preserves_estimate_for_retry(self):
        estimate = {
            "date": "2026-12-20",
            "stories": [{"headline": "First"}, {"headline": "Second"}, {"headline": "Third"}]
        }
        with patch.object(
            updater,
            "publish_actual",
            side_effect=RuntimeError("missing verified image")
        ) as publish:
            result = updater.try_publish_actual(
                estimate,
                ["First", "Second", "Third"],
                "https://abcnews.com/world-news-tonight"
            )
        self.assertFalse(result)
        publish.assert_called_once()

    def test_estimate_cannot_replace_confirmed_broadcast(self):
        with tempfile.TemporaryDirectory() as directory:
            original_output = updater.OUTPUT
            updater.OUTPUT = Path(directory) / "news.json"
            try:
                confirmed = {
                    "date": "2026-12-20",
                    "edition_type": "broadcast",
                    "stories": [{"headline": "Confirmed"}] * 3
                }
                updater.save_json(updater.OUTPUT, confirmed)
                updater.publish_estimate({
                    "date": "2026-12-20",
                    "stories": [{"headline": "Estimate"}] * 3
                })
                self.assertEqual(updater.read_json(updater.OUTPUT), confirmed)
            finally:
                updater.OUTPUT = original_output


class RecoveryTests(unittest.TestCase):
    def test_recovery_never_overwrites_newer_edition(self):
        with patch.object(updater, "read_json", return_value={"date": "2099-01-01"}), \
             patch.object(updater, "get_actual_episode") as fetch:
            updater.recover_previous_broadcast()
            fetch.assert_not_called()

    def test_recovery_preserves_finalized_broadcast(self):
        from datetime import timedelta
        target = updater.now_eastern().date() - timedelta(days=1)
        current = {"date": target.isoformat(), "edition_type": "broadcast", "stories": [{}] * 3}
        with patch.object(updater, "read_json", return_value=current), \
             patch.object(updater, "get_actual_episode") as fetch:
            updater.recover_previous_broadcast()
            fetch.assert_not_called()

    def test_recovery_uses_frozen_estimate(self):
        from datetime import timedelta
        target = updater.now_eastern().date() - timedelta(days=1)
        estimate = {"date": target.isoformat(), "estimated_at": (updater.now_eastern() - timedelta(days=1)).replace(hour=19, minute=0).isoformat(), "stories": [
            {"headline":"First distinct broadcast story","description":"A report on the latest developments in the news.","source":"https://abcnews.go.com/US/story?id=10000001"}, {"headline":"Second distinct broadcast story","description":"A report on the latest developments in the news.","source":"https://abcnews.go.com/US/story?id=10000002"}, {"headline":"Third distinct broadcast story","description":"A report on the latest developments in the news.","source":"https://abcnews.go.com/US/story?id=10000003"}
        ]}
        current = {"date": target.isoformat(), "edition_type": "estimate", "estimate": estimate}
        with patch.object(updater, "now_eastern", return_value=updater.now_eastern().replace(hour=8)), \
             patch.object(updater, "read_json", return_value=current), \
             patch.object(updater, "get_preemption", return_value=None), \
             patch.object(updater, "get_actual_episode", return_value=(["A", "B", "C"], "https://abc.com/episode")), \
             patch.object(updater, "publish_actual") as publish:
            updater.recover_previous_broadcast()
            publish.assert_called_once_with(estimate, ["A", "B", "C"], "https://abc.com/episode")


if __name__ == "__main__":
    unittest.main()
