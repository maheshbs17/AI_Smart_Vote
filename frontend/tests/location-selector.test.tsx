import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import "../src/locales/i18n";

const locationMocks = vi.hoisted(() => ({
  providerInfo: vi.fn(),
  states: vi.fn(),
  districts: vi.fn(),
  subDistricts: vi.fn(),
  cities: vi.fn(),
  villages: vi.fn(),
  localities: vi.fn(),
  wards: vi.fn(),
  gramPanchayats: vi.fn(),
  postalCodes: vi.fn(),
  reverseGeocode: vi.fn(),
  mapPreview: vi.fn(),
}));

vi.mock("../src/services/api", () => ({
  locationApi: locationMocks,
}));

import {
  createEmptyAddressDraft,
  isAddressDraftComplete,
  LocationSelector,
} from "../src/components/auth/LocationSelector";
import type { CitizenAddressDraft } from "../src/types/auth";

function LocationSelectorHarness({
  onChange,
}: {
  onChange?: (address: CitizenAddressDraft) => void;
}) {
  const [value, setValue] = useState(createEmptyAddressDraft);
  return (
    <LocationSelector
      onChange={(address) => {
        setValue(address);
        onChange?.(address);
      }}
      value={value}
    />
  );
}

const stateOption = { id: "state-1", name: "Synthetic State", code: "S1" };
const districtOption = { id: "district-1", name: "Synthetic District", code: "D1" };
const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, "geolocation");

beforeEach(() => {
  locationMocks.providerInfo.mockResolvedValue({
    configured: true,
    providerName: "Synthetic approved provider",
    privacyUrl: "https://example.invalid/privacy",
    mapPreviewAvailable: true,
  });
  locationMocks.mapPreview.mockResolvedValue("blob:synthetic-map");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  if (originalGeolocation) {
    Object.defineProperty(navigator, "geolocation", originalGeolocation);
  } else {
    Reflect.deleteProperty(navigator, "geolocation");
  }
  locationMocks.states.mockResolvedValue([]);
  locationMocks.districts.mockResolvedValue([]);
  locationMocks.subDistricts.mockResolvedValue([]);
  locationMocks.cities.mockResolvedValue([]);
  locationMocks.villages.mockResolvedValue([]);
  locationMocks.localities.mockResolvedValue([]);
  locationMocks.wards.mockResolvedValue([]);
  locationMocks.gramPanchayats.mockResolvedValue([]);
  locationMocks.postalCodes.mockResolvedValue([]);
});

