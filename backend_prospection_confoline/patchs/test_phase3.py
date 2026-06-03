import sys, asyncio
sys.path.insert(0, '.')

from app.pipeline.phases.phase3_finance import run as finance
from app.pipeline.quality.provenance import ProvenanceTracker

async def test():
    tracker = ProvenanceTracker(job_id='test-doctolib')
    company = {
        'company_name': 'Doctolib',
        'country': 'France',
        'website_url': 'https://www.doctolib.fr'
    }
    result = await finance(company, tracker)
    print('Phase 3 OK')
    print('SIREN    :', result.get('siren'))
    print('Forme    :', result.get('legal_form'))
    print('Capital  :', result.get('capital'))
    print('Secteur  :', result.get('sector'))
    print('Effectif :', result.get('employees_label'))
    print('CA 2024  :', result.get('revenue'))
    print('EBITDA   :', result.get('ebitda'))
    print('Dirigeants:', len(result.get('executives', [])), 'personnes')

asyncio.run(test())
