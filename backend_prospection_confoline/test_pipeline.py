import asyncio
from app.pipeline.phases import phase1_scraper, phase2_linkedin, phase3_finance, phase4_reviews, phase5_articles, phase6_ecommerce
from app.pipeline.quality.provenance import ProvenanceTracker

async def test():
    tracker = ProvenanceTracker(job_id='test-001')
    company_url = 'https://www.ovhcloud.com'

    print('=== PHASE 1 - Web Scraper ===')
    p1 = await phase1_scraper.run(url=company_url, tracker=tracker)
    print('OK company_name=' + str(p1.get('company_name')) + ' country=' + str(p1.get('country')))

    print('=== PHASE 2 - LinkedIn ===')
    p2 = await phase2_linkedin.run(company=p1, tracker=tracker)
    print('OK sector=' + str(p2.get('secteur')) + ' size=' + str(p2.get('taille')))

    print('=== PHASE 3 - Finance ===')
    p3 = await phase3_finance.run(company=p1, tracker=tracker)
    print('OK ' + str(p3))

    print('=== PHASE 4 - Reviews ===')
    p4 = await phase4_reviews.run(company=p1, tracker=tracker)
    print('OK rating=' + str(p4.get('rating')) + ' reviews=' + str(p4.get('review_count')))

    print('=== PHASE 5 - Articles ===')
    p5 = await phase5_articles.run(company=p1, tracker=tracker)
    print('OK total=' + str(p5.get('total')) + ' articles')

    print('=== PHASE 6 - Ecommerce ===')
    p6 = await phase6_ecommerce.run(company=p1, tracker=tracker)
    print('OK is_ecommerce=' + str(p6.get('is_ecommerce')) + ' techs=' + str(p6.get('technologies_count')))

    print('')
    print('=== RESUME FINAL ===')
    print('Phase 1 : ' + ('OK' if not p1.get('error') else 'ERREUR - ' + str(p1.get('error'))))
    print('Phase 2 : ' + ('OK' if not p2.get('error') else 'ERREUR - ' + str(p2.get('error'))))
    print('Phase 3 : ' + ('OK' if not p3.get('error') else 'ERREUR - ' + str(p3.get('error'))))
    print('Phase 4 : ' + ('OK' if not p4.get('error') else 'ERREUR - ' + str(p4.get('error'))))
    print('Phase 5 : ' + ('OK' if not p5.get('error') else 'ERREUR - ' + str(p5.get('error'))))
    print('Phase 6 : ' + ('OK' if not p6.get('error') else 'ERREUR - ' + str(p6.get('error'))))

asyncio.run(test())
