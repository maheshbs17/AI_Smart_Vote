from sqlalchemy.orm import Session

from app.models.governance import SecurityIncident


def record_security_indicator(
    db: Session,
    *,
    category: str,
    severity: str,
    summary: str,
) -> SecurityIncident:
    """Record an explainable operational indicator requiring human review."""
    incident = SecurityIncident(
        category=category,
        severity=severity,
        status="open",
        summary=summary,
        requires_human_review=True,
    )
    db.add(incident)
    db.flush()
    return incident
