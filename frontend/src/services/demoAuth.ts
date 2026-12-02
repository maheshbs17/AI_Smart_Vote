import type { UserProfile, UserRole } from "../types";

export interface DemoRole {
  role: UserRole;
  label: string;
  email: string;
  target: string;
}

export const DEMO_ROLES: DemoRole[] = [
  { role: "citizen", label: "Citizen", email: "citizen@demo.local", target: "/citizen" },
  { role: "election_authority", label: "Election Authority", email: "authority@demo.local", target: "/authority" },
  { role: "polling_officer", label: "Polling Officer", email: "officer@demo.local", target: "/polling-officer" },
  { role: "candidate", label: "Candidate", email: "candidate@demo.local", target: "/candidate" },
  { role: "auditor", label: "Auditor", email: "auditor@demo.local", target: "/auditor" },
  { role: "security_officer", label: "Security Officer", email: "security@demo.local", target: "/security-ops" },
  { role: "researcher", label: "Researcher", email: "researcher@demo.local", target: "/research" },
  { role: "administrator", label: "Administrator", email: "administrator@demo.local", target: "/authority" },
];

export const DEMO_PASSWORD = "DemoVote123!";

export function createDemoProfile(role: DemoRole): UserProfile {
  const now = new Date().toISOString();
  return {
    id: `demo-${role.role}`,
    email: role.email,
    fullName: `Demo ${role.label}`,
    role: role.role,
    isActive: true,
    consentGranted: false,
    faceEnrolled: false,
    irisEnrolled: false,
    createdAt: now,
  };
}
