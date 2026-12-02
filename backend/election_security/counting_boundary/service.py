from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.ballot import SecretBallot
from app.models.election import Candidate, Election


def compute_published_results(db: Session, election_id: str) -> dict:
    election = db.get(Election, election_id)
    if election is None:
        raise AppError(404, "ELECTION_NOT_FOUND", "Election not found.")
    if election.status != "published":
        raise AppError(
            403,
            "RESULTS_NOT_PUBLISHED",
            "Election results are not available until closure and authorized publication.",
        )

    rows = db.execute(
        select(SecretBallot.selection_id, func.count(SecretBallot.id))
        .where(SecretBallot.election_id == election_id)
        .group_by(SecretBallot.selection_id),
    ).all()
    counts = {selection_id: int(cnt) for selection_id, cnt in rows}
    total_valid = sum(counts.values())

    candidates = db.scalars(
        select(Candidate)
        .where(Candidate.election_id == election_id, Candidate.nomination_status == "approved")
        .order_by(Candidate.ballot_order.asc()),
    ).all()

    results = []
    for cand in candidates:
        vc = counts.get(cand.id, 0)
        pct = (vc / total_valid * 100.0) if total_valid > 0 else 0.0
        results.append(
            {
                "candidateId": cand.id,
                "candidateName": cand.name,
                "affiliation": cand.party_or_affiliation,
                "voteCount": vc,
                "percentage": round(pct, 2),
            },
        )

    if election.nota_enabled and "NOTA" in counts:
        vc = counts["NOTA"]
        pct = (vc / total_valid * 100.0) if total_valid > 0 else 0.0
        results.append(
            {
                "candidateId": "NOTA",
                "candidateName": "None of the Above (NOTA)",
                "affiliation": "Official Ballot Option",
                "voteCount": vc,
                "percentage": round(pct, 2),
            },
        )

    return {
        "electionId": election.id,
        "electionTitle": election.title,
        "scope": election.scope,
        "constituency": election.constituency,
        "certificationStatus": election.certification_status,
        "status": "published",
        "publishedAt": (election.published_at or election.updated_at).isoformat(),
        "closedAt": (election.closed_at or election.updated_at).isoformat(),
        "totalValidVotes": total_valid,
        "results": results,
    }
