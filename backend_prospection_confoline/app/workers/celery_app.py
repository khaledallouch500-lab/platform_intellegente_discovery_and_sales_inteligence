"""
workers/celery_app.py
─────────────────────────────────────────────────────────────
Configuration Celery + Redis.
Un seul worker, queue unique "scraping".
"""

from __future__ import annotations

import os
from celery import Celery

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "b2b_pipeline",
    broker    = REDIS_URL,
    backend   = REDIS_URL,
    include   = ["app.workers.tasks"],
)

celery_app.conf.update(
    # Sérialisation
    task_serializer        = "json",
    result_serializer      = "json",
    accept_content         = ["json"],
    # Timezone
    timezone               = "Europe/Paris",
    enable_utc             = True,
    # Retry / timeout
    task_acks_late         = True,
    task_reject_on_worker_lost = True,
    task_soft_time_limit   = 1800,   # 30 min max par job
    task_time_limit        = 2100,   # kill après 35 min
    # Résultats
    result_expires         = 86400,  # 24h
    # Queues
    task_default_queue     = "scraping",
    task_queues            = {"scraping": {"exchange": "scraping"}},
    # Concurrence
    worker_concurrency     = 2,
    worker_prefetch_multiplier = 1,
)