import sys
sys.path.insert(0, '.')

phase2_path = 'app/pipeline/phases/phase2_linkedin.py'

with open(phase2_path, 'r', encoding='utf-8') as f:
    content = f.read()

old = '''        main_mod = _load_module("li_main_mod", LINKEDIN_DIR / "main.py")
        raw: dict = await main_mod.scrape_company(name)'''

new = '''        _load_module("li_config_mod",  LINKEDIN_DIR / "config.py")
        _load_module("li_utils_mod",   LINKEDIN_DIR / "utils.py")
        _load_module("li_browser_mod", LINKEDIN_DIR / "browser.py")
        scraper_mod  = _load_module("li_scraper_mod",  LINKEDIN_DIR / "scraper.py")
        exporter_mod = _load_module("li_exporter_mod", LINKEDIN_DIR / "exporter.py")

        from playwright.async_api import async_playwright
        import sys as _sys
        _sys.path.insert(0, str(LINKEDIN_DIR))
        from browser import create_browser, apply_stealth, ensure_logged_in

        async with async_playwright() as p:
            browser, context = await create_browser(p)
            page = await context.new_page()
            await apply_stealth(page)
            await ensure_logged_in(page, context)

            slug = await scraper_mod.search_company_slug(page, name)
            if not slug:
                await browser.close()
                raw = {"error": f"LinkedIn slug non trouvé pour {name}"}
            else:
                info     = await scraper_mod.scrape_company_about(page, slug)
                services = await scraper_mod.scrape_company_services(page, slug)
                info["services"] = services
                membres  = await scraper_mod.scrape_company_members(page, slug, max_members=5)
                info["membres"] = membres
                info["linkedin_url"] = f"https://www.linkedin.com/company/{slug}"
                await browser.close()
                raw = info'''

if old in content:
    content = content.replace(old, new)
    with open(phase2_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print('✅ phase2_linkedin.py patché avec succès')
else:
    print('❌ Bloc non trouvé')
    # Affiche les lignes autour de main_mod pour debug
    for i, line in enumerate(content.split('\n')):
        if 'main_mod' in line or 'scrape_company' in line:
            print(f'  ligne {i}: {line}')
