from enum import StrEnum


class UserRole(StrEnum):
    CITIZEN = "citizen"
    VOTER = "voter"
    ELECTION_AUTHORITY = "election_authority"
    ADMINISTRATOR = "administrator"
    POLLING_OFFICER = "polling_officer"
    CANDIDATE = "candidate"
    AUDITOR = "auditor"
    SECURITY_OFFICER = "security_officer"
    RESEARCHER = "researcher"


OFFICIAL_ROLES = {
    UserRole.ELECTION_AUTHORITY,
    UserRole.ADMINISTRATOR,
    UserRole.POLLING_OFFICER,
    UserRole.CANDIDATE,
    UserRole.AUDITOR,
    UserRole.SECURITY_OFFICER,
    UserRole.RESEARCHER,
}

AUTHORITY_ROLES = {UserRole.ELECTION_AUTHORITY, UserRole.ADMINISTRATOR}
CITIZEN_ROLES = {UserRole.CITIZEN, UserRole.VOTER}
