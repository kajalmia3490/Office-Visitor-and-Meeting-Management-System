import os
import urllib.parse
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Load .env explicitly
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

PLACEHOLDER_PASSWORDS = {
    "",
    "YOUR_SUPABASE_DB_PASSWORD",
    "[YOUR-DATABASE-PASSWORD]",
    "YOUR-DATABASE-PASSWORD",
}

DB_HOST = os.getenv("DB_HOST", "db.iefrdkhczdjxwsclhtep.supabase.co").strip()
DB_PORT = os.getenv("DB_PORT", "5432").strip()
DB_NAME = os.getenv("DB_NAME", "postgres").strip()
DB_USER = os.getenv("DB_USER", "postgres").strip()
DB_PASSWORD = os.getenv("DB_PASSWORD", "").strip()
DB_SSLMODE = os.getenv("DB_SSLMODE", "require").strip()

RAW_DATABASE_URL = os.getenv("DATABASE_URL", "").strip()

DB_BACKEND = "sqlite_fallback"
IS_SUPABASE_CONNECTED = False
DB_CONNECTION_ERROR: Optional[str] = None


def _build_supabase_url() -> Optional[str]:
    if RAW_DATABASE_URL:
        if (
            "[YOUR-DATABASE-PASSWORD]" in RAW_DATABASE_URL
            or "YOUR_SUPABASE_DB_PASSWORD" in RAW_DATABASE_URL
        ):
            return None
        url = RAW_DATABASE_URL
        if url.startswith("postgres://"):
            url = "postgresql+psycopg2://" + url[len("postgres://"):]
        elif url.startswith("postgresql://"):
            url = "postgresql+psycopg2://" + url[len("postgresql://"):]
        return url

    if DB_PASSWORD in PLACEHOLDER_PASSWORDS:
        return None

    encoded_user = urllib.parse.quote_plus(DB_USER)
    encoded_password = urllib.parse.quote_plus(DB_PASSWORD)
    return (
        f"postgresql+psycopg2://{encoded_user}:{encoded_password}"
        f"@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )


DATABASE_URL = _build_supabase_url()

if DATABASE_URL:
    try:
        engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            connect_args={"sslmode": DB_SSLMODE, "connect_timeout": 10},
        )
        with engine.connect():
            pass
        DB_BACKEND = "supabase_postgres"
        IS_SUPABASE_CONNECTED = True
    except Exception as e:
        DB_CONNECTION_ERROR = str(e)
        print(f"[Warning] Supabase connection failed, falling back to SQLite: {e}")
        engine = create_engine(
            "sqlite:///./office_visitor_fallback.db",
            connect_args={"check_same_thread": False},
        )
else:
    DB_CONNECTION_ERROR = (
        "Supabase DB_PASSWORD is missing or still set to a placeholder in backend/.env."
    )
    print(f"[Warning] {DB_CONNECTION_ERROR} Using SQLite fallback.")
    engine = create_engine(
        "sqlite:///./office_visitor_fallback.db",
        connect_args={"check_same_thread": False},
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
