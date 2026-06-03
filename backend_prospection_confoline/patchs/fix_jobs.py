path = r'C:\Users\khaled\Contacts Script\backend\app\api\routers\jobs.py'
content = open(path, encoding='utf-8').read()

old = '''    celery_app.send_task(
        "app.workers.tasks.run_pipeline",
        kwargs={"payload": payload},
        task_id=job_id,
    )'''

new = '''    celery_app.send_task(
        "app.workers.tasks.run_pipeline",
        kwargs={"payload": payload},
        task_id=job_id,
        queue="scraping",
    )'''

if old in content:
    content = content.replace(old, new)
    open(path, 'w', encoding='utf-8').write(content)
    print("OK - queue scraping ajoutee")
else:
    print("NOT FOUND")
