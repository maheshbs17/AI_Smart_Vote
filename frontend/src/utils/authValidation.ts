const modernEpicPattern = /^[A-Z]{3}[0-9]{7}$/;
const legacyEpicPattern = /^[A-Z0-9/-]{3,64}$/;
const indianMobilePattern = /^[6-9]\d{9}$/;
export const MIN_CITIZEN_PASSWORD_LENGTH = 10;

export function normalizeEpic(value: string): string {
  return value.trim().toUpperCase();
}

export function isModernEpic(value: string): boolean {
  return modernEpicPattern.test(normalizeEpic(value));
}

export function isLegacyEpicReviewFormat(value: string): boolean {
  return legacyEpicPattern.test(normalizeEpic(value));
}

export function isValidIndianMobile(value: string): boolean {
  return indianMobilePattern.test(value.trim());
}

export function toIndiaE164(value: string): string {
  return `+91${value.trim()}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
}

