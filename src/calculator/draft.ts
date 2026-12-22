import { formatNaira, parseNaira } from "../money";
import { calculatePrice, type CostLine, type Kobo, type PriceInput } from "../pricing";
import { validateProduct, type FieldKey, type FieldMessages } from "../validation";

export interface DraftLine {
  id: string;
  label: string;
  amount: string;
}

export interface CalculatorDraft {
  name: string;
  costPrice: string;
  logistics: DraftLine[];
  batchQuantity: string;
  otherCosts: DraftLine[];
  cautionType: "percent" | "fixed";
  // One string per unit, so switching the toggle never reads "5" percent as ₦5.
  cautionPercent: string;
  cautionFixed: string;
  markupPercent: string;
  discountType: "none" | "percent" | "fixed";
  discountPercent: string;
  discountFixed: string;
  deliveryEnabled: boolean;
  deliveryFee: string;
}

export interface LineError {
  label?: string;
  amount?: string;
}

export type LineErrors = Record<string, LineError>;

export interface DraftResult {
  name: string;
  /** Null while any pricing field is invalid. A missing name does not count. */
  input: PriceInput | null;
  errors: FieldMessages;
  lineErrors: { logistics: LineErrors; otherCosts: LineErrors };
  hints: FieldMessages;
}

const AMOUNT_MESSAGE = "Enter an amount such as 1,500";
// Two decimals is all the pricing engine keeps.
const NUMBER_PATTERN = /^(\d{1,7}(\.\d{0,2})?|\.\d{1,2})$/;

export function emptyDraft(): CalculatorDraft {
  return {
    name: "",
    costPrice: "",
    logistics: [{ id: "logistics-0", label: "Transportation", amount: "" }],
    batchQuantity: "1",
    otherCosts: [],
    cautionType: "percent",
    cautionPercent: "5",
    cautionFixed: "",
    markupPercent: "30",
    discountType: "none",
    discountPercent: "",
    discountFixed: "",
    deliveryEnabled: false,
    deliveryFee: "",
  };
}

interface Parsed {
  value: number;
  error?: string;
}

const isBlank = (text: string): boolean => text.trim() === "";

function parseAmount(text: string, blankValue: number): Parsed {
  if (isBlank(text)) return { value: blankValue };
  if (text.trim().startsWith("-")) return { value: 0, error: "Cannot be negative" };
  const kobo = parseNaira(text);
  return kobo === null ? { value: 0, error: AMOUNT_MESSAGE } : { value: kobo };
}

function parseNumber(text: string, blankValue: number): Parsed {
  if (isBlank(text)) return { value: blankValue };
  const trimmed = text.trim();
  if (trimmed.startsWith("-")) return { value: 0, error: "Cannot be negative" };
  return NUMBER_PATTERN.test(trimmed)
    ? { value: Number(trimmed) }
    : { value: 0, error: "Enter a number, with at most 2 decimal places" };
}

function parseLines(lines: DraftLine[]): { lines: CostLine[]; errors: LineErrors } {
  const parsed: CostLine[] = [];
  const errors: LineErrors = {};
  for (const line of lines) {
    if (isBlank(line.amount)) continue;
    const amount = parseAmount(line.amount, 0);
    const error: LineError = {};
    if (amount.error) error.amount = amount.error;
    if (isBlank(line.label)) error.label = "Give this line a name";
    if (error.amount || error.label) errors[line.id] = error;
    parsed.push({ label: line.label.trim(), amountKobo: amount.value });
  }
  return { lines: parsed, errors };
}

export function draftToInput(draft: CalculatorDraft): DraftResult {
  const parseErrors: FieldMessages = {};
  const read = (field: FieldKey, parsed: Parsed): number => {
    if (parsed.error) parseErrors[field] = parsed.error;
    return parsed.value;
  };

  const logistics = parseLines(draft.logistics);
  const otherCosts = parseLines(draft.otherCosts);

  const input: PriceInput = {
    costPriceKobo: read("costPrice", parseAmount(draft.costPrice, 0)),
    logistics: logistics.lines,
    // NaN makes the validator report a blank required field.
    batchQuantity: read("batchQuantity", parseNumber(draft.batchQuantity, NaN)),
    otherCosts: otherCosts.lines,
    caution:
      draft.cautionType === "percent"
        ? { type: "percent", percent: read("caution", parseNumber(draft.cautionPercent, 0)) }
        : { type: "fixed", amountKobo: read("caution", parseAmount(draft.cautionFixed, 0)) },
    markupPercent: read("markup", parseNumber(draft.markupPercent, NaN)),
    discount: { type: "none" },
    deliveryFeeKobo: draft.deliveryEnabled
      ? read("deliveryFee", parseAmount(draft.deliveryFee, 0))
      : null,
  };
  if (draft.discountType === "percent" && !isBlank(draft.discountPercent)) {
    input.discount = {
      type: "percent",
      percent: read("discount", parseNumber(draft.discountPercent, 0)),
    };
  } else if (draft.discountType === "fixed" && !isBlank(draft.discountFixed)) {
    input.discount = {
      type: "fixed",
      amountKobo: read("discount", parseAmount(draft.discountFixed, 0)),
    };
  }

  const validation = validateProduct(draft.name, input);
  const errors: FieldMessages = { ...validation.errors, ...parseErrors };
  // Line problems are reported per line instead.
  delete errors.logistics;
  delete errors.otherCosts;

  const lineErrors = { logistics: logistics.errors, otherCosts: otherCosts.errors };
  let valid =
    Object.keys(errors).every((key) => key === "name") &&
    Object.keys(lineErrors.logistics).length === 0 &&
    Object.keys(lineErrors.otherCosts).length === 0;

  if (valid && input.discount.type === "fixed") {
    const { priceKobo } = calculatePrice(input).recommended;
    if (input.discount.amountKobo > priceKobo) {
      errors.discount = `Discount cannot be more than the recommended price (${formatNaira(priceKobo)})`;
      valid = false;
    }
  }

  return {
    name: draft.name.trim(),
    input: valid ? input : null,
    errors,
    lineErrors,
    hints: validation.hints,
  };
}

const amountText = (kobo: Kobo): string => formatNaira(kobo).replace("₦", "");

const toDraftLines = (prefix: string, lines: CostLine[]): DraftLine[] =>
  lines.map((line, index) => ({
    id: `${prefix}-${index}`,
    label: line.label,
    amount: amountText(line.amountKobo),
  }));

export function inputToDraft(name: string, input: PriceInput): CalculatorDraft {
  const { caution, discount, deliveryFeeKobo } = input;
  const blank = emptyDraft();
  return {
    name,
    costPrice: amountText(input.costPriceKobo),
    logistics: toDraftLines("logistics", input.logistics),
    batchQuantity: String(input.batchQuantity),
    otherCosts: toDraftLines("other", input.otherCosts),
    cautionType: caution.type,
    cautionPercent: caution.type === "percent" ? String(caution.percent) : blank.cautionPercent,
    cautionFixed: caution.type === "fixed" ? amountText(caution.amountKobo) : "",
    markupPercent: String(input.markupPercent),
    discountType: discount.type,
    discountPercent: discount.type === "percent" ? String(discount.percent) : "",
    discountFixed: discount.type === "fixed" ? amountText(discount.amountKobo) : "",
    deliveryEnabled: deliveryFeeKobo !== null,
    deliveryFee: deliveryFeeKobo === null ? "" : amountText(deliveryFeeKobo),
  };
}
