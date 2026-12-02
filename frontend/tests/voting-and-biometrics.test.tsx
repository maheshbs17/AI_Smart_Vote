import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "../src/locales/i18n";
import { DigitalBallotPage } from "../src/pages/voter/DigitalBallotPage";
import { VoteConfirmationPage } from "../src/pages/voter/VoteConfirmationPage";
import { ResearchDashboardPage } from "../src/pages/research/ResearchDashboardPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderWithQuery(ui: React.ReactNode, initialEntries = ["/"]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("digital ballot, confirmation, and research evaluation", () => {
  it("allows neutral candidate selection, confirmation, and displays generic receipt without candidate choice", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/ballots")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              receiptId: "RCPT-9821-ANON",
              electionId: "el-1",
              electionTitle: "Student Council 2026",
              recordedAt: "2026-11-30T10:00:00Z",
              status: "recorded",
            }),
            { status: 201, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            id: "el-1",
            title: "Student Council 2026",
            description: "Annual council mock election",
            instructions: "Select one candidate.",
            status: "open",
            startsAt: "2026-11-01T00:00:00Z",
            endsAt: "2026-12-01T00:00:00Z",
            candidates: [
              {
                id: "c1",
                electionId: "el-1",
                name: "Candidate Alpha",
                partyOrAffiliation: "Engineering",
                bio: "Focus on open labs.",
              },
              {
                id: "c2",
                electionId: "el-1",
                name: "Candidate Beta",
                partyOrAffiliation: "Sciences",
                bio: "Focus on library access.",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQuery(
      <Routes>
        <Route element={<DigitalBallotPage />} path="/voter/ballot/:electionId" />
        <Route element={<VoteConfirmationPage />} path="/voter/confirmation" />
      </Routes>,
      ["/voter/ballot/el-1?session=sess-1"],
    );

    await waitFor(() => {
      expect(screen.getByText("Candidate Alpha")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("Candidate Alpha"));
    fireEvent.click(screen.getByRole("button", { name: /Review Selection/i }));
    fireEvent.click(screen.getByRole("button", { name: /Confirm & Cast Ballot/i }));

    await waitFor(() => {
      expect(screen.getByText("Vote Successfully Recorded")).toBeInTheDocument();
    });
    expect(screen.getByText("RCPT-9821-ANON")).toBeInTheDocument();
    expect(screen.queryByText("Candidate Alpha")).not.toBeInTheDocument();
  });

  it("displays Evaluation pending in ResearchDashboardPage when backend endpoints are unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ detail: "Not Found" }), { status: 404 })),
    );

    renderWithQuery(<ResearchDashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Evaluation Pending")).toBeInTheDocument();
    });
  });
});
