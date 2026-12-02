import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Eye,
  FileCheck2,
  Fingerprint,
  FlaskConical,
  LayoutDashboard,
  MapPin,
  ScanFace,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  Vote,
} from "lucide-react";

import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ToastContainer } from "./components/ui/ToastContainer";
import { Skeleton } from "./components/ui/Skeleton";
import { PublicLayout } from "./layouts/PublicLayout";
import { PortalLayout } from "./layouts/PortalLayout";
import { ProtectedRoute, RoleRoute } from "./routes/ProtectedRoute";
import { ApiError, authApi } from "./services/api";
import { getSupabaseClient, isSupabaseConfigured } from "./services/supabase";
import { useAuthStore } from "./stores/authStore";
import { useUiStore } from "./stores/uiStore";

// Public pages (17 pages)
const HomePage = lazy(() => import("./pages/public/HomePage").then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import("./pages/public/AboutPage").then((m) => ({ default: m.AboutPage })));
const UpcomingElectionsPage = lazy(() => import("./pages/public/UpcomingElectionsPage").then((m) => ({ default: m.UpcomingElectionsPage })));
const ElectionSchedulePage = lazy(() => import("./pages/public/ElectionSchedulePage").then((m) => ({ default: m.ElectionSchedulePage })));
const ConstituenciesPage = lazy(() => import("./pages/public/ConstituenciesPage").then((m) => ({ default: m.ConstituenciesPage })));
const VoterInformationPage = lazy(() => import("./pages/public/VoterInformationPage").then((m) => ({ default: m.VoterInformationPage })));
const CandidateInformationPage = lazy(() => import("./pages/public/CandidateInformationPage").then((m) => ({ default: m.CandidateInformationPage })));
const FeaturesPage = lazy(() => import("./pages/public/FeaturesPage").then((m) => ({ default: m.FeaturesPage })));
const HowItWorksPage = lazy(() => import("./pages/public/HowItWorksPage").then((m) => ({ default: m.HowItWorksPage })));
const SecurityPage = lazy(() => import("./pages/public/SecurityPage").then((m) => ({ default: m.SecurityPage })));
const TransparencyPage = lazy(() => import("./pages/public/TransparencyPage").then((m) => ({ default: m.TransparencyPage })));
const PublishedResultsPage = lazy(() => import("./pages/public/PublishedResultsPage").then((m) => ({ default: m.PublishedResultsPage })));
const AccessibilityPage = lazy(() => import("./pages/public/AccessibilityPage").then((m) => ({ default: m.AccessibilityPage })));
const FaqPage = lazy(() => import("./pages/public/FaqPage").then((m) => ({ default: m.FaqPage })));
const ContactPage = lazy(() => import("./pages/public/ContactPage").then((m) => ({ default: m.ContactPage })));
const TermsPage = lazy(() => import("./pages/public/TermsPage").then((m) => ({ default: m.TermsPage })));
const PrivacyPolicyPage = lazy(() => import("./pages/public/PrivacyPolicyPage").then((m) => ({ default: m.PrivacyPolicyPage })));

// Auth pages
const LoginPage = lazy(() => import("./pages/auth/LoginPage").then((m) => ({ default: m.LoginPage })));
const OfficialLoginPage = lazy(() => import("./pages/auth/OfficialLoginPage").then((m) => ({ default: m.OfficialLoginPage })));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
const AccountRecoveryPage = lazy(() => import("./pages/auth/AccountRecoveryPage").then((m) => ({ default: m.AccountRecoveryPage })));
const SessionExpiredPage = lazy(() => import("./pages/auth/SessionExpiredPage").then((m) => ({ default: m.SessionExpiredPage })));
const UnauthorizedPage = lazy(() => import("./pages/auth/UnauthorizedPage").then((m) => ({ default: m.UnauthorizedPage })));

