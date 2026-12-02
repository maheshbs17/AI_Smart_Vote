import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import "./locales/i18n";
import { Navbar } from "./components/layout/Navbar";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderNavbar(initialEntries = ["/"]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <Navbar />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("application API status and navigation", () => {
  it("does not display an API connection status on the home page", () => {
    renderNavbar();

    expect(screen.queryByTestId("api-status")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/API connected|Checking API connection|API unavailable/i),
    ).not.toBeInTheDocument();
  });

  it("does not display an API connection status on other routes", () => {
    renderNavbar(["/about"]);

    expect(screen.queryByTestId("api-status")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/API connected|Checking API connection|API unavailable/i),
    ).not.toBeInTheDocument();
  });
});
