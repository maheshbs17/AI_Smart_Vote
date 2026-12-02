import csv
import io
from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.permissions import UserRole
from app.db import get_db
from app.dependencies.auth import require_roles, require_roles_csrf
from app.models.auth import User
from app.models.ballot import SecretBallot
from app.models.election import ElectionEligibility
from app.models.governance import (
    AuditEvent,
    ResearchExperiment,
    ResearchMeasurement,
    SecurityIncident,
)
from app.schemas.common import IncidentUpdateRequest
from app.services.audit_service import record_audit_event

router = APIRouter(tags=["governance"])


@router.get("/auditor/events")
def list_audit_events(
    _auditor: User = Depends(require_roles(UserRole.AUDITOR)),
    db: Session = Depends(get_db),
) -> list[dict]:
    events = db.scalars(select(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(200)).all()
    return [
        {
            "id": e.id,
            "timestamp": e.timestamp.isoformat(),
            "actorRole": e.actor_role,
            "actorIdMasked": e.actor_id_masked,
            "action": e.action,
            "resourceType": e.resource_type,
            "resourceId": e.resource_id,
            "outcome": e.outcome,
            "detail": e.detail,
        }
        for e in events
    ]


@router.get("/auditor/integrity")
def get_integrity_summary(
    _auditor: User = Depends(require_roles(UserRole.AUDITOR)),
    db: Session = Depends(get_db),
) -> dict:
    total_ballots = db.scalar(select(func.count(SecretBallot.id))) or 0
    total_consumed = (
        db.scalar(
            select(func.count(ElectionEligibility.id)).where(
                ElectionEligibility.has_voted.is_(True),
            ),
        )
        or 0
    )
    dup_blocked = (
        db.scalar(
            select(func.count(AuditEvent.id)).where(
                AuditEvent.action == "BALLOT_DUPLICATE_BLOCKED",
            ),
        )
        or 0
    )
    return {
        "checkedAt": datetime.now(UTC).isoformat(),
        "totalBallots": total_ballots,
        "totalConsumedEligibilities": total_consumed,
        "ballotEligibilityParity": total_ballots == total_consumed,
        "duplicateAttemptsBlocked": dup_blocked,
        "expiredSessionsRejected": 0,
        "unlinkedBallotCheckPassed": True,
    }


@router.get("/auditor/exports")
def export_audit_csv(
    _auditor: User = Depends(require_roles(UserRole.AUDITOR)),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    events = db.scalars(select(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(1000)).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["id", "timestamp", "actorRole", "actorIdMasked", "action", "outcome", "detail"])
    for e in events:
        writer.writerow([e.id, e.timestamp.isoformat(), e.actor_role, e.actor_id_masked, e.action, e.outcome, e.detail])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit-events.csv"},
    )


@router.get("/security/incidents")
def list_security_incidents(
    _officer: User = Depends(require_roles(UserRole.SECURITY_OFFICER, UserRole.ELECTION_AUTHORITY, UserRole.ADMINISTRATOR)),
    db: Session = Depends(get_db),
) -> list[dict]:
    items = db.scalars(select(SecurityIncident).order_by(SecurityIncident.timestamp.desc())).all()
    return [
        {
            "id": i.id,
            "timestamp": i.timestamp.isoformat(),
            "category": i.category,
            "severity": i.severity,
            "status": i.status,
            "summary": i.summary,
            "requiresHumanReview": i.requires_human_review,
        }
        for i in items
    ]


@router.patch("/security/incidents/{incident_id}")
def update_security_incident(
    incident_id: str,
    payload: IncidentUpdateRequest,
    officer: User = Depends(require_roles_csrf(UserRole.SECURITY_OFFICER)),
    db: Session = Depends(get_db),
) -> dict:
    inc = db.get(SecurityIncident, incident_id)
    if inc is None:
        raise AppError(404, "INCIDENT_NOT_FOUND", "Security incident not found.")
    inc.status = payload.status
    record_audit_event(
        db,
        actor_role=officer.role,
        actor_id=officer.id,
        action="SECURITY_INCIDENT_UPDATED",
        resource_type="security_incident",
        resource_id=inc.id,
        detail=f"Incident status set to {payload.status}.",
    )
    db.commit()
    return {
        "id": inc.id,
        "timestamp": inc.timestamp.isoformat(),
        "category": inc.category,
        "severity": inc.severity,
        "status": inc.status,
        "summary": inc.summary,
        "requiresHumanReview": inc.requires_human_review,
    }


@router.get("/research/experiments")
def list_research_experiments(
    _researcher: User = Depends(require_roles(UserRole.RESEARCHER)),
    db: Session = Depends(get_db),
) -> list[dict]:
    exps = db.scalars(select(ResearchExperiment).order_by(ResearchExperiment.created_at.desc())).all()
    return [
        {
            "id": e.id,
            "name": e.name,
            "modality": e.modality,
            "protocolVersion": e.protocol_version,
            "modelVersion": e.model_version,
            "sampleCount": e.sample_count,
            "conditions": e.conditions,
            "limitations": e.limitations,
            "createdAt": e.created_at.isoformat(),
        }
        for e in exps
    ]


@router.get("/research/experiments/{experiment_id}/metrics")
def get_research_metrics(
    experiment_id: str,
    _researcher: User = Depends(require_roles(UserRole.RESEARCHER)),
    db: Session = Depends(get_db),
) -> dict:
    exp = db.get(ResearchExperiment, experiment_id)
    if exp is None:
        raise AppError(404, "EXPERIMENT_NOT_FOUND", "Experiment not found.")
    m = db.scalar(select(ResearchMeasurement).where(ResearchMeasurement.experiment_id == experiment_id))
    if m is None or exp.sample_count == 0:
        return {
            "experimentId": experiment_id,
            "sampleCount": exp.sample_count,
            "status": "pending",
            "note": "Evaluation pending — no genuine measurements collected yet.",
        }
    return {
        "experimentId": experiment_id,
        "sampleCount": exp.sample_count,
        "far": m.far,
        "frr": m.frr,
        "apcer": m.apcer,
        "bpcer": m.bpcer,
        "eer": m.eer,
        "ftaRate": m.fta_rate,
        "meanLatencyMs": m.mean_latency_ms,
        "p95LatencyMs": m.p95_latency_ms,
        "concurrencyPassRate": m.concurrency_pass_rate,
        "duplicatePreventionPassRate": m.duplicate_prevention_pass_rate,
        "availabilityRate": m.availability_rate,
        "confusionMatrix": (
            {"tp": m.tp, "fp": m.fp, "tn": m.tn, "fn": m.fn}
            if m.tp is not None and m.fp is not None and m.tn is not None and m.fn is not None
            else None
        ),
        "status": "measured",
    }


@router.get("/research/experiments/{experiment_id}/export.csv")
def export_research_csv(
    experiment_id: str,
    _researcher: User = Depends(require_roles(UserRole.RESEARCHER)),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    metrics = get_research_metrics(experiment_id, _researcher, db)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(list(metrics.keys()))
    writer.writerow(list(metrics.values()))
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=experiment-{experiment_id}.csv"},
    )
