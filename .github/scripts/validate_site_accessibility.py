#!/usr/bin/env python3
"""Lightweight structural accessibility checks for FIRST THREE public pages."""
from html.parser import HTMLParser
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
EXCLUDED = {"google7df397731c820387.html"}

class PageAudit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = 0
        self.h1 = 0
        self.images_missing_alt = 0
        self.iframes_missing_title = 0
        self.footer_scripts = 0
        self.html_lang = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html" and attrs.get("lang"):
            self.html_lang = True
        elif tag == "main":
            self.main += 1
        elif tag == "h1":
            self.h1 += 1
        elif tag == "img" and "alt" not in attrs:
            self.images_missing_alt += 1
        elif tag == "iframe" and not attrs.get("title"):
            self.iframes_missing_title += 1
        elif tag == "script" and "footer.js" in attrs.get("src", ""):
            self.footer_scripts += 1

def main():
    pages = sorted(p for p in ROOT.glob("*.html") if p.name not in EXCLUDED)
    failures = []
    for path in pages:
        audit = PageAudit()
        audit.feed(path.read_text(encoding="utf-8"))
        if not audit.html_lang:
            failures.append(f"{path.name}: missing html lang")
        if audit.main != 1:
            failures.append(f"{path.name}: expected one main landmark, found {audit.main}")
        if audit.h1 < 1:
            failures.append(f"{path.name}: missing page-level h1")
        if audit.images_missing_alt:
            failures.append(f"{path.name}: {audit.images_missing_alt} image(s) missing alt text")
        if audit.iframes_missing_title:
            failures.append(f"{path.name}: {audit.iframes_missing_title} iframe(s) missing title")
        if audit.footer_scripts != 1:
            failures.append(f"{path.name}: expected footer.js exactly once, found {audit.footer_scripts}")

    for path in ("script.js", "story-tracker.html"):
        content = (ROOT / path).read_text(encoding="utf-8")
        if "img.alt" not in content and "image.alt" not in content:
            failures.append(f"{path}: dynamically rendered images must receive alt text")

    footer = (ROOT / "footer.js").read_text(encoding="utf-8")
    for required in ("ft-skip-link", "focus-visible", "prefers-reduced-motion"):
        if required not in footer:
            failures.append(f"footer.js: missing accessibility safeguard {required}")

    if failures:
        print("Accessibility structure validation failed:")
        for failure in failures:
            print(" -", failure)
        return 1

    print(f"Accessibility structure validation passed for {len(pages)} public HTML pages.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
