import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "../src/locales/i18n";
import { ApiError, authApi } from "../src/services/api";
import type { UserProfile } from "../src/types";
import { useAuthStore } from "../src/stores/authStore";
import { ProtectedRoute, RoleRoute } from "../src/routes/ProtectedRoute";
import { LoginPage } from "../src/pages/auth/LoginPage";
import { RegisterPage } from "../src/pages/auth/RegisterPage";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  useAuthStore.getState().clearAuth();
});

function renderWithRouter(ui: React.ReactNode, initialEntries = ["/"]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const citizen: UserProfile = {
  id: "synthetic-citizen",
  email: "citizen@example.test",
  fullName: "Test Citizen",
  role: "citizen",
  isActive: true,
  consentGranted: false,
  faceEnrolled: false,
  irisEnrolled: false,
  createdAt: "2026-12-02T00:00:00Z",
};

function fillProfileDetails() {
  fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Test Citizen" } });
  fireEvent.change(screen.getByLabelText(/EPIC number/), { target: { value: "abc1234567" } });
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "1995-02-01" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /acknowledge/i }));
}

function fillLogin() {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "Citizen@Example.Test" } });
  fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
    target: { value: "long-test-password" },
  });
}

function fillRegistration() {
  fillProfileDetails();
  fillLogin();
  fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "long-test-password" } });
}

