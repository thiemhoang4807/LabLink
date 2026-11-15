"""Preview the public UIT directory, using the app's bounded, SSRF-safe downloader."""
import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "apps" / "api"))
from bs4 import BeautifulSoup
from app.services.intelligence import CrawlError, _download_once, robots_allowed, validate_crawl_url

TARGET_URL = "https://khcn.uit.edu.vn/node/917"
CATALOGUE_PATH = ROOT / "apps" / "api" / "app" / "uit_labs.json"


def fetch_directory() -> str:
    current = TARGET_URL
    for _ in range(4):
        current, _ = validate_crawl_url(current)
        if not robots_allowed(current):
            raise CrawlError("robots.txt does not permit reading the directory")
        result = _download_once(current)
        if result.status in (301, 302, 303, 307, 308):
            if not result.location:
                raise CrawlError("Missing redirect location")
            current = urljoin(current, result.location)
            continue
        if result.status != 200 or "text/html" not in result.content_type:
            raise CrawlError("Directory must return a successful HTML response")
        return result.body
    raise CrawlError("Too many redirects")


def parse_directory(html: str, previous: dict) -> dict:
    groups = []
    existing = {g["id"]: g for g in previous.get("groups", [])}
    for row in BeautifulSoup(html, "html.parser").select("table tr"):
        cells = row.find_all(["td", "th"], recursive=False)
        if len(cells) < 5 or not cells[0].get_text(strip=True).isdigit():
            continue
        text = [c.get_text(" ", strip=True) for c in cells]
        slug = re.sub(r"[^a-z0-9-]", "", text[1].lower())
        if not slug or slug in {g["id"] for g in groups}:
            raise ValueError("Empty or duplicate group identifier")
        link = cells[5].find("a", href=True) if len(cells) > 5 else None
        website = link["href"].strip() if link else text[5] if len(cells) > 5 else ""
        if website and not urlsplit(website).scheme:
            website = "https://" + website
        if website and (urlsplit(website).scheme not in {"https", "http"} or not urlsplit(website).hostname):
            raise ValueError("Unsafe website link in directory")
        meta = existing.get(slug, {})
        groups.append({"id": slug, "name": text[3] or text[2], "field": text[2], "supervisor": text[4],
                       "website": website, "source_url": TARGET_URL, "skills_suggested": meta.get("skills_suggested", []),
                       "demo_capacity": meta.get("demo_capacity", 4)})
    if not groups:
        raise ValueError("No groups found; existing catalogue was not changed")
    return {"source_url": TARGET_URL, "retrieved_on": date.today().isoformat(), "note": previous["note"], "groups": groups}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write-catalogue", action="store_true", help="Save reviewed public directory fields in the canonical catalogue")
    args = parser.parse_args()
    previous = json.loads(CATALOGUE_PATH.read_text(encoding="utf-8"))
    catalogue = parse_directory(fetch_directory(), previous)
    output = CATALOGUE_PATH if args.write_catalogue else ROOT / "tmp" / "uit-labs-preview.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(catalogue['groups'])} public groups to {output}")


if __name__ == "__main__":
    main()
