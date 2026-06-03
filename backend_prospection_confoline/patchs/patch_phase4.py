import sys
sys.path.insert(0, '.')

phase4_path = 'app/pipeline/phases/phase4_reviews.py'

with open(phase4_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

fixed = []
for line in lines:
    if 'fetcher_mod.rechercher_entreprise(name)' in line and 'to_thread' not in line:
        line = line.replace(
            'fetcher_mod.rechercher_entreprise(name)',
            '__import__("asyncio").get_event_loop().run_in_executor(None, fetcher_mod.rechercher_entreprise, name)'
        )
        line = line.replace('results =', 'results = await __import__("asyncio").to_thread(fetcher_mod.rechercher_entreprise, name) #')
        # reset proprement
        line = '        import asyncio as _aio\n        results = await _aio.to_thread(fetcher_mod.rechercher_entreprise, name)\n'
    if 'fetcher_mod.fetch_page(best["url"])' in line and 'to_thread' not in line:
        line = '        html = await _aio.to_thread(fetcher_mod.fetch_page, best["url"])\n'
    fixed.append(line)

with open(phase4_path, 'w', encoding='utf-8') as f:
    f.writelines(fixed)

print('✅ phase4_reviews.py patché')