// Citizen / Voter pages
const VoterDashboardPage = lazy(() => import("./pages/voter/VoterDashboardPage").then((m) => ({ default: m.VoterDashboardPage })));
const VoterProfilePage = lazy(() => import("./pages/voter/VoterProfilePage").then((m) => ({ default: m.VoterProfilePage })));
const BiometricEnrollmentPage = lazy(() => import("./pages/voter/BiometricEnrollmentPage").then((m) => ({ default: m.BiometricEnrollmentPage })));
const VoterElectionsPage = lazy(() => import("./pages/voter/VoterElectionsPage").then((m) => ({ default: m.VoterElectionsPage })));
const VoterStatusPage = lazy(() => import("./pages/voter/VoterStatusPage").then((m) => ({ default: m.VoterStatusPage })));
const VoterSettingsPage = lazy(() => import("./pages/voter/VoterSettingsPage").then((m) => ({ default: m.VoterSettingsPage })));
const BiometricVerificationPage = lazy(() => import("./pages/voter/BiometricVerificationPage").then((m) => ({ default: m.BiometricVerificationPage })));
const DigitalBallotPage = lazy(() => import("./pages/voter/DigitalBallotPage").then((m) => ({ default: m.DigitalBallotPage })));
const VoteConfirmationPage = lazy(() => import("./pages/voter/VoteConfirmationPage").then((m) => ({ default: m.VoteConfirmationPage })));

// Election Authority / Admin pages
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })));
const AdminVotersPage = lazy(() => import("./pages/admin/AdminVotersPage").then((m) => ({ default: m.AdminVotersPage })));
const AdminCandidatesPage = lazy(() => import("./pages/admin/AdminCandidatesPage").then((m) => ({ default: m.AdminCandidatesPage })));
const AdminElectionsPage = lazy(() => import("./pages/admin/AdminElectionsPage").then((m) => ({ default: m.AdminElectionsPage })));
const AdminConstituenciesPage = lazy(() => import("./pages/admin/AdminConstituenciesPage").then((m) => ({ default: m.AdminConstituenciesPage })));
const AdminSecurityPage = lazy(() => import("./pages/admin/AdminSecurityPage").then((m) => ({ default: m.AdminSecurityPage })));
const AdminSettingsPage = lazy(() => import("./pages/admin/AdminSettingsPage").then((m) => ({ default: m.AdminSettingsPage })));

// Polling Officer, Candidate, Security Ops
const PollingOfficerDashboardPage = lazy(() => import("./pages/polling-officer/PollingOfficerDashboardPage").then((m) => ({ default: m.PollingOfficerDashboardPage })));
const CandidatePortalPage = lazy(() => import("./pages/candidate/CandidatePortalPage").then((m) => ({ default: m.CandidatePortalPage })));
const SecurityOpsDashboardPage = lazy(() => import("./pages/security/SecurityOpsDashboardPage").then((m) => ({ default: m.SecurityOpsDashboardPage })));

// Auditor pages
const AuditorOverviewPage = lazy(() => import("./pages/auditor/AuditorOverviewPage").then((m) => ({ default: m.AuditorOverviewPage })));
const AuditorLogsPage = lazy(() => import("./pages/auditor/AuditorLogsPage").then((m) => ({ default: m.AuditorLogsPage })));
const AuditorIntegrityPage = lazy(() => import("./pages/auditor/AuditorIntegrityPage").then((m) => ({ default: m.AuditorIntegrityPage })));

