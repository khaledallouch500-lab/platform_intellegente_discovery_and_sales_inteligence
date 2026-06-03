"""
app/db/postgres.py — Connexion PostgreSQL avec psycopg2 (sync)
"""
import psycopg2
import psycopg2.extras
import logging
import os
from pathlib import Path
from dotenv import load_dotenv

# Charger le .env explicitement
env_path = Path(__file__).parents[3] / ".env"
load_dotenv(dotenv_path=env_path, encoding="utf-8")

logger = logging.getLogger(__name__)

POSTGRES_URL = os.getenv("POSTGRES_URL", "postgresql://postgres:khaled@localhost:5432/b2b_db")

def get_connection():
    conn = psycopg2.connect(POSTGRES_URL)
    conn.autocommit = False
    return conn

class PostgresDB:
    def __init__(self):
        self._conn = None

    def connect(self):
        if self._conn is None or self._conn.closed:
            self._conn = get_connection()
            logger.info("[DB] PostgreSQL connecte")
        return self._conn

    def close(self):
        if self._conn and not self._conn.closed:
            self._conn.close()

    def execute(self, query: str, params=None):
        conn = self.connect()
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            conn.commit()

    def fetchall(self, query: str, params=None) -> list:
        conn = self.connect()
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            return cur.fetchall()

    def fetchone(self, query: str, params=None) -> dict:
        conn = self.connect()
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(query, params)
            return cur.fetchone()

db = PostgresDB()
