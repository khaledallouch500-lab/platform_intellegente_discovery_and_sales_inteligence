import sys, asyncio
sys.path.insert(0, '.')

from app.pipeline.phases.phase4_reviews import run as reviews
from app.pipeline.quality.provenance import ProvenanceTracker

async def test():
    tracker = ProvenanceTracker(job_id='test-doctolib')
    company = {
        'company_name': 'Doctolib',
        'country': 'France',
        'website_url': 'https://www.doctolib.fr'
    }
    result = await reviews(company, tracker)
    print('Phase 4 OK')
    print('Rating      :', result.get('rating'))
    print('Reviews     :', result.get('review_count'))
    print('Source      :', result.get('source'))
    print('Cles        :', list(result.keys()))

asyncio.run(test())
