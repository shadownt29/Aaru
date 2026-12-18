# Check every link in data/links.json and list the broken ones.
# Run it from the Aaru folder:   python check_links.py
# Needs only Python, no extra installs.

import json
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

# Some sites block scripts. Pretend to be a normal browser.
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130 Safari/537.36"}


def check(link):
    """Return (link, result). Result is 'ok', a redirect, or an error."""
    try:
        request = urllib.request.Request(link["url"], headers=HEADERS)
        with urllib.request.urlopen(request, timeout=15) as response:
            final = response.geturl()
            if final.rstrip("/") != link["url"].rstrip("/"):
                return link, "moved to " + final
            return link, "ok"
    except urllib.error.HTTPError as error:
        # 403 / 429 / 503 often mean "blocks bots", not "dead"
        if error.code in (403, 429, 503):
            return link, f"maybe ok (blocks scripts, {error.code})"
        return link, f"BROKEN ({error.code})"
    except Exception as error:
        return link, f"BROKEN ({type(error).__name__})"


def main():
    with open("data/links.json", encoding="utf-8") as file:
        links = json.load(file)

    print(f"Checking {len(links)} links, please wait...\n")

    # Check 20 sites at the same time so it's fast
    with ThreadPoolExecutor(max_workers=20) as pool:
        results = list(pool.map(check, links))

    for title in ("BROKEN", "moved", "maybe"):
        group = [(link, result) for link, result in results if result.startswith(title)]
        if group:
            print(f"--- {title} ({len(group)}) ---")
            for link, result in group:
                print(f"{link['title']:<30} {link['url']}\n    -> {result}")
            print()

    ok = sum(1 for _, result in results if result == "ok")
    print(f"{ok} of {len(links)} links are fine.")


if __name__ == "__main__":
    main()
