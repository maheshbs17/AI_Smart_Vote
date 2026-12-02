import { describe, expect, it } from "vitest";
import {
  isLegacyEpicReviewFormat,
  isModernEpic,
  isValidIndianMobile,
  normalizeEpic,
  toIndiaE164,
} from "./authValidation";

describe("citizen registration validation", () => {
  it("normalizes letters and accepts only the modern EPIC pattern", () => {
    expect(normalizeEpic(" abc1234567 ")).toBe("ABC1234567");
    expect(isModernEpic("abc1234567")).toBe(true);
    expect(isModernEpic("AB12345678")).toBe(false);
    expect(isModernEpic("ABC123456")).toBe(false);
  });

  it("allows a legacy-shaped EPIC only as a review candidate", () => {
    expect(isLegacyEpicReviewFormat("OLD/12345")).toBe(true);
    expect(isLegacyEpicReviewFormat("bad input")).toBe(false);
  });

  it("validates optional Indian mobile contact numbers", () => {
    expect(isValidIndianMobile("9876543210")).toBe(true);
    expect(isValidIndianMobile("5876543210")).toBe(false);
    expect(isValidIndianMobile("98765 43210")).toBe(false);
    expect(toIndiaE164("9876543210")).toBe("+919876543210");
  });
});