describe("citizen location selection", () => {
  it("identifies complete addresses before they can be saved", () => {
    const address = createEmptyAddressDraft();
    expect(isAddressDraftComplete(address)).toBe(false);
    expect(
      isAddressDraftComplete({
        ...address,
        stateName: "Synthetic State",
        districtName: "Synthetic District",
        settlementType: "city",
        settlementName: "Synthetic City",
        areaType: "urban",
        pinCode: "56001",
        fullAddress: "10 Synthetic Street",
      }),
    ).toBe(false);
    expect(
      isAddressDraftComplete({
        ...address,
        stateName: "Synthetic State",
        districtName: "Synthetic District",
        settlementType: "city",
        settlementName: "Synthetic City",
        areaType: "urban",
        pinCode: "560001",
        fullAddress: "10 Synthetic Street",
      }),
    ).toBe(true);
  });

  it("preserves manual values when switching between location methods", async () => {
    locationMocks.states.mockResolvedValue([]);
    render(<LocationSelectorHarness />);

    fireEvent.change(await screen.findByLabelText("State / Union Territory"), {
      target: { value: "Karnataka" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Automatic GPS/i }));
    fireEvent.click(screen.getByRole("tab", { name: /Manual selection/i }));

    expect(screen.getByLabelText("State / Union Territory")).toHaveValue("Karnataka");
  });

  it("loads child district records only for the selected state", async () => {
    locationMocks.states.mockResolvedValue([stateOption]);
    locationMocks.districts.mockResolvedValue([districtOption]);
    render(<LocationSelectorHarness />);

    fireEvent.change(
      await screen.findByRole("combobox", { name: "State / Union Territory" }),
      { target: { value: stateOption.id } },
    );

    await waitFor(() => {
      expect(locationMocks.districts).toHaveBeenCalledWith(stateOption.id);
    });
    expect(
      await screen.findByRole("option", { name: "Synthetic District" }),
    ).toBeInTheDocument();
  });

  it("does not request device location until the user consents to provider sharing", async () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    render(<LocationSelectorHarness />);

    fireEvent.click(screen.getByRole("tab", { name: /Automatic GPS/i }));
    await screen.findByLabelText(/I agree to send my precise coordinates/i);
    fireEvent.click(screen.getByRole("button", { name: /Use current location/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Confirm the location-sharing notice",
    );
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("uses a device-only GPS pin when approved lookup is not configured", async () => {
    const position = {
      coords: { latitude: 12.9716, longitude: 77.5946, accuracy: 18 },
      timestamp: Date.now(),
    } as GeolocationPosition;
    const getCurrentPosition = vi.fn((success: PositionCallback) => success(position));
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    locationMocks.providerInfo.mockResolvedValue({
      configured: false,
      providerName: null,
      privacyUrl: null,
      mapPreviewAvailable: false,
    });
    render(<LocationSelectorHarness />);

    fireEvent.click(screen.getByRole("tab", { name: /Automatic GPS/i }));

    expect(await screen.findByText(/No approved address lookup is configured/i)).toBeInTheDocument();
    const detectButton = screen.getByRole("button", { name: /Use current location/i });
    expect(detectButton).toBeEnabled();
    fireEvent.click(detectButton);

    expect(await screen.findByText(/GPS was detected on this device only/i)).toBeInTheDocument();
    expect(locationMocks.reverseGeocode).not.toHaveBeenCalled();
    expect(getCurrentPosition).toHaveBeenCalledOnce();
  });

  it("uses an approved geocoder only after consent and simplifies review to manual entry", async () => {
    const position = {
      coords: { latitude: 12.9716, longitude: 77.5946, accuracy: 18 },
      timestamp: Date.now(),
    } as GeolocationPosition;
    const getCurrentPosition = vi.fn((success: PositionCallback) => success(position));
    const onChange = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    locationMocks.reverseGeocode.mockResolvedValue({
      countryCode: "IN",
      stateName: "Karnataka",
      districtName: "Bengaluru Urban",
      subDistrictName: null,
      cityName: "Bengaluru",
      villageName: null,
      localityName: null,
      wardName: null,
      pinCode: "560001",
      accuracyMeters: 18,
      isAccurate: true,
      source: "Synthetic approved provider",
      attribution: "Synthetic attribution",
    });
    render(<LocationSelectorHarness onChange={onChange} />);

    fireEvent.click(screen.getByRole("tab", { name: /Automatic GPS/i }));
    fireEvent.click(await screen.findByLabelText(/I agree to send my precise coordinates/i));
    fireEvent.click(screen.getByRole("button", { name: /Use current location/i }));

    await waitFor(() => {
      expect(locationMocks.reverseGeocode).toHaveBeenCalledWith(
        expect.objectContaining({
          latitude: 12.9716,
          longitude: 77.5946,
          shareWithConfiguredProvider: true,
        }),
      );
    });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        stateName: "Karnataka",
        districtName: "Bengaluru Urban",
        settlementName: "Bengaluru",
        pinCode: "560001",
        locationMethod: "gps",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Review or enter address/i }));
    expect(screen.getByLabelText("Complete residential address")).toBeInTheDocument();
  });

  it("offers manual fallback when browser location permission is denied", async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error: PositionErrorCallback) =>
        error({
          code: 1,
          message: "denied",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError),
    );
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    render(<LocationSelectorHarness />);

    fireEvent.click(screen.getByRole("tab", { name: /Automatic GPS/i }));
    fireEvent.click(
      await screen.findByLabelText(/I agree to send my precise coordinates/i),
    );
    fireEvent.click(screen.getByRole("button", { name: /Use current location/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Location permission was denied",
    );
    expect(screen.getByRole("tab", { name: /Manual selection/i })).toBeEnabled();
  });
});
