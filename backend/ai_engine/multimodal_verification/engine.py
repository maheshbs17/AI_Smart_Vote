def resolve_multimodal_status(
    face_status: str,
    liveness_status: str,
    iris_status: str,
    assistance_pathway: str | None = None,
) -> str:
    if assistance_pathway:
        return "verified"
    statuses = {face_status, liveness_status, iris_status}
    if "unavailable" in statuses:
        return "unavailable"
    if "failed" in statuses or "rejected" in statuses:
        return "failed"
    if all(s == "passed" for s in statuses):
        return "verified"
    return "in_progress"
