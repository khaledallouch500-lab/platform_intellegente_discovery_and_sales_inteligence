import asyncio
from playwright.async_api import async_playwright
import sys
sys.path.insert(0, r'C:\Users\khaled\Contacts Script\scarper\scraping\Linkdein_scraper')
from browser import create_browser, save_session
from config import SESSION_FILE

async def manual_login():
    async with async_playwright() as p:
        browser, context = await create_browser(p)
        page = await context.new_page()
        
        await page.goto('https://www.linkedin.com/login', wait_until='domcontentloaded')
        print('Connecte-toi manuellement dans le navigateur...')
        print('Appuie sur ENTREE ici quand tu es sur le feed LinkedIn.')
        input()
        
        await save_session(context)
        print('Session sauvegardee !')
        await browser.close()

asyncio.run(manual_login())
