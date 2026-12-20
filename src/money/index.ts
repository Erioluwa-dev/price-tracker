import type { Kobo } from "../pricing/types";

const NAIRA_PATTERN = /^₦?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

export function parseNaira(text: string): Kobo | null {
  const match = NAIRA_PATTERN.exec(text.trim());
  if (!match) return null;
  const naira = Number(match[1].replace(/,/g, ""));
  const koboPart = Number((match[2] ?? "").padEnd(2, "0"));
  const kobo = naira * 100 + koboPart;
  return Number.isSafeInteger(kobo) ? kobo : null;
}

export function formatNaira(kobo: Kobo): string {
  const sign = kobo < 0 ? "-" : "";
  const abs = Math.abs(Math.round(kobo));
  const naira = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = String(naira).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimals = rest === 0 ? "" : `.${String(rest).padStart(2, "0")}`;
  return `${sign}₦${grouped}${decimals}`;
}
