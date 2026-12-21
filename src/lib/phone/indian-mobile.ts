// Indian mobile numbers (KAN-168): same rule as the backend (IndianMobile::normalise):
// 10 digits, first digit 6 to 9, optional +91 / 91 / 0 in front, spaces and dashes ignored.

const MOBILE = /^[6-9]\d{9}$/;

/** "98765 43210", "+91 98765-43210" -> "+919876543210"; null when it is not a valid mobile. */
export function normaliseIndianMobile(input: string): string | null {
  let digits = input.replace(/[\s-]/g, '');
  if (digits.startsWith('+91')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return MOBILE.test(digits) ? `+91${digits}` : null;
}

/** Digits only, at most 10, shown 5 + 5 while typing: "9876543210" -> "98765 43210". */
export function formatMobileInput(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 10);
  return digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

/** "+919876543210" -> "+91 98765 43210" for screens. */
export function formatMobileDisplay(e164: string): string {
  const digits = e164.replace(/^\+91/, '');
  return `+91 ${formatMobileInput(digits)}`;
}
