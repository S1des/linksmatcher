import os
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


APP_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(APP_ROOT / ".env")

REQUIRED_ENV = [
    "MATCHER_MYSQL_HOST",
    "MATCHER_MYSQL_PORT",
    "MATCHER_MYSQL_USER",
    "MATCHER_MYSQL_PASSWORD",
    "MATCHER_MYSQL_DB",
]


def mysql_config():
    missing = [key for key in REQUIRED_ENV if not os.getenv(key)]
    if missing:
        raise RuntimeError(
            "Missing database environment variables: "
            + ", ".join(missing)
            + ". Copy link_matcher_app/env.example to link_matcher_app/.env and fill it."
        )

    return {
        "user": os.getenv("MATCHER_MYSQL_USER", ""),
        "passwd": os.getenv("MATCHER_MYSQL_PASSWORD", ""),
        "host": os.getenv("MATCHER_MYSQL_HOST", "127.0.0.1"),
        "port": int(os.getenv("MATCHER_MYSQL_PORT", "3306")),
        "db": os.getenv("MATCHER_MYSQL_DB", ""),
    }


def make_engine():
    cfg = mysql_config()
    url = (
        "mysql+pymysql://{user}:{password}@{host}:{port}/{db}?charset=utf8mb4"
    ).format(
        user=cfg["user"],
        password=quote_plus(cfg["passwd"]),
        host=cfg["host"],
        port=cfg["port"],
        db=cfg["db"],
    )
    return create_engine(url, pool_pre_ping=True, pool_recycle=1800)


engine = make_engine()
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