async function registrationButton() {
  const button = screen.getByRole("button", { name: "Create account" });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

describe("authentication and route guards", () => {
  it("offers development-only demo role sessions for every portal", () => {
    vi.stubEnv("DEV", true);
    renderWithRouter(<LoginPage />);

    expect(
      screen.getByText(/Sign in with your email address and password/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Citizen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Election Authority" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Polling Officer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Candidate" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Auditor" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Security Officer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Researcher" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Administrator" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Auditor" }));
    expect(useAuthStore.getState().user?.role).toBe("auditor");
  });

  it("redirects unauthenticated users from protected routes to /login", () => {
    useAuthStore.getState().setInitialized(true);
    renderWithRouter(
      <Routes>
        <Route element={<div>Login Page</div>} path="/login" />
        <Route element={<ProtectedRoute />}>
          <Route element={<div>Voter Portal</div>} path="/voter" />
        </Route>
      </Routes>,
      ["/voter"],
    );

    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("redirects voters away from administrator routes to /unauthorized", () => {
    useAuthStore.getState().setUser({
      id: "u1",
      email: "voter@edu.test",
      fullName: "Test Voter",
      role: "voter",
      isActive: true,
      consentGranted: false,
      faceEnrolled: false,
      irisEnrolled: false,
      createdAt: new Date().toISOString(),
    });

    renderWithRouter(
      <Routes>
        <Route element={<div>Unauthorized Page</div>} path="/unauthorized" />
        <Route element={<RoleRoute allowedRoles={["administrator"]} />}>
          <Route element={<div>Admin Portal</div>} path="/admin" />
        </Route>
      </Routes>,
      ["/admin"],
    );

    expect(screen.getByText("Unauthorized Page")).toBeInTheDocument();
  });

  it("shows a clear setup error when Supabase auth is not configured", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    renderWithRouter(<LoginPage />);

    fillLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY/i,
    );
  });

  it("requires a full name before starting citizen registration", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    renderWithRouter(<RegisterPage />);

    fireEvent.click(await registrationButton());
    expect(screen.getByRole("alert")).toHaveTextContent(/Enter your full name/i);
  });

  it("requires a valid phone number only if one is entered", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    const signUp = vi.spyOn(authApi, "signUpCitizen");
    renderWithRouter(<RegisterPage />);

    fillRegistration();
    fireEvent.change(screen.getByLabelText(/Indian mobile number/), {
      target: { value: "12345" },
    });
    fireEvent.click(await registrationButton());

    expect(screen.getByRole("alert")).toHaveTextContent(/valid 10-digit Indian mobile number/i);
    expect(signUp).not.toHaveBeenCalled();
  });

  it("rejects a short password and mismatching confirmation before sign-up", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    const signUp = vi.spyOn(authApi, "signUpCitizen");
    renderWithRouter(<RegisterPage />);

    fillRegistration();
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), { target: { value: "short" } });
    const button = await registrationButton();
    fireEvent.click(button);
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 10 characters/i);
    fireEvent.change(screen.getByLabelText("Password", { exact: true }), { target: { value: "different-password" } });
    fireEvent.click(button);
    expect(screen.getByRole("alert")).toHaveTextContent(/Passwords do not match/i);
    expect(signUp).not.toHaveBeenCalled();
  });

  it("requests email confirmation without a phone number or an application profile write", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    const registerProfile = vi.spyOn(authApi, "registerCitizenProfile");
    const signUp = vi.spyOn(authApi, "signUpCitizen").mockResolvedValue(null);
    renderWithRouter(<RegisterPage />);

    fillRegistration();
    expect(screen.getByLabelText(/Indian mobile number/)).not.toBeRequired();
    expect(screen.queryByText(/Residential location/i)).not.toBeInTheDocument();
    fireEvent.click(await registrationButton());

    expect(await screen.findByText(/Check your inbox for a confirmation link/i)).toBeInTheDocument();
    expect(signUp).toHaveBeenCalledWith("citizen@example.test", "long-test-password");
    expect(registerProfile).not.toHaveBeenCalled();
  });

  it("explains when the provider cannot send a confirmation email", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    const signUp = vi.spyOn(authApi, "signUpCitizen").mockRejectedValue({
      code: "email_address_not_authorized",
    });
    renderWithRouter(<RegisterPage />);

    fillRegistration();
    fireEvent.click(await registrationButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not send a confirmation email/i);
    expect(signUp).toHaveBeenCalledOnce();
  });

  it("completes the citizen profile after returning with a confirmed email", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue("citizen@example.test");
    const signUp = vi.spyOn(authApi, "signUpCitizen");
    const registerProfile = vi.spyOn(authApi, "registerCitizenProfile").mockResolvedValue({
      user: citizen,
      message: "Profile created",
    });
    renderWithRouter(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/citizen" element={<div>Citizen Portal</div>} />
      </Routes>,
      ["/register"],
    );

    const complete = await screen.findByRole("button", { name: "Complete profile" });
    expect(screen.getByLabelText("Email address")).toBeRequired();
    expect(screen.getByLabelText("Email address")).toHaveValue("citizen@example.test");
    expect(screen.queryByLabelText("Password", { exact: true })).not.toBeInTheDocument();
    fillProfileDetails();
    fireEvent.click(complete);

    expect(await screen.findByText("Citizen Portal")).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
    expect(registerProfile).toHaveBeenCalledWith({
      email: "citizen@example.test",
      fullName: "Test Citizen",
      dateOfBirth: "1995-02-01",
      voterId: "ABC1234567",
      legacyEpicReviewRequested: false,
      privacyAccepted: true,
    });
  });

  it("saves an optional phone number when sign-up returns a confirmed session", async () => {
    vi.spyOn(authApi, "getRegistrationSessionEmail").mockResolvedValue(null);
    vi.spyOn(authApi, "signUpCitizen").mockResolvedValue("citizen@example.test");
    const registerProfile = vi.spyOn(authApi, "registerCitizenProfile").mockResolvedValue({
      user: citizen,
      message: "Profile created",
    });
    renderWithRouter(<RegisterPage />);

    fillRegistration();
    fireEvent.change(screen.getByLabelText(/Indian mobile number/), {
      target: { value: "9876543210" },
    });
    fireEvent.click(await registrationButton());

    await waitFor(() => {
      expect(registerProfile).toHaveBeenCalledWith(expect.objectContaining({
        mobile: "+919876543210",
      }));
    });
  });

  it("uses email and password to sign in and opens the citizen portal", async () => {
    const signIn = vi.spyOn(authApi, "authenticateCitizen").mockResolvedValue(citizen);
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/citizen" element={<div>Citizen Portal</div>} />
      </Routes>,
      ["/login"],
    );

    expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();
    fillLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Citizen Portal")).toBeInTheDocument();
    expect(signIn).toHaveBeenCalledWith("citizen@example.test", "long-test-password");
  });

  it("directs an authenticated citizen to complete an unfinished profile", async () => {
    vi.spyOn(authApi, "authenticateCitizen").mockRejectedValue(
      new ApiError(403, "PROFILE_NOT_PROVISIONED", "Profile missing"),
    );
    renderWithRouter(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<div>Profile Setup</div>} />
      </Routes>,
      ["/login"],
    );

    fillLogin();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Profile Setup")).toBeInTheDocument();
  });
});
