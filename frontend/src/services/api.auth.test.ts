import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("./supabase", () => ({
  getSupabaseClient: () => ({ auth: authMocks }),
  isSupabaseConfigured: () => true,
}));

import { ApiError, authApi, consentApi, electionApi } from "./api";
import { createDemoProfile, DEMO_ROLES } from "./demoAuth";
import { useAuthStore } from "../stores/authStore";

const email = "citizen@example.test";
const password = "a-test-password";
const authUser = { email, email_confirmed_at: "2026-12-02T00:00:00Z" };
const profile = { id: "synthetic-user", email, role: "citizen" };

describe("citizen email and password authentication", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    authMocks.getSession.mockResolvedValue({
      data: { session: { access_token: "test-token", user: authUser } },
      error: null,
    });
    authMocks.signInWithPassword.mockResolvedValue({ data: { user: authUser }, error: null });
    authMocks.signOut.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    useAuthStore.getState().clearAuth();
    vi.unstubAllGlobals();
  });

  it("sends credentials only to Supabase during sign-up and requests a confirmation link", async () => {
    authMocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(authApi.signUpCitizen(email, password)).resolves.toBeNull();
    expect(authMocks.signUp).toHaveBeenCalledWith({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/register` },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses a confirmed email from the session when a confirmation link returns", async () => {
    await expect(authApi.getRegistrationSessionEmail()).resolves.toBe(email);
    authMocks.getSession.mockResolvedValue({
      data: { session: { user: { email, email_confirmed_at: null } } },
      error: null,
    });
    await expect(authApi.getRegistrationSessionEmail()).resolves.toBeNull();
  });

  it.each(["citizen", "voter"])("loads the provisioned %s profile after password sign-in", async (role) => {
    const signedInProfile = { ...profile, role };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(signedInProfile));
    vi.stubGlobal("fetch", fetchMock);

    await expect(authApi.authenticateCitizen(email, password)).resolves.toEqual(signedInProfile);

    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({ email, password });
    expect(authMocks.signUp).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/auth/me",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("keeps the confirmed session for an unfinished citizen profile", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json({ code: "PROFILE_NOT_PROVISIONED", detail: "profile missing" }, { status: 403 }),
    ));

    await expect(authApi.authenticateCitizen(email, password)).rejects.toMatchObject({
      code: "PROFILE_NOT_PROVISIONED",
    });
    expect(authMocks.signOut).not.toHaveBeenCalled();
  });

  it("rejects official profiles through citizen sign-in", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      Response.json({ ...profile, role: "administrator" }),
    ));

    await expect(authApi.authenticateCitizen(email, password)).rejects.toMatchObject({
      code: "CITIZEN_ROLE_REQUIRED",
    });
    expect(authMocks.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("posts the citizen profile without a password or a required phone field", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ user: profile }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const details = {
      email,
      fullName: "Synthetic Citizen",
      voterId: "ABC1234567",
      dateOfBirth: "1995-02-01",
      legacyEpicReviewRequested: false,
      privacyAccepted: true as const,
    };

    await authApi.registerCitizenProfile(details);

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/auth/register", expect.objectContaining({
      method: "POST",
      body: JSON.stringify(details),
    }));
  });

  it("allows only public read-only election data in demo mode", async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Response("[]", {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    useAuthStore.getState().setDemoUser(createDemoProfile(DEMO_ROLES[0]));

    await electionApi.list();
    await electionApi.listConstituencies();
    await electionApi.getResults("published-election");

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/v1/elections",
      "/api/v1/constituencies",
      "/api/v1/elections/published-election/results",
    ]);
  });

  it("keeps consent writes blocked in demo mode without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    useAuthStore.getState().setDemoUser(createDemoProfile(DEMO_ROLES[0]));

    await expect(
      consentApi.recordConsent({ accepted: true, policyVersion: "2026.1" }),
    ).rejects.toMatchObject({ code: "DEMO_MODE", status: 403 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not report service unavailability as a missing endpoint", () => {
    expect(new ApiError(503, "SERVICE_UNAVAILABLE", "Try again later.").isEndpointUnavailable).toBe(false);
  });
});
