import type {
  AdminOverviewStats,
  ApiHealth,
  AuditEvent,
  BiometricCheckResult,
  Constituency,
  Election,
  ElectionCandidate,
  ElectionResults,
  ElectionScope,
  ExperimentMetrics,
  ExperimentRun,
  IntegritySummary,
  PollingStation,
  SecurityIncident,
  UserProfile,
  VerificationSession,
  VoteReceipt,
} from "../types";
import type {
  CitizenAddressPayload,
  CitizenRegistrationProfile,
  LocationReference,
} from "../types/auth";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";
import { useAuthStore } from "../stores/authStore";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "";
const API_V1 = `${apiBaseUrl}/api/v1`;

export class ApiError extends Error {
  status: number;
  code: string;
  detail: string;

  constructor(status: number, code: string, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }

  get isEndpointUnavailable(): boolean {
    return this.status === 404 || this.status === 501 || this.status === 0;
  }
}


function isPublicDemoRead(method: string, path: string): boolean {
  return (
    method === "GET" &&
    (path === "/elections" ||
      path === "/constituencies" ||
      /^\/elections\/[^/]+\/results$/.test(path))
  );
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const isDemo = useAuthStore.getState().isDemo;
  if (
    isDemo &&
    !path.startsWith("/health") &&
    !isPublicDemoRead(method, path)
  ) {
    throw new ApiError(
      403,
      "DEMO_MODE",
      "Live backend operations are unavailable during a development demo session.",
    );
  }

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (!isDemo && isSupabaseConfigured() && !path.startsWith("/health")) {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) {
      throw new ApiError(401, "SESSION_UNAVAILABLE", error.message);
    }
    if (data.session?.access_token) {
      headers.set("Authorization", `Bearer ${data.session.access_token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_V1}${path}`, {
      ...options,
      method,
      headers,
    });
  } catch (err) {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      err instanceof Error ? err.message : "Network request failed",
    );
  }

  if (!response.ok) {
    if (response.status === 401) {
      if (!useAuthStore.getState().isDemo) {
        useAuthStore.getState().setSessionExpired(true);
      }
    }
    let code = `HTTP_${response.status}`;
    let detail = `Request failed with status ${response.status}`;
    try {
      const data = (await response.json()) as { code?: string; detail?: string };
      if (typeof data.code === "string") code = data.code;
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiError(response.status, code, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function requestImage(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<string> {
  if (useAuthStore.getState().isDemo) {
    throw new ApiError(
      503,
      "DEMO_MODE",
      "Live backend operations are unavailable during a development demo session.",
    );
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  if (isSupabaseConfigured()) {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) throw new ApiError(401, "SESSION_UNAVAILABLE", error.message);
    if (data.session?.access_token) {
      headers.set("Authorization", `Bearer ${data.session.access_token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_V1}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      error instanceof Error ? error.message : "Network request failed",
    );
  }

  if (!response.ok) {
    if (response.status === 401 && !useAuthStore.getState().isDemo) {
      useAuthStore.getState().setSessionExpired(true);
    }
    let code = `HTTP_${response.status}`;
    let detail = `Request failed with status ${response.status}`;
    try {
      const data = (await response.json()) as { code?: string; detail?: string };
      if (typeof data.code === "string") code = data.code;
      if (typeof data.detail === "string") detail = data.detail;
    } catch {
      // Ignore JSON parse errors.
    }
    throw new ApiError(response.status, code, detail);
  }

  if (response.headers.get("content-type")?.split(";", 1)[0].trim() !== "image/png") {
    throw new ApiError(502, "INVALID_MAP_RESPONSE", "API returned an invalid map image.");
  }
  return URL.createObjectURL(await response.blob());
}

export async function fetchApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const health = await request<ApiHealth>("/health", { signal });
  if (
    typeof health !== "object" ||
    health === null ||
    typeof health.status !== "string" ||
    typeof health.service !== "string"
  ) {
    throw new ApiError(500, "INVALID_HEALTH_RESPONSE", "API returned an invalid health response");
  }
  return health;
}

export const authApi = {
  me: (signal?: AbortSignal) => request<UserProfile>("/auth/me", { signal }),
  signUpCitizen: async (email: string, password: string) => {
    const { data, error } = await getSupabaseClient().auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/register` },
    });
    if (error) throw error;
    return data.session?.user.email_confirmed_at
      ? data.session.user.email?.toLowerCase() ?? null
      : null;
  },
  getRegistrationSessionEmail: async () => {
    if (!isSupabaseConfigured()) return null;
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error) throw error;
    const user = data.session?.user;
    return user?.email_confirmed_at ? user.email?.toLowerCase() ?? null : null;
  },
  authenticateCitizen: async (email: string, password: string) => {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    try {
      const user = await request<UserProfile>("/auth/me");
      if (user.role !== "citizen" && user.role !== "voter") {
        throw new ApiError(403, "CITIZEN_ROLE_REQUIRED", "A citizen account is required.");
      }
      return user;
    } catch (requestError) {
      if (
        data.user?.email_confirmed_at &&
        requestError instanceof ApiError &&
        requestError.code === "PROFILE_NOT_PROVISIONED"
      ) {
        throw requestError;
      }
      await client.auth.signOut({ scope: "local" });
      throw requestError;
    }
  },
  registerCitizenProfile: async (payload: CitizenRegistrationProfile) => {
    return request<{ user: UserProfile; message: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  officialLogin: async (payload: { email: string; password: string; officialCode?: string }) => {
    const { error } = await getSupabaseClient().auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });
    if (error) throw error;
    const user = await request<UserProfile>("/auth/me");
    if (!["election_authority", "administrator", "polling_officer", "candidate", "auditor", "security_officer", "researcher"].includes(user.role)) {
      await getSupabaseClient().auth.signOut();
      throw new ApiError(403, "OFFICIAL_ROLE_REQUIRED", "Account does not hold an authorized official role.");
    }
    return { user };
  },
  logout: async () => {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) throw error;
  },
  forgotPassword: async (email: string) => {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
    return { message: "If the address is registered, a password reset email has been sent." };
  },
  resetPassword: async (payload: { password: string }) => {
    const { error } = await getSupabaseClient().auth.updateUser({ password: payload.password });
    if (error) throw error;
    return { message: "Password updated. You can now sign in." };
  },
};

const locationDirectoryCache = new Map<
  string,
  { expiresAt: number; items: LocationReference[] }
>();

function fetchLocationDirectory(path: string): Promise<LocationReference[]> {
  const cached = locationDirectoryCache.get(path);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.items);
  }
  return request<LocationReference[]>(path).then((items) => {
    locationDirectoryCache.set(path, {
      items,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return items;
  });
}

export const locationApi = {
  providerInfo: () =>
    request<{
      configured: boolean;
      providerName: string | null;
      privacyUrl: string | null;
      mapPreviewAvailable: boolean;
    }>("/locations/provider-info"),
  states: (search?: string) =>
    fetchLocationDirectory(`/locations/states${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  districts: (stateId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/districts?state_id=${encodeURIComponent(stateId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  subDistricts: (districtId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/sub-districts?district_id=${encodeURIComponent(districtId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  cities: (subDistrictId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/cities?sub_district_id=${encodeURIComponent(subDistrictId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  villages: (subDistrictId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/villages?sub_district_id=${encodeURIComponent(subDistrictId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  localities: (parent: { cityId: string } | { villageId: string }, search?: string) => {
    const query = "cityId" in parent
      ? `city_id=${encodeURIComponent(parent.cityId)}`
      : `village_id=${encodeURIComponent(parent.villageId)}`;
    return fetchLocationDirectory(
      `/locations/localities?${query}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    );
  },
  wards: (localityId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/wards?locality_id=${encodeURIComponent(localityId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  gramPanchayats: (subDistrictId: string, search?: string) =>
    fetchLocationDirectory(
      `/locations/gram-panchayats?sub_district_id=${encodeURIComponent(subDistrictId)}${search ? `&search=${encodeURIComponent(search)}` : ""}`,
    ),
  postalCodes: (districtId: string, localityId?: string, search?: string) => {
    const query = new URLSearchParams({ district_id: districtId });
    if (localityId) query.set("locality_id", localityId);
    if (search) query.set("search", search);
    return fetchLocationDirectory(`/locations/postal-codes?${query.toString()}`);
  },
  reverseGeocode: (payload: {
    latitude: number;
    longitude: number;
    accuracyMeters: number;
    shareWithConfiguredProvider: true;
  }) =>
    request<{
      countryCode: string;
      stateName: string | null;
      districtName: string | null;
      subDistrictName: string | null;
      cityName: string | null;
      villageName: string | null;
      localityName: string | null;
      wardName: string | null;
      pinCode: string | null;
      accuracyMeters: number;
      isAccurate: boolean;
      source: string;
      attribution: string;
    }>("/locations/reverse-geocode", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  mapPreview: (
    payload: {
      latitude: number;
      longitude: number;
      accuracyMeters: number;
      shareWithConfiguredProvider: true;
    },
    signal?: AbortSignal,
  ) => requestImage("/locations/map-preview", payload, signal),
  saveAddress: (payload: CitizenAddressPayload) =>
    request<{ saved: boolean; locationMethod: string }>("/citizens/address", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  electoralDetails: (signal?: AbortSignal) =>
    request<{
      assemblyConstituency: string | null;
      parliamentaryConstituency: string | null;
      electoralDistrict: string | null;
      pollingStationNumber: string | null;
      pollingStationName: string | null;
      pollingStationAddress: string | null;
      electoralRollVerificationStatus: string;
      electoralDetailsStatus: string;
    }>("/citizens/electoral-details", { signal }),
};

export const consentApi = {
  recordConsent: (payload: { accepted: boolean; policyVersion: string }) =>
    request<{ consentGranted: boolean; policyVersion: string; timestamp: string }>("/consents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  withdrawAndDeleteBiometrics: () =>
    request<{ deleted: boolean }>("/biometrics", { method: "DELETE" }),
};

export const enrollmentApi = {
  enrollBiometric: (payload: { modality: "face" | "iris"; imageBase64: string }) =>
    request<{
      enrolled: boolean;
      modality: "face" | "iris";
      qualityScore?: number;
      modelVersion?: string;
      detail: string;
    }>("/biometrics/enrollment", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const verificationApi = {
  startSession: (electionId: string) =>
    request<VerificationSession>("/verification-sessions", {
      method: "POST",
      body: JSON.stringify({ electionId }),
    }),
  getSession: (sessionId: string) =>
    request<VerificationSession>(`/verification-sessions/${encodeURIComponent(sessionId)}`),
  submitFace: (sessionId: string, imageBase64: string) =>
    request<BiometricCheckResult>(
      `/verification-sessions/${encodeURIComponent(sessionId)}/face`,
      {
        method: "POST",
        body: JSON.stringify({ imageBase64 }),
      },
    ),
  submitLiveness: (sessionId: string, framesBase64: string[]) =>
    request<BiometricCheckResult>(
      `/verification-sessions/${encodeURIComponent(sessionId)}/liveness`,
      {
        method: "POST",
        body: JSON.stringify({ framesBase64 }),
      },
    ),
  submitIris: (sessionId: string, imageBase64: string) =>
    request<BiometricCheckResult>(
      `/verification-sessions/${encodeURIComponent(sessionId)}/iris`,
      {
        method: "POST",
        body: JSON.stringify({ imageBase64 }),
      },
    ),
};

export const electionApi = {
  list: (signal?: AbortSignal) => request<Election[]>("/elections", { signal }),
  get: (electionId: string, signal?: AbortSignal) =>
    request<Election>(`/elections/${encodeURIComponent(electionId)}`, { signal }),
  listConstituencies: (signal?: AbortSignal) =>
    request<Constituency[]>("/constituencies", { signal }),
  castBallot: (
    electionId: string,
    payload: { candidateId: string; verificationSessionId: string },
  ) =>
    request<VoteReceipt>(`/elections/${encodeURIComponent(electionId)}/ballots`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getReceipt: (receiptId: string) =>
    request<VoteReceipt>(`/receipts/${encodeURIComponent(receiptId)}`),
  getResults: (electionId: string) =>
    request<ElectionResults>(`/elections/${encodeURIComponent(electionId)}/results`),
};

export const adminApi = {
  getOverview: () => request<AdminOverviewStats>("/admin/overview"),
  listVoters: () => request<UserProfile[]>("/admin/voters"),
  addRollEntry: (payload: Pick<CitizenRegistrationProfile, "fullName" | "voterId" | "dateOfBirth">) =>
    request<{ id: string; voterId: string }>("/admin/electoral-roll", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateVoter: (voterId: string, payload: Partial<UserProfile>) =>
    request<UserProfile>(`/admin/voters/${encodeURIComponent(voterId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  listElections: () => request<Election[]>("/admin/elections"),
  createElection: (payload: {
    title: string;
    scope: ElectionScope;
    constituency?: string;
    description: string;
    instructions: string;
    startsAt: string;
    endsAt: string;
    notaEnabled?: boolean;
  }) =>
    request<Election>("/admin/elections", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  closeElection: (electionId: string) =>
    request<Election>(`/admin/elections/${encodeURIComponent(electionId)}/close`, {
      method: "POST",
    }),
  publishResults: (electionId: string) =>
    request<Election>(`/admin/elections/${encodeURIComponent(electionId)}/publish-results`, {
      method: "POST",
    }),
  addCandidate: (
    electionId: string,
    payload: { name: string; partyOrAffiliation: string; bio: string; constituencyName?: string },
  ) =>
    request<ElectionCandidate>(
      `/admin/elections/${encodeURIComponent(electionId)}/candidates`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    ),
  listConstituencies: () => request<Constituency[]>("/admin/constituencies"),
  listPollingStations: () => request<PollingStation[]>("/admin/polling-stations"),
};

export const pollingOfficerApi = {
  getStation: () => request<PollingStation>("/polling-officer/station"),
  lookupVoter: (voterId: string) =>
    request<UserProfile>(`/polling-officer/voters/${encodeURIComponent(voterId)}`),
  recordAssistance: (payload: { voterId: string; reason: string; pathway: string }) =>
    request<{ recorded: boolean }>("/polling-officer/assistance", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  reportIncident: (payload: { summary: string; severity: string }) =>
    request<{ id: string }>("/polling-officer/incidents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const candidatePortalApi = {
  getMyNominations: () => request<ElectionCandidate[]>("/candidate/nominations"),
  submitNomination: (payload: {
    electionId: string;
    name: string;
    partyOrAffiliation: string;
    constituencyName: string;
    bio: string;
  }) =>
    request<ElectionCandidate>("/candidate/nominations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const auditorApi = {
  listEvents: () => request<AuditEvent[]>("/auditor/events"),
  getIntegrity: () => request<IntegritySummary>("/auditor/integrity"),
  exportUrl: () => `${API_V1}/auditor/exports`,
};

export const securityOpsApi = {
  listIncidents: () => request<SecurityIncident[]>("/security/incidents"),
  updateIncident: (id: string, status: SecurityIncident["status"]) =>
    request<SecurityIncident>(`/security/incidents/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

export const researchApi = {
  listExperiments: () => request<ExperimentRun[]>("/research/experiments"),
  getMetrics: (experimentId: string) =>
    request<ExperimentMetrics>(
      `/research/experiments/${encodeURIComponent(experimentId)}/metrics`,
    ),
  exportCsvUrl: (experimentId: string) =>
    `${API_V1}/research/experiments/${encodeURIComponent(experimentId)}/export.csv`,
};
