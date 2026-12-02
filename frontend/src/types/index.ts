export type UserRole =
  | "citizen"
  | "voter"
  | "election_authority"
  | "administrator"
  | "polling_officer"
  | "candidate"
  | "auditor"
  | "security_officer"
  | "researcher";

export type ElectionScope = "national" | "state" | "municipal" | "local";
export type ElectionStatus = "draft" | "upcoming" | "open" | "closed" | "published";
export type ResultCertificationStatus =
  | "preliminary"
  | "counted"
  | "certified"
  | "published";

export type ElectoralRollStatus =
  | "verified"
  | "pending_verification"
  | "not_found"
  | "suspended";

export interface UserProfile {
  id: string;
  email: string | null;
  mobile?: string;
  contactEmail?: string | null;
  fullName: string;
  dateOfBirth?: string;
  voterId?: string;
  legacyEpicReviewRequested?: boolean;
  epicReviewStatus?: string;
  state?: string;
  district?: string;
  constituency?: string;
  pollingStation?: string;
  electoralRollStatus?: ElectoralRollStatus;
  role: UserRole;
  isActive: boolean;
  consentGranted: boolean;
  consentPolicyVersion?: string;
  consentTimestamp?: string;
  faceEnrolled: boolean;
  irisEnrolled: boolean;
  createdAt: string;
}

export interface ApiHealth {
  status: string;
  service: string;
}

export interface Constituency {
  id: string;
  name: string;
  code: string;
  state: string;
  district: string;
  scope: ElectionScope;
  registeredVoters?: number;
  pollingStationCount?: number;
}

export interface PollingStation {
  id: string;
  code: string;
  name: string;
  constituencyId: string;
  constituencyName?: string;
  address: string;
  status: "scheduled" | "open" | "closed";
  assignedOfficerName?: string;
}

export interface ElectionCandidate {
  id: string;
  electionId: string;
  name: string;
  partyOrAffiliation: string;
  isIndependent?: boolean;
  symbolName?: string;
  symbolUrl?: string;
  constituencyId?: string;
  constituencyName?: string;
  bio: string;
  photoUrl?: string;
  nominationStatus?: "submitted" | "under_review" | "approved" | "withdrawn" | "rejected";
  publicDisclosureSummary?: string;
}

export interface Election {
  id: string;
  title: string;
  scope?: ElectionScope;
  constituency?: string;
  state?: string;
  district?: string;
  description: string;
  instructions: string;
  status: ElectionStatus;
  notaEnabled?: boolean;
  startsAt: string;
  endsAt: string;
  eligibleVoterCount?: number;
  isEligible?: boolean;
  hasVoted?: boolean;
  candidates?: ElectionCandidate[];
}

export interface VerificationChallenge {
  type: "blink" | "turn_left" | "turn_right";
  instruction: string;
  expiresAt: string;
  durationSeconds: number;
}

export type BiometricStepStatus = "pending" | "passed" | "failed" | "unavailable";

export interface VerificationSession {
  sessionId: string;
  electionId: string;
  expiresAt: string;
  faceStatus: BiometricStepStatus;
  livenessStatus: BiometricStepStatus;
  irisStatus: BiometricStepStatus;
  overallStatus: "in_progress" | "verified" | "failed" | "expired" | "unavailable";
  electoralRollEligible?: boolean;
  constituencyEligible?: boolean;
  challenge?: VerificationChallenge;
  failureReason?: string;
  assistancePathwayAvailable?: boolean;
}

export interface BiometricCheckResult {
  passed: boolean;
  status: BiometricStepStatus;
  detail: string;
  qualityScore?: number;
  modelVersion?: string;
  session: VerificationSession;
}

export interface VoteReceipt {
  receiptId: string;
  electionId: string;
  electionTitle: string;
  constituency?: string;
  recordedAt: string;
  status: "recorded";
}

export interface CandidateResult {
  candidateId: string;
  candidateName: string;
  affiliation: string;
  voteCount: number;
  percentage: number;
}

export interface ElectionResults {
  electionId: string;
  electionTitle: string;
  scope?: ElectionScope;
  state?: string;
  district?: string;
  constituency?: string;
  certificationStatus?: ResultCertificationStatus;
  status: "published";
  publishedAt: string;
  closedAt: string;
  totalValidVotes: number;
  results: CandidateResult[];
}

export interface AdminOverviewStats {
  registeredVoters: number;
  eligibleVoters: number;
  totalConstituencies?: number;
  pollingStations?: number;
  activeElections: number;
  upcomingElections: number;
  completedElections: number;
  turnoutPercentage?: number;
  biometricEnrolledCount: number;
  verificationFailures24h: number;
  securityAlertsOpen: number;
  systemHealth: "healthy" | "degraded" | "unavailable";
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorRole: UserRole | "system" | "anonymous";
  actorIdMasked: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  outcome: "success" | "failure" | "warning";
  detail: string;
}

export interface SecurityIncident {
  id: string;
  timestamp: string;
  category:
    | "auth_anomaly"
    | "verification_activity"
    | "duplicate_attempt"
    | "unauthorized_access"
    | "rate_limit";
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "investigating" | "resolved" | "dismissed";
  summary: string;
  requiresHumanReview: true;
}

export interface IntegritySummary {
  checkedAt: string;
  totalBallots: number;
  totalConsumedEligibilities: number;
  ballotEligibilityParity: boolean;
  duplicateAttemptsBlocked: number;
  expiredSessionsRejected: number;
  unlinkedBallotCheckPassed: boolean;
}

export interface ExperimentRun {
  id: string;
  name: string;
  modality: "face" | "liveness" | "iris" | "multimodal" | "system";
  protocolVersion: string;
  modelVersion: string;
  sampleCount: number;
  conditions: string;
  limitations: string;
  createdAt: string;
}

export interface ExperimentMetrics {
  experimentId: string;
  sampleCount: number;
  far?: number | null;
  frr?: number | null;
  apcer?: number | null;
  bpcer?: number | null;
  eer?: number | null;
  ftaRate?: number | null;
  meanLatencyMs?: number | null;
  p95LatencyMs?: number | null;
  concurrencyPassRate?: number | null;
  duplicatePreventionPassRate?: number | null;
  availabilityRate?: number | null;
  confusionMatrix?: {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
  } | null;
  rocPoints?: Array<{ fpr: number; tpr: number }>;
  detPoints?: Array<{ far: number; frr: number }>;
  latencyDistribution?: Array<{ bucket: string; count: number }>;
  status: "measured" | "pending";
  note?: string;
}
