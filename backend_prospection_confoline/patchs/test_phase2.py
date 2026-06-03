import sys, asyncio, logging
logging.basicConfig(level=logging.DEBUG)
sys.path.insert(0, '.')

from app.pipeline.phases.phase2_linkedin import run as linkedin
from app.pipeline.quality.provenance import ProvenanceTracker

async def test():
    tracker = ProvenanceTracker(job_id='test-doctolib')
    company = {
        'company_name': 'Doctolib',
        'country': 'France',
        'website_url': 'https://www.doctolib.fr'
    }
    result = await linkedin(company, tracker)
    print('Resultat:', result)

asyncio.run(test())