// Research pages
const ResearchDashboardPage = lazy(() => import("./pages/research/ResearchDashboardPage").then((m) => ({ default: m.ResearchDashboardPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) return false;
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});

function PageLoader() {
  return (
    <div className="mx-auto max-w-5xl p-8">
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function CitizenPortalShell({ basePath = "/citizen" }: { basePath?: string }) {
  const { t } = useTranslation();
  const links = [
    { to: basePath, label: t("nav.voter.dashboard"), icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: `${basePath}/profile`, label: t("nav.voter.profile"), icon: <User className="h-4 w-4" /> },
    { to: `${basePath}/enrollment`, label: t("nav.voter.enrollment"), icon: <Fingerprint className="h-4 w-4" /> },
    { to: `${basePath}/elections`, label: t("nav.voter.elections"), icon: <Vote className="h-4 w-4" /> },
    { to: `${basePath}/status`, label: t("nav.voter.votingStatus"), icon: <CheckCircle2 className="h-4 w-4" /> },
    { to: `${basePath}/results`, label: t("nav.voter.results"), icon: <BarChart3 className="h-4 w-4" /> },
    { to: `${basePath}/settings`, label: t("nav.voter.settings"), icon: <Settings className="h-4 w-4" /> },
  ];
  return <PortalLayout links={links} roleLabel="Citizen & Voter Portal" />;
}

function AuthorityPortalShell({ basePath = "/authority" }: { basePath?: string }) {
  const { t } = useTranslation();
  const links = [
    { to: basePath, label: t("nav.admin.dashboard"), icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: `${basePath}/voters`, label: "Electoral Roll", icon: <Users className="h-4 w-4" /> },
    { to: `${basePath}/constituencies`, label: "Constituencies", icon: <MapPin className="h-4 w-4" /> },
    { to: `${basePath}/candidates`, label: t("nav.admin.candidates"), icon: <User className="h-4 w-4" /> },
    { to: `${basePath}/elections`, label: t("nav.admin.elections"), icon: <Vote className="h-4 w-4" /> },
    { to: `${basePath}/security`, label: t("nav.admin.security"), icon: <ShieldAlert className="h-4 w-4" /> },
    { to: `${basePath}/results`, label: t("nav.admin.results"), icon: <BarChart3 className="h-4 w-4" /> },
    { to: `${basePath}/settings`, label: t("nav.admin.settings"), icon: <Settings className="h-4 w-4" /> },
  ];
  return <PortalLayout links={links} roleLabel="Election Authority Portal" />;
}

function PollingOfficerShell() {
  const links = [
    { to: "/polling-officer", label: "Station Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  ];
  return <PortalLayout links={links} roleLabel="Polling Officer Portal" />;
}

function CandidateShell() {
  const links = [
    { to: "/candidate", label: "Nominations", icon: <User className="h-4 w-4" />, end: true },
  ];
  return <PortalLayout links={links} roleLabel="Candidate Portal" />;
}

function AuditorPortalShell() {
  const { t } = useTranslation();
  const links = [
    { to: "/auditor", label: t("nav.auditor.overview"), icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/auditor/logs", label: t("nav.auditor.logs"), icon: <FileCheck2 className="h-4 w-4" /> },
    { to: "/auditor/integrity", label: t("nav.auditor.integrity"), icon: <ShieldCheck className="h-4 w-4" /> },
  ];
  return <PortalLayout links={links} roleLabel="Independent Auditor Portal" />;
}

function SecurityOpsShell() {
  const links = [
    { to: "/security-ops", label: "Security Operations", icon: <ShieldAlert className="h-4 w-4" />, end: true },
  ];
  return <PortalLayout links={links} roleLabel="Security Operations Portal" />;
}

function ResearchPortalShell() {
  const { t } = useTranslation();
  const links = [
    { to: "/research", label: t("nav.research.overview"), icon: <FlaskConical className="h-4 w-4" />, end: true },
    { to: "/research/face", label: t("nav.research.face"), icon: <ScanFace className="h-4 w-4" /> },
    { to: "/research/liveness", label: t("nav.research.liveness"), icon: <Activity className="h-4 w-4" /> },
    { to: "/research/iris", label: t("nav.research.iris"), icon: <Eye className="h-4 w-4" /> },
  ];
  return <PortalLayout links={links} roleLabel="Research & Evaluation Portal" />;
}

function AuthBootstrap() {
  const setUser = useAuthStore((state) => state.setUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setInitialized = useAuthStore((state) => state.setInitialized);
  const addToast = useUiStore((state) => state.addToast);

  useEffect(() => {
    if (useAuthStore.getState().isDemo) {
      setInitialized(true);
      return;
    }
    if (!isSupabaseConfigured()) {
      setInitialized(true);
      return;
    }

    let active = true;
    let generation = 0;
    let client: SupabaseClient;
    try {
      client = getSupabaseClient();
    } catch (error) {
      setInitialized(true);
      addToast({
        title: "Supabase configuration is invalid",
        description: error instanceof Error ? error.message : "Check the frontend environment configuration.",
        variant: "error",
      });
      return;
    }

    const syncSession = async (sessionPresent: boolean) => {
      const currentGeneration = ++generation;
      if (useAuthStore.getState().isDemo) {
        setInitialized(true);
        return;
      }
      if (useAuthStore.getState().profileRegistrationPending) {
        setInitialized(true);
        return;
      }
      if (!sessionPresent) {
        clearAuth();
        setInitialized(true);
        return;
      }

      setInitialized(false);
      try {
        const user = await authApi.me();
        if (active && currentGeneration === generation) setUser(user);
      } catch (error) {
        if (active && currentGeneration === generation) {
          clearAuth();
          if (error instanceof ApiError && error.code === "PROFILE_NOT_PROVISIONED") return;
          addToast({
            title: "Could not restore the application profile",
            description: error instanceof Error ? error.message : "Check the API and Supabase configuration.",
            variant: "error",
          });
        }
      } finally {
        if (active && currentGeneration === generation) setInitialized(true);
      }
    };

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => void syncSession(Boolean(session)), 0);
    });

    void client.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        return syncSession(Boolean(data.session));
      })
      .catch(() => {
        if (active) {
          clearAuth();
          setInitialized(true);
          addToast({
            title: "Could not restore the Supabase session",
            description: "Check the Supabase project configuration and try again.",
            variant: "error",
          });
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [addToast, clearAuth, setInitialized, setUser]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthBootstrap />
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public & Auth Routes */}
              <Route element={<PublicLayout />}>
                <Route element={<HomePage />} path="/" />
                <Route element={<AboutPage />} path="/about" />
                <Route element={<UpcomingElectionsPage />} path="/upcoming-elections" />
                <Route element={<ElectionSchedulePage />} path="/schedule" />
                <Route element={<ConstituenciesPage />} path="/constituencies" />
                <Route element={<VoterInformationPage />} path="/voter-information" />
                <Route element={<CandidateInformationPage />} path="/candidates" />
                <Route element={<HowItWorksPage />} path="/how-to-vote" />
                <Route element={<HowItWorksPage />} path="/how-it-works" />
                <Route element={<FeaturesPage />} path="/ai-verification" />
                <Route element={<FeaturesPage />} path="/features" />
                <Route element={<SecurityPage />} path="/security" />
                <Route element={<TransparencyPage />} path="/transparency" />
                <Route element={<PublishedResultsPage />} path="/results" />
                <Route element={<AccessibilityPage />} path="/accessibility" />
                <Route element={<FaqPage />} path="/faq" />
                <Route element={<ContactPage />} path="/contact" />
                <Route element={<TermsPage />} path="/terms" />
                <Route element={<PrivacyPolicyPage />} path="/privacy" />

                <Route element={<LoginPage />} path="/login" />
                <Route element={<OfficialLoginPage />} path="/official-login" />
                <Route element={<RegisterPage />} path="/register" />
                <Route element={<ForgotPasswordPage />} path="/forgot-password" />
                <Route element={<ResetPasswordPage />} path="/reset-password" />
                <Route element={<AccountRecoveryPage />} path="/account-recovery" />
                <Route element={<SessionExpiredPage />} path="/session-expired" />
                <Route element={<UnauthorizedPage />} path="/unauthorized" />
              </Route>

              {/* Protected Role Portals */}
              <Route element={<ProtectedRoute />}>
                <Route element={<RoleRoute allowedRoles={["citizen", "voter"]} />}>
                  <Route element={<CitizenPortalShell basePath="/citizen" />} path="/citizen">
                    <Route element={<VoterDashboardPage />} index />
                    <Route element={<VoterProfilePage />} path="profile" />
                    <Route element={<BiometricEnrollmentPage />} path="enrollment" />
                    <Route element={<VoterElectionsPage />} path="elections" />
                    <Route element={<VoterStatusPage />} path="status" />
                    <Route element={<PublishedResultsPage />} path="results" />
                    <Route element={<VoterSettingsPage />} path="settings" />
                    <Route element={<BiometricVerificationPage />} path="verify/:electionId" />
                    <Route element={<DigitalBallotPage />} path="ballot/:electionId" />
                    <Route element={<VoteConfirmationPage />} path="confirmation" />
                  </Route>
                  <Route element={<CitizenPortalShell basePath="/voter" />} path="/voter">
                    <Route element={<VoterDashboardPage />} index />
                    <Route element={<VoterProfilePage />} path="profile" />
                    <Route element={<BiometricEnrollmentPage />} path="enrollment" />
                    <Route element={<VoterElectionsPage />} path="elections" />
                    <Route element={<VoterStatusPage />} path="status" />
                    <Route element={<PublishedResultsPage />} path="results" />
                    <Route element={<VoterSettingsPage />} path="settings" />
                    <Route element={<BiometricVerificationPage />} path="verify/:electionId" />
                    <Route element={<DigitalBallotPage />} path="ballot/:electionId" />
                    <Route element={<VoteConfirmationPage />} path="confirmation" />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["election_authority", "administrator"]} />}>
                  <Route element={<AuthorityPortalShell basePath="/authority" />} path="/authority">
                    <Route element={<AdminDashboardPage />} index />
                    <Route element={<AdminVotersPage />} path="voters" />
                    <Route element={<AdminConstituenciesPage />} path="constituencies" />
                    <Route element={<AdminCandidatesPage />} path="candidates" />
                    <Route element={<AdminElectionsPage />} path="elections" />
                    <Route element={<AdminSecurityPage />} path="security" />
                    <Route element={<PublishedResultsPage />} path="results" />
                    <Route element={<AdminSettingsPage />} path="settings" />
                  </Route>
                  <Route element={<AuthorityPortalShell basePath="/admin" />} path="/admin">
                    <Route element={<AdminDashboardPage />} index />
                    <Route element={<AdminVotersPage />} path="voters" />
                    <Route element={<AdminConstituenciesPage />} path="constituencies" />
                    <Route element={<AdminCandidatesPage />} path="candidates" />
                    <Route element={<AdminElectionsPage />} path="elections" />
                    <Route element={<AdminSecurityPage />} path="security" />
                    <Route element={<PublishedResultsPage />} path="results" />
                    <Route element={<AdminSettingsPage />} path="settings" />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["polling_officer"]} />}>
                  <Route element={<PollingOfficerShell />} path="/polling-officer">
                    <Route element={<PollingOfficerDashboardPage />} index />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["candidate"]} />}>
                  <Route element={<CandidateShell />} path="/candidate">
                    <Route element={<CandidatePortalPage />} index />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["auditor"]} />}>
                  <Route element={<AuditorPortalShell />} path="/auditor">
                    <Route element={<AuditorOverviewPage />} index />
                    <Route element={<AuditorLogsPage />} path="logs" />
                    <Route element={<AuditorIntegrityPage />} path="integrity" />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["security_officer"]} />}>
                  <Route element={<SecurityOpsShell />} path="/security-ops">
                    <Route element={<SecurityOpsDashboardPage />} index />
                  </Route>
                </Route>

                <Route element={<RoleRoute allowedRoles={["researcher"]} />}>
                  <Route element={<ResearchPortalShell />} path="/research">
                    <Route element={<ResearchDashboardPage />} index />
                    <Route element={<ResearchDashboardPage />} path="face" />
                    <Route element={<ResearchDashboardPage />} path="liveness" />
                    <Route element={<ResearchDashboardPage />} path="iris" />
                  </Route>
                </Route>
              </Route>

              <Route element={<Navigate replace to="/" />} path="*" />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <ToastContainer />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
