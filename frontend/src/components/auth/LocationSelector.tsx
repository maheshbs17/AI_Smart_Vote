import { useEffect, useId, useMemo, useState } from "react";
import { AlertCircle, LocateFixed, MapPin, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { locationApi } from "../../services/api";
import type {
  CitizenAddressPayload,
  CitizenAddressDraft,
  LocationReference,
} from "../../types/auth";

type Method = "gps" | "manual";
type LocationFieldProps = {
  label: string;
  value: string;
  selectedId: string | null;
  options: LocationReference[];
  loading: boolean;
  disabled?: boolean;
  onSelect: (id: string | null, name: string) => void;
};

const EMPTY_ADDRESS: CitizenAddressDraft = {
  countryCode: "IN",
  stateId: null,
  districtId: null,
  subDistrictId: null,
  cityId: null,
  villageId: null,
  localityId: null,
  wardId: null,
  gramPanchayatId: null,
  postalCodeId: null,
  stateName: "",
  districtName: "",
  subDistrictName: null,
  settlementType: "",
  settlementName: "",
  localityName: null,
  wardName: null,
  gramPanchayatName: null,
  localGovernmentName: null,
  areaType: "",
  pinCode: "",
  houseNumber: null,
  street: null,
  fullAddress: "",
  locationMethod: "manual",
};

function LocationField({
  label,
  value,
  selectedId,
  options,
  loading,
  disabled = false,
  onSelect,
}: LocationFieldProps) {
  const { t } = useTranslation();
  const fieldId = useId();
  const [search, setSearch] = useState("");
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? options.filter((option) => option.name.toLocaleLowerCase().includes(query))
      : options;
  }, [options, search]);
  const manualValue = !selectedId;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-dark-olive" htmlFor={fieldId}>
        {label}
      </label>
      {options.length > 0 && (
        <>
          <Input
            aria-label={`${t("location.search")} ${label}`}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={`${t("location.search")} ${label.toLocaleLowerCase()}`}
            type="search"
            value={search}
          />
          <select
            aria-label={label}
            className="h-11 w-full rounded-xl border border-soft-border bg-white px-3 text-sm text-dark-olive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep disabled:bg-ivory-warm"
            disabled={disabled || loading}
            id={fieldId}
            onChange={(event) => {
              const selected = options.find((option) => option.id === event.target.value);
              onSelect(selected?.id ?? null, selected?.name ?? value);
            }}
            value={selectedId ?? "__manual__"}
          >
            <option value="__manual__">{t("location.otherManual")}</option>
            {filteredOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </>
      )}
      {manualValue && (
        <Input
          aria-label={label}
          disabled={disabled}
          hint={options.length === 0 ? t("location.directoryUnavailable") : undefined}
          id={fieldId}
          onChange={(event) => onSelect(null, event.target.value)}
          placeholder={t("location.enterManually")}
          value={value}
        />
      )}
      {loading && (
        <div
          aria-label={t("location.loadingDirectory")}
          className="h-3 w-2/3 animate-pulse rounded bg-lavender-grey"
          role="status"
        />
      )}
    </div>
  );
}

export function createEmptyAddressDraft(): CitizenAddressDraft {
  return { ...EMPTY_ADDRESS };
}

export function isAddressDraftComplete(
  address: CitizenAddressDraft,
): address is CitizenAddressPayload {
  return Boolean(
    address.stateName.trim() &&
      address.districtName.trim() &&
      address.settlementName.trim() &&
      address.settlementType &&
      address.areaType &&
      /^\d{6}$/.test(address.pinCode) &&
      address.fullAddress.trim().length >= 5,
  );
}

type Props = {
  value: CitizenAddressDraft;
  onChange: (address: CitizenAddressDraft) => void;
};

