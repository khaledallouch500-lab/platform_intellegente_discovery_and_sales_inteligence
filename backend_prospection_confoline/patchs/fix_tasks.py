import re

path = r'C:\Users\khaled\Contacts Script\backend\app\workers\tasks.py'
content = open(path, encoding='utf-8').read()

# Fix 1 : changer le nom de la task
content = content.replace(
    'name              = "tasks.scrape_company"',
    'name              = "app.workers.tasks.run_pipeline"'
)

# Fix 2 : changer la signature pour accepter payload
content = content.replace(
    '''def scrape_company_task(
    self,
    url:            str,
    job_id:         str,
    skip_linkedin:  bool = False,
    skip_finance:   bool = False,
    max_articles:   int  = 15,
) -> dict:''',
    '''def scrape_company_task(
    self,
    payload: dict,
) -> dict:
    url           = payload.get("website_url", "")
    job_id        = payload.get("job_id", "")
    skip          = payload.get("skip", {})
    skip_linkedin = skip.get("linkedin", False)
    skip_finance  = skip.get("finance", False)
    max_articles  = 15'''
)

open(path, 'w', encoding='utf-8').write(content)
print("OK - tasks.py mis a jour")
