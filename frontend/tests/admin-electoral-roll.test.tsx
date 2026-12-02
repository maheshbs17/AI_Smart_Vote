import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { AdminVotersPage } from "../src/pages/admin/AdminVotersPage";
import { createDemoProfile, DEMO_ROLES } from "../src/services/demoAuth";
import { useAuthStore } from "../src/stores/authStore";

it("adds and reviews a demo citizen without making an admin API call", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const authority = DEMO_ROLES.find(({ role }) => role === "election_authority")!;
  useAuthStore.getState().setDemoUser(createDemoProfile(authority));
  try {
    render(
      <MemoryRouter initialEntries={["/authority/voters"]}>
        <AdminVotersPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Add Demo Citizen" }));

    const newCitizen = within(screen.getByRole("row", { name: /^Demo Citizen 1\b/ }));
    expect(newCitizen.getByText("Pending Review")).toBeInTheDocument();
    fireEvent.click(newCitizen.getByRole("button", { name: "Verify Demo Roll" }));
    expect(newCitizen.getByText("Demo Roll Verified")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    cleanup();
    vi.unstubAllGlobals();
    useAuthStore.getState().clearAuth();
  }
});
