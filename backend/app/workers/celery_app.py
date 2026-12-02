from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "ai_smart_vote_workers",
    broker=settings.redis_url,
    backend=settings.redis_url,
)


@celery_app.task(name="notifications.dispatch")
def dispatch_notification(recipient_masked: str, event_type: str) -> dict[str, str]:
    """Non-critical background notification dispatch (never includes ballot selections)."""
    return {"status": "queued", "recipient": recipient_masked, "event": event_type}
