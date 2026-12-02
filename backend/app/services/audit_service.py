import hashlib
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.governance import AuditEvent


def mask_actor_id(actor_id: str | None) -> str:
    if not actor_id:
        return "anonymous"
    digest = hashlib.sha256(actor_id.encode("utf-8")).hexdigest()
    return f"id_{digest[:12]}"


def record_audit_event(
    db: Session,
    *,
    actor_role: str,
    actor_id: str | None,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    outcome: str = "success",
    detail: str,
) -> AuditEvent:
    """Append a tamper-evident, hash-chained audit event without sensitive data."""
    last = db.scalar(select(AuditEvent).order_by(desc(AuditEvent.timestamp)).limit(1))
    prev_hash = last.event_hash if last else ("0" * 64)
    masked = mask_actor_id(actor_id)
    payload = f"{prev_hash}|{actor_role}|{masked}|{action}|{resource_type}|{resource_id or ''}|{outcome}|{detail}"
    event_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()

    event = AuditEvent(
        actor_role=actor_role,
        actor_id_masked=masked,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        outcome=outcome,
        detail=detail,
        prev_hash=prev_hash,
        event_hash=event_hash,
    )
    db.add(event)
    db.flush()
    return event
