import type { UserProfile } from "../types";

export function getPortalPath(role: UserProfile["role"]): string {
  if (role === "election_authority" || role === "administrator") return "/authority";
  if (role === "polling_officer") return "/polling-officer";
  if (role === "candidate") return "/candidate";
  if (role === "auditor") return "/auditor";
  if (role === "security_officer") return "/security-ops";
  if (role === "researcher") return "/research";
  return "/citizen";
}
