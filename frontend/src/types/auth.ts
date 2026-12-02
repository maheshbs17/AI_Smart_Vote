export interface LocationReference {
  id: string;
  name: string;
  code: string | null;
}

export interface CitizenAddressPayload {
  countryCode: "IN";
  stateId: string | null;
  districtId: string | null;
  subDistrictId: string | null;
  cityId: string | null;
  villageId: string | null;
  localityId: string | null;
  wardId: string | null;
  gramPanchayatId: string | null;
  postalCodeId: string | null;
  stateName: string;
  districtName: string;
  subDistrictName: string | null;
  settlementType: "city" | "village";
  settlementName: string;
  localityName: string | null;
  wardName: string | null;
  gramPanchayatName: string | null;
  localGovernmentName: string | null;
  areaType: "urban" | "rural";
  pinCode: string;
  houseNumber: string | null;
  street: string | null;
  fullAddress: string;
  locationMethod: "manual" | "gps";
}

export type CitizenAddressDraft = Omit<
  CitizenAddressPayload,
  "areaType" | "settlementType"
> & {
  areaType: "" | CitizenAddressPayload["areaType"];
  settlementType: "" | CitizenAddressPayload["settlementType"];
};

export interface CitizenRegistrationProfile {
  fullName: string;
  dateOfBirth: string;
  voterId: string;
  email: string;
  mobile?: string;
  legacyEpicReviewRequested: boolean;
  privacyAccepted: true;
  address?: CitizenAddressPayload;
}
