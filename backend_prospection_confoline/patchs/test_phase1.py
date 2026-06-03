import sys, asyncio, logging
sys.path.insert(0, '.')

from app.pipeline.phases.phase1_scraper import run as scrape
from app.pipeline.quality.provenance import ProvenanceTracker

async def test():
    tracker = ProvenanceTracker(job_id='test-doctolib')
    result = await scrape('https://www.doctolib.fr', tracker)
    print('Phase 1 OK')
    print('Company  :', result.get('company_name'))
    print('Country  :', result.get('country'))
    print('Email    :', result.get('email'))
    print('Phone    :', result.get('phone'))
    desc = result.get('description', '')
    print('Desc     :', str(desc)[:150])
    print('Cles     :', list(result.keys()))

asyncio.run(test())
