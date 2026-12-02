from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings

database_url = get_settings().database_url
connect_args = {}
engine_options = {"pool_pre_ping": True}

if database_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False
elif database_url.startswith("postgresql+psycopg://"):
    connect_args["prepare_threshold"] = None
    engine_options.update(
        pool_size=get_settings().database_pool_size,
        max_overflow=get_settings().database_max_overflow,
        pool_recycle=1800,
    )

engine = (
    create_engine(database_url, connect_args=connect_args, **engine_options)
    if database_url
    else None
)
SessionLocal = (
    sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    if engine is not None
    else None
)
