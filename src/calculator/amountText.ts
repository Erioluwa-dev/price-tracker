export type AmountKind = "naira" | "percent" | "count";

// Past this a naira figure in kobo stops being an exact integer; the others match draft.ts.
const maxWholeDigits: Record<AmountKind, number> = { naira: 12, percent: 7, count: 7 };

const PLAIN = /^(\d*)(\.\d*)?$/;
const WELL_GROUPED = /^₦?\s*\d{1,3}(,\d{3})*(\.\d*)?$/;

/** Text that is not a number comes back untouched, so its error can be shown. */
function group(text: string): string {
  const match = PLAIN.exec(text.trim().replace(/^₦\s*/, "").replace(/,/g, ""));
  if (!match) return text;
  return match[1].replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (match[2] ?? "");
}

/** True for a single character added or removed, as a keyboard does and a paste does not. */
function isKeystroke(previous: string, next: string): boolean {
  if (Math.abs(previous.length - next.length) !== 1) return false;
  const [short, long] =
    previous.length < next.length ? [previous, next] : [next, previous];
  let at = 0;
  while (at < short.length && short[at] === long[at]) at += 1;
  return short.slice(at) === long.slice(at + 1);
}

/** What the draft should hold after the text field changed from `previous` to `next`. */
export function typedText(previous: string, next: string, kind: AmountKind): string {
  if (kind !== "naira") return next;
  // Dropping the commas from a pasted "1,50" would turn it into 150 without a word.
  if (!isKeystroke(previous, next) && next.includes(",") && !WELL_GROUPED.test(next.trim())) {
    return next;
  }
  return group(next);
}

export function pressKey(value: string, key: string, kind: AmountKind): string {
  const plain = kind === "naira" ? value.replace(/,/g, "") : value;
  if (key === ".") {
    if (kind !== "percent" || plain.includes(".")) return value;
    return `${plain || "0"}.`;
  }
  if (key === "000" && (plain === "" || plain === "0")) return value;
  const next = plain === "0" ? key : plain + key;
  const match = PLAIN.exec(next);
  if (match) {
    const [, whole, decimals = ""] = match;
    if (whole.length > maxWholeDigits[kind] || decimals.length > 3) return value;
  }
  return kind === "naira" ? group(next) : next;
}

export function deleteKey(value: string, kind: AmountKind): string {
  if (kind !== "naira") return value.slice(0, -1);
  return group(value.replace(/,/g, "").slice(0, -1));
}