export function LocationSelector({ value, onChange }: Props) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<Method>("manual");
  const [states, setStates] = useState<LocationReference[]>([]);
  const [districts, setDistricts] = useState<LocationReference[]>([]);
  const [subDistricts, setSubDistricts] = useState<LocationReference[]>([]);
  const [cities, setCities] = useState<LocationReference[]>([]);
  const [villages, setVillages] = useState<LocationReference[]>([]);
  const [localities, setLocalities] = useState<LocationReference[]>([]);
  const [wards, setWards] = useState<LocationReference[]>([]);
  const [panchayats, setPanchayats] = useState<LocationReference[]>([]);
  const [postalCodes, setPostalCodes] = useState<LocationReference[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingSubDistricts, setLoadingSubDistricts] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [loadingLocalities, setLoadingLocalities] = useState(false);
  const [loadingWards, setLoadingWards] = useState(false);
  const [loadingPanchayats, setLoadingPanchayats] = useState(false);
  const [loadingPostalCodes, setLoadingPostalCodes] = useState(false);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [providerInfo, setProviderInfo] = useState<Awaited<
    ReturnType<typeof locationApi.providerInfo>
  > | null>(null);
  const [shareWithConfiguredProvider, setShareWithConfiguredProvider] = useState(false);
  const [gpsPosition, setGpsPosition] = useState<GeolocationPosition | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [reverseGeocoding, setReverseGeocoding] = useState(false);
  const [mapPreviewLoading, setMapPreviewLoading] = useState(false);
  const [mapPreviewUrl, setMapPreviewUrl] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [reverseResult, setReverseResult] = useState<Awaited<
    ReturnType<typeof locationApi.reverseGeocode>
  > | null>(null);

  const update = (
    patch: Partial<CitizenAddressDraft>,
    locationMethod: CitizenAddressDraft["locationMethod"] = "manual",
  ) => onChange({ ...value, ...patch, locationMethod });

  useEffect(() => {
    let active = true;
    locationApi.providerInfo()
      .then((info) => {
        if (active) setProviderInfo(info);
      })
      .catch(() => {
        if (active) {
          setProviderInfo({
            configured: false,
            providerName: null,
            privacyUrl: null,
            mapPreviewAvailable: false,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const controller = new AbortController();
    if (!gpsPosition || !shareWithConfiguredProvider || !providerInfo?.mapPreviewAvailable) {
      setMapPreviewLoading(false);
      setMapPreviewUrl(null);
      return;
    }

    setMapPreviewLoading(true);
    setMapPreviewUrl(null);
    locationApi.mapPreview({
      latitude: gpsPosition.coords.latitude,
      longitude: gpsPosition.coords.longitude,
      accuracyMeters: gpsPosition.coords.accuracy,
      shareWithConfiguredProvider: true,
    }, controller.signal)
      .then((url) => {
        objectUrl = url;
        if (active) setMapPreviewUrl(url);
        else URL.revokeObjectURL(url);
      })
      .catch(() => {
        if (active) setMapPreviewUrl(null);
      })
      .finally(() => {
        if (active) setMapPreviewLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [gpsPosition, providerInfo, shareWithConfiguredProvider]);

  useEffect(() => {
    let active = true;
    setLoadingStates(true);
    locationApi.states()
      .then((rows) => {
        if (active) setStates(rows);
      })
      .catch((error: unknown) => {
        if (active) {
          setDirectoryError(
            error instanceof Error ? error.message : t("location.directoryUnavailable"),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingStates(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    if (!value.stateId) {
      setDistricts([]);
      return;
    }
    let active = true;
    setLoadingDistricts(true);
    locationApi.districts(value.stateId)
      .then((rows) => {
        if (active) setDistricts(rows);
      })
      .catch((error: unknown) => {
        if (active) setDirectoryError(error instanceof Error ? error.message : t("location.directoryUnavailable"));
      })
      .finally(() => {
        if (active) setLoadingDistricts(false);
      });
    return () => {
      active = false;
    };
  }, [value.stateId, t]);

  useEffect(() => {
    if (!value.districtId) {
      setSubDistricts([]);
      setPostalCodes([]);
      return;
    }
    let active = true;
    setLoadingSubDistricts(true);
    setLoadingPostalCodes(true);
    Promise.all([
      locationApi.subDistricts(value.districtId),
      locationApi.postalCodes(value.districtId),
    ])
      .then(([subRows, pinRows]) => {
        if (active) {
          setSubDistricts(subRows);
          setPostalCodes(pinRows);
        }
      })
      .catch((error: unknown) => {
        if (active) setDirectoryError(error instanceof Error ? error.message : t("location.directoryUnavailable"));
      })
      .finally(() => {
        if (active) {
          setLoadingSubDistricts(false);
          setLoadingPostalCodes(false);
        }
      });
    return () => {
      active = false;
    };
  }, [value.districtId, t]);

  useEffect(() => {
    if (!value.subDistrictId) {
      setCities([]);
      setVillages([]);
      setPanchayats([]);
      return;
    }
    let active = true;
    setLoadingCities(true);
    setLoadingVillages(true);
    setLoadingPanchayats(true);
    Promise.all([
      locationApi.cities(value.subDistrictId),
      locationApi.villages(value.subDistrictId),
      locationApi.gramPanchayats(value.subDistrictId),
    ])
      .then(([cityRows, villageRows, panchayatRows]) => {
        if (active) {
          setCities(cityRows);
          setVillages(villageRows);
          setPanchayats(panchayatRows);
        }
      })
      .catch((error: unknown) => {
        if (active) setDirectoryError(error instanceof Error ? error.message : t("location.directoryUnavailable"));
      })
      .finally(() => {
        if (active) {
          setLoadingCities(false);
          setLoadingVillages(false);
          setLoadingPanchayats(false);
        }
      });
    return () => {
      active = false;
    };
  }, [value.subDistrictId, t]);

  useEffect(() => {
    const selectedSettlementId =
      value.settlementType === "city" ? value.cityId : value.villageId;
    if (!selectedSettlementId || !value.settlementType) {
      setLocalities([]);
      return;
    }
    let active = true;
    setLoadingLocalities(true);
    const parent =
      value.settlementType === "city"
        ? { cityId: selectedSettlementId }
        : { villageId: selectedSettlementId };
    locationApi.localities(parent)
      .then((rows) => {
        if (active) setLocalities(rows);
      })
      .catch((error: unknown) => {
        if (active) setDirectoryError(error instanceof Error ? error.message : t("location.directoryUnavailable"));
      })
      .finally(() => {
        if (active) setLoadingLocalities(false);
      });
    return () => {
      active = false;
    };
  }, [value.cityId, value.villageId, value.settlementType, t]);

  useEffect(() => {
    if (!value.localityId) {
      setWards([]);
      return;
    }
    let active = true;
    setLoadingWards(true);
    locationApi.wards(value.localityId)
      .then((rows) => {
        if (active) setWards(rows);
      })
      .catch((error: unknown) => {
        if (active) setDirectoryError(error instanceof Error ? error.message : t("location.directoryUnavailable"));
      })
      .finally(() => {
        if (active) setLoadingWards(false);
      });
    return () => {
      active = false;
    };
  }, [value.localityId, t]);

  const applyGpsLocation = async (position: GeolocationPosition) => {
    setGpsPosition(position);
    setReverseResult(null);
    update({ locationMethod: "gps" }, "gps");
    if (!providerInfo?.configured || !shareWithConfiguredProvider) return;

    setReverseGeocoding(true);
    try {
      const result = await locationApi.reverseGeocode({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracyMeters: position.coords.accuracy,
        shareWithConfiguredProvider: true,
      });
      setReverseResult(result);
      const settlementName = result.cityName ?? result.villageName ?? "";
      update({
        countryCode: "IN",
        stateId: null,
        districtId: null,
        subDistrictId: null,
        cityId: null,
        villageId: null,
        localityId: null,
        wardId: null,
        gramPanchayatId: null,
        postalCodeId: null,
        stateName: result.stateName ?? "",
        districtName: result.districtName ?? "",
        subDistrictName: result.subDistrictName,
        settlementType: result.cityName ? "city" : result.villageName ? "village" : "",
        settlementName,
        localityName: result.localityName,
        wardName: result.wardName,
        areaType: result.cityName ? "urban" : result.villageName ? "rural" : "",
        pinCode: /^\d{6}$/.test(result.pinCode ?? "") ? result.pinCode! : "",
      }, "gps");
    } catch (error) {
      setGpsError(error instanceof Error ? error.message : t("location.reverseGeocodeFailed"));
    } finally {
      setReverseGeocoding(false);
    }
  };

  const detectLocation = () => {
    setGpsError(null);
    setReverseResult(null);
    if (!navigator.geolocation) {
      setGpsError(t("location.geolocationUnsupported"));
      return;
    }
    if (providerInfo?.configured && !shareWithConfiguredProvider) {
      setGpsError(t("location.shareConsentRequired"));
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetecting(false);
        void applyGpsLocation(position);
      },
      (error) => {
        const key =
          error.code === error.PERMISSION_DENIED
            ? "location.permissionDenied"
            : error.code === error.POSITION_UNAVAILABLE
              ? "location.positionUnavailable"
              : "location.positionTimeout";
        setGpsError(t(key));
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };

  const updateState = (id: string | null, name: string) =>
    update({
      stateId: id,
      stateName: name,
      districtId: null,
      districtName: "",
      subDistrictId: null,
      subDistrictName: "",
      cityId: null,
      villageId: null,
      settlementName: "",
      localityId: null,
      localityName: "",
      wardId: null,
      wardName: "",
      gramPanchayatId: null,
      gramPanchayatName: "",
      postalCodeId: null,
      pinCode: "",
    });
  const updateDistrict = (id: string | null, name: string) =>
    update({
      districtId: id,
      districtName: name,
      subDistrictId: null,
      subDistrictName: "",
      cityId: null,
      villageId: null,
      settlementName: "",
      localityId: null,
      localityName: "",
      wardId: null,
      wardName: "",
      gramPanchayatId: null,
      gramPanchayatName: "",
      postalCodeId: null,
      pinCode: "",
    });
  const updateSubDistrict = (id: string | null, name: string) =>
    update({
      subDistrictId: id,
      subDistrictName: name,
      cityId: null,
      villageId: null,
      settlementName: "",
      localityId: null,
      localityName: "",
      wardId: null,
      wardName: "",
      gramPanchayatId: null,
      gramPanchayatName: "",
    });
  const updateSettlement = (type: "city" | "village", id: string | null, name: string) =>
    update({
      settlementType: type,
      cityId: type === "city" ? id : null,
      villageId: type === "village" ? id : null,
      settlementName: name,
      localityId: null,
      localityName: "",
      wardId: null,
      wardName: "",
    });

  return (
    <section className="space-y-5 rounded-2xl border border-soft-border bg-white/80 p-4 sm:p-5">
      <div>
        <p className="font-heading text-sm font-semibold text-dark-olive">
          {t("location.title")}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-dark-olive/65">
          {t("location.optionalEligibilityNotice")}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-dark-olive/65">
          {t("location.addressOptionalNotice")}
        </p>
      </div>

      <div aria-label={t("location.methods")} className="grid grid-cols-2 gap-2" role="tablist">
        <button
          aria-selected={method === "gps"}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${method === "gps" ? "border-terracotta-deep bg-terracotta-soft text-terracotta-deep" : "border-soft-border text-dark-olive hover:bg-ivory-warm"}`}
          onClick={() => setMethod("gps")}
          role="tab"
          type="button"
        >
          <LocateFixed aria-hidden="true" className="h-4 w-4" />
          {t("location.automaticTab")}
        </button>
        <button
          aria-selected={method === "manual"}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${method === "manual" ? "border-terracotta-deep bg-terracotta-soft text-terracotta-deep" : "border-soft-border text-dark-olive hover:bg-ivory-warm"}`}
          disabled={reverseGeocoding}
          onClick={() => setMethod("manual")}
          role="tab"
          type="button"
        >
          <MapPin aria-hidden="true" className="h-4 w-4" />
          {t("location.manualTab")}
        </button>
      </div>

      {method === "gps" && (
        <div className="space-y-4 rounded-xl bg-ivory-warm/70 p-4">
          <p className="text-sm leading-relaxed text-dark-olive/75">
            {t("location.gpsPrivacy")}
          </p>
          {providerInfo?.configured && providerInfo.providerName ? (
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-sm leading-relaxed text-dark-olive">
                <input
                  checked={shareWithConfiguredProvider}
                  className="mt-1 h-4 w-4 accent-terracotta-deep"
                  onChange={(event) => setShareWithConfiguredProvider(event.target.checked)}
                  type="checkbox"
                />
                <span>
                  {t("location.shareConsent", { provider: providerInfo.providerName })}
                </span>
              </label>
              {providerInfo.privacyUrl && (
                <a
                  className="text-sm font-medium text-terracotta-deep underline"
                  href={providerInfo.privacyUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {t("location.providerPrivacy")}
                </a>
              )}
            </div>
          ) : (
            <p className="text-sm text-dark-olive/75" role="status">
              {t("location.providerUnavailable")}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={detecting || reverseGeocoding || providerInfo === null}
              isLoading={detecting || reverseGeocoding}
              onClick={detectLocation}
              type="button"
              variant="primary"
            >
              <LocateFixed aria-hidden="true" className="h-4 w-4" />
              {gpsPosition ? t("location.refresh") : t("location.detect")}
            </Button>
            {gpsPosition && (
              <Button
                disabled={detecting}
                onClick={detectLocation}
                type="button"
                variant="secondary"
              >
                <RefreshCw aria-hidden="true" className="h-4 w-4" />
                {t("location.refresh")}
              </Button>
            )}
          </div>
          {gpsPosition && (
            <div className="space-y-3">
              <p className="text-xs text-dark-olive/75" role="status">
                {t("location.accuracy", {
                  accuracy: Math.round(gpsPosition.coords.accuracy),
                })}
              </p>
              {mapPreviewLoading && (
                <p className="text-xs text-dark-olive/60" role="status">
                  {t("location.mapLoading")}
                </p>
              )}
              {mapPreviewUrl && (
                <img
                  alt={t("location.mapTitle")}
                  className="h-56 w-full rounded-xl border border-soft-border object-cover"
                  src={mapPreviewUrl}
                />
              )}
              {!mapPreviewLoading && !mapPreviewUrl && (
                <p className="text-xs text-dark-olive/60" role="status">
                  {t("location.mapUnavailable")}
                </p>
              )}
              {mapPreviewUrl && (
                <p className="text-xs text-dark-olive/60">
                  {t("location.mapImageBy")}{" "}
                  <a href="https://www.geoapify.com/" rel="noreferrer" target="_blank">
                    Geoapify
                  </a>
                  ; {t("location.mapDataBy")} ©{" "}
                  <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
                    OpenStreetMap contributors
                  </a>
                </p>
              )}
              {reverseResult && (
                <div className="rounded-xl border border-olive/25 bg-white p-3 text-sm text-dark-olive">
                  <p className="font-semibold">{t("location.detectedDetails")}</p>
                  <p className="mt-1">
                    {[value.stateName, value.districtName, value.settlementName, value.pinCode]
                      .filter(Boolean)
                      .join(", ") || t("location.detailsUnavailable")}
                  </p>
                  <p className="mt-1 text-xs text-dark-olive/60">
                    {reverseResult.attribution}
                  </p>
                  {!reverseResult.isAccurate && (
                    <p className="mt-2 text-xs font-medium text-terracotta-deep">
                      {t("location.inaccurateWarning")}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-dark-olive/60">
                    {t("location.editHint")}
                  </p>
                </div>
              )}
              {reverseGeocoding && (
                <p className="text-xs text-dark-olive/60" role="status">
                      {t("location.reverseGeocoding")}
                </p>
              )}
              {!providerInfo?.configured && (
                <p className="text-xs text-dark-olive/70" role="status">
                      {t("location.gpsOnlyNoProvider")}
                </p>
              )}
              <Button
                onClick={() => setMethod("manual")}
                type="button"
                variant="secondary"
              >
                {t("location.editManually")}
              </Button>
            </div>
          )}
          {gpsError && (
            <p className="flex items-start gap-2 text-sm text-terracotta-deep" role="alert">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              {gpsError}
            </p>
          )}
          <p className="text-xs text-dark-olive/60">
            {t("location.manualFallback")}
          </p>
        </div>
      )}

      {method === "manual" && (
        <div className="space-y-4">
          {reverseResult && (
            <div className="space-y-3 rounded-xl border border-olive/25 bg-ivory-warm/70 p-3">
              <p className="text-sm font-semibold text-dark-olive" role="status">
                {t("location.detectedDetails")}
              </p>
              <p className="text-xs text-dark-olive/70">
                {t("location.accuracy", {
                  accuracy: Math.round(reverseResult.accuracyMeters),
                })}
              </p>
              {mapPreviewLoading && (
                <p className="text-xs text-dark-olive/60" role="status">
                  {t("location.mapLoading")}
                </p>
              )}
              {mapPreviewUrl && (
                <img
                  alt={t("location.mapTitle")}
                  className="h-48 w-full rounded-xl border border-soft-border object-cover"
                  src={mapPreviewUrl}
                />
              )}
              {!mapPreviewLoading && !mapPreviewUrl && (
                <p className="text-xs text-dark-olive/60">
                  {t("location.mapUnavailable")}
                </p>
              )}
              {mapPreviewUrl && (
                <p className="text-xs text-dark-olive/60">
                  {t("location.mapImageBy")}{" "}
                  <a href="https://www.geoapify.com/" rel="noreferrer" target="_blank">
                    Geoapify
                  </a>
                  ; {t("location.mapDataBy")} ©{" "}
                  <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
                    OpenStreetMap contributors
                  </a>
                </p>
              )}
              <p className="text-xs text-dark-olive/60">{reverseResult.attribution}</p>
              {!reverseResult.isAccurate && (
                <p className="text-xs font-medium text-terracotta-deep">
                  {t("location.inaccurateWarning")}
                </p>
              )}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label={t("location.country")} readOnly value="India (+91)" />
            <LocationField
              label={t("location.state")}
              loading={loadingStates}
              onSelect={updateState}
              options={states}
              selectedId={value.stateId}
              value={value.stateName}
            />
            <LocationField
              disabled={!value.stateName}
              label={t("location.district")}
              loading={loadingDistricts}
              onSelect={updateDistrict}
              options={districts}
              selectedId={value.districtId}
              value={value.districtName}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-dark-olive">{t("location.areaType")}</legend>
            <div className="flex flex-wrap gap-4">
              {(["urban", "rural"] as const).map((area) => (
                <label className="inline-flex items-center gap-2 text-sm text-dark-olive" key={area}>
                  <input
                    checked={value.areaType === area}
                    className="h-4 w-4 accent-terracotta-deep"
                    name="areaType"
                    onChange={() =>
                      update({
                        areaType: area,
                        gramPanchayatId: area === "rural" ? value.gramPanchayatId : null,
                        gramPanchayatName: area === "rural" ? value.gramPanchayatName : "",
                        localGovernmentName: area === "urban" ? value.localGovernmentName : "",
                      })
                    }
                    type="radio"
                  />
                  {t(`location.${area}`)}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-dark-olive">{t("location.settlementType")}</legend>
            <div className="flex flex-wrap gap-4">
              {(["city", "village"] as const).map((type) => (
                <label className="inline-flex items-center gap-2 text-sm text-dark-olive" key={type}>
                  <input
                    checked={value.settlementType === type}
                    className="h-4 w-4 accent-terracotta-deep"
                    name="settlementType"
                    onChange={() =>
                      updateSettlement(type, null, "")
                    }
                    type="radio"
                  />
                  {t(`location.${type}`)}
                </label>
              ))}
            </div>
          </fieldset>

          <Input
            label={
              value.settlementType === "village"
                ? t("location.village")
                : t("location.cityTown")
            }
            onChange={(event) => update({ settlementName: event.target.value })}
            placeholder={t("location.enterManually")}
            required
            value={value.settlementName}
          />

          <details className="rounded-xl border border-soft-border bg-ivory-warm/40 p-3">
            <summary className="cursor-pointer text-sm font-medium text-dark-olive">
              {t("location.moreDetails")}
            </summary>
            <div className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-dark-olive/65">
                {t("location.directorySource")}
              </p>
              {directoryError && (
                <p className="text-xs text-terracotta-deep" role="status">
                  {t("location.directoryFallback", { message: directoryError })}
                </p>
              )}
              <LocationField
                disabled={!value.districtName}
                label={t("location.subDistrict")}
                loading={loadingSubDistricts}
                onSelect={updateSubDistrict}
                options={subDistricts}
                selectedId={value.subDistrictId}
                value={value.subDistrictName ?? ""}
              />
              <LocationField
                disabled={!value.subDistrictName || !value.settlementType}
                label={
                  value.settlementType === "village"
                    ? t("location.village")
                    : t("location.cityTown")
                }
                loading={value.settlementType === "village" ? loadingVillages : loadingCities}
                onSelect={(id, name) =>
                  value.settlementType &&
                  updateSettlement(value.settlementType, id, name)
                }
                options={value.settlementType === "village" ? villages : cities}
                selectedId={value.settlementType === "village" ? value.villageId : value.cityId}
                value={value.settlementName}
              />
              {value.areaType === "urban" && (
                <Input
                  label={t("location.municipalBody")}
                  onChange={(event) => update({ localGovernmentName: event.target.value })}
                  placeholder={t("location.enterManually")}
                  value={value.localGovernmentName ?? ""}
                />
              )}
              {value.areaType === "rural" && (
                <LocationField
                  disabled={!value.subDistrictId}
                  label={t("location.gramPanchayat")}
                  loading={loadingPanchayats}
                  onSelect={(id, name) => update({ gramPanchayatId: id, gramPanchayatName: name })}
                  options={panchayats}
                  selectedId={value.gramPanchayatId}
                  value={value.gramPanchayatName ?? ""}
                />
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <LocationField
                  disabled={!value.settlementName}
                  label={t("location.locality")}
                  loading={loadingLocalities}
                  onSelect={(id, name) =>
                    update({
                      localityId: id,
                      localityName: name,
                      wardId: null,
                      wardName: "",
                    })
                  }
                  options={localities}
                  selectedId={value.localityId}
                  value={value.localityName ?? ""}
                />
                <LocationField
                  disabled={!value.localityName}
                  label={t("location.ward")}
                  loading={loadingWards}
                  onSelect={(id, name) => update({ wardId: id, wardName: name })}
                  options={wards}
                  selectedId={value.wardId}
                  value={value.wardName ?? ""}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t("location.houseNumber")}
                  onChange={(event) => update({ houseNumber: event.target.value || null })}
                  value={value.houseNumber ?? ""}
                />
                <Input
                  label={t("location.street")}
                  onChange={(event) => update({ street: event.target.value || null })}
                  value={value.street ?? ""}
                />
              </div>
            </div>
          </details>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Input
                autoComplete="postal-code"
                hint={t("location.pinHint")}
                inputMode="numeric"
                label={t("location.pinCode")}
                list="known-postal-codes"
                maxLength={6}
                onChange={(event) => {
                  const pinCode = event.target.value.replace(/\D/g, "").slice(0, 6);
                  const found = postalCodes.find((code) => code.name === pinCode);
                  update({ pinCode, postalCodeId: found?.id ?? null });
                }}
                value={value.pinCode}
              />
              <datalist id="known-postal-codes">
                {postalCodes.map((code) => <option key={code.id} value={code.name} />)}
              </datalist>
              {loadingPostalCodes && (
                <div className="h-3 w-2/3 animate-pulse rounded bg-lavender-grey" />
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-dark-olive" htmlFor="residential-address">
              {t("location.fullAddress")}
            </label>
            <textarea
              autoComplete="street-address"
              className="min-h-24 w-full rounded-xl border border-soft-border bg-white px-4 py-3 text-sm text-dark-olive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep"
              id="residential-address"
              maxLength={500}
              onChange={(event) => update({ fullAddress: event.target.value })}
              required
              value={value.fullAddress}
            />
          </div>
          <p className="text-xs text-dark-olive/60">
            {t("location.noEligibility")}
          </p>
        </div>
      )}
    </section>
  );
}
