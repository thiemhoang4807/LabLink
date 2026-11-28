"""Vercel Serverless Function entrypoint exposing the LabLink FastAPI public demo."""

import os
import sys
from pathlib import Path

API_DIR = Path(__file__).resolve().parent.parent / "apps" / "api"
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

os.environ.setdefault("VERCEL", "1")
os.environ.setdefault("APP_ENV", "development")
os.environ.setdefault("SEED_DEMO", "true")
os.environ.setdefault("COOKIE_SECURE", "true")
os.environ.setdefault("AI_MODE", "local")

from app.hosted_demo import create_vercel_demo

app = create_vercel_demo()
