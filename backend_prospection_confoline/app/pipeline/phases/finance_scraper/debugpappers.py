"""
debug_pappers.py — Diagnostique crawl4ai sur Pappers
"""
import asyncio
import sys
import random
from pathlib import Path
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).parent))
from config import USER_AGENTS

async def main():
    import crawl4ai
    print(f"crawl4ai version : {crawl4ai.__version__}")

    # Inspecter les paramètres acceptés par BrowserConfig
    from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, CacheMode
    import inspect
    sig = inspect.signature(BrowserConfig.__init__)
    print(f"Paramètres BrowserConfig : {list(sig.parameters.keys())}")

    url = "https://www.pappers.fr/recherche?q=Danone"

    # Construire BrowserConfig avec seulement les paramètres valides
    params = {k: v for k, v in {
        "browser_type":    "chromium",
        "headless":        False,
        "viewport_width":  1280,
        "viewport_height": 800,
        "user_agent":      random.choice(USER_AGENTS),
        "verbose":         False,
    }.items() if k in sig.parameters}

    print(f"\nParamètres utilisés : {list(params.keys())}")
    browser_cfg = BrowserConfig(**params)

    run_cfg = CrawlerRunConfig(
        cache_mode=CacheMode.BYPASS,
        page_timeout=45000,
        wait_until="networkidle",
        delay_before_return_html=3.0,
        verbose=False,
    )

    print(f"\n=== Crawl : {url} ===\n")

    async with AsyncWebCrawler(config=browser_cfg) as crawler:
        res = await crawler.arun(url=url, config=run_cfg)

        print(f"Succès   : {res.success}")
        print(f"Erreur   : {res.error_message}")
        print(f"HTML len : {len(res.html) if res.html else 0}")

        if res.html:
            soup  = BeautifulSoup(res.html, "html.parser")
            title = soup.find("title")
            print(f"Title    : {title.text.strip() if title else '—'}")

            links = [a["href"] for a in soup.find_all("a", href=True) if "/entreprise/" in a["href"]]
            print(f"Liens /entreprise/ : {len(links)}")
            for l in links[:5]:
                print(f"  {l}")

            text = soup.get_text()
            if "danone" in text.lower():
                idx = text.lower().find("danone")
                print(f"\n✅ 'danone' trouvé — contexte : ...{text[max(0,idx-30):idx+80]}...")
            else:
                print(f"\n❌ 'danone' absent — début page : {text[:300]}")

asyncio.run(main())