import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "../src/locales/i18n";
import { BiometricEnrollmentPage } from "../src/pages/voter/BiometricEnrollmentPage";
import { createDemoProfile, DEMO_ROLES } from "../src/services/demoAuth";
import { useAuthStore } from "../src/stores/authStore";

vi.mock("../src/components/webcam/WebcamPreview", () => ({
  WebcamPreview: ({ onCapture, captureLabel }: { captureLabel: string; onCapture?: (image: string) => void }) =>
    onCapture ? <button onClick={() => onCapture("test-only-frame")}>{captureLabel}</button> : <div>Camera preview</div>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useAuthStore.getState().clearAuth();
});

it("lets demo citizens practice both captures without uploading images or enrolling templates", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  useAuthStore.getState().setDemoUser(createDemoProfile(DEMO_ROLES[0]));
  render(<BiometricEnrollmentPage />);

  const start = screen.getByRole("button", { name: "Start Camera Practice" });
  expect(start).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(start);
  expect(screen.getByText("Camera preview")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Continue to Face Practice" }));
  fireEvent.click(screen.getByRole("button", { name: "Practice Face Capture" }));
  expect(screen.getByRole("status")).toHaveTextContent("Face practice frame captured and discarded.");
  fireEvent.click(screen.getByRole("button", { name: "Continue to Iris Practice" }));
  fireEvent.click(screen.getByRole("button", { name: "Practice Iris Capture" }));
  expect(screen.getByRole("status")).toHaveTextContent("Iris practice frame captured and discarded.");
  fireEvent.click(screen.getByRole("button", { name: "View Practice Summary" }));
  expect(screen.getByText(/Enrollment status: no templates created/)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(useAuthStore.getState().user).toMatchObject({ consentGranted: false, faceEnrolled: false, irisEnrolled: false });
});
