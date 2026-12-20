/**
 * Compare phone numbers by their last 9 digits, so "+44 7700 900123",
 * "07700 900123" and "07700900123" count as the same number.
 * Returns an empty string when there are too few digits to match safely.
 */
export function phoneKey(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "");
  if (digits.length < 6) return "";
  return digits.slice(-9);
}

/** Phone number formatted for a tel: link. */
export function telHref(value: string | null | undefined) {
  const clean = (value ?? "").replace(/[^\d+]/g, "");
  return clean ? `tel:${clean}` : "";
}
