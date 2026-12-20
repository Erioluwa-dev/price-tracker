import type { CostLine, PriceInput } from "../pricing/types";

export type FieldKey =
  | "name"
  | "costPrice"
  | "logistics"
  | "batchQuantity"
  | "otherCosts"
  | "caution"
  | "markup"
  | "discount"
  | "deliveryFee";

export type FieldMessages = Partial<Record<FieldKey, string>>;

export type ValidationResult =
  | { ok: true }
  | { ok: false; errors: FieldMessages; hints: FieldMessages };

const HIGH_MARKUP_PERCENT = 300;

const isNumber = (value: number): boolean => Number.isFinite(value);

function validateLines(lines: CostLine[]): string | undefined {
  if (lines.some((line) => line.label.trim() === "")) return "Give each line a name";
  if (lines.some((line) => !isNumber(line.amountKobo) || line.amountKobo < 0)) {
    return "Cannot be negative";
  }
  return undefined;
}

function validatePercent(percent: number): string | undefined {
  return isNumber(percent) && percent >= 0 && percent <= 100
    ? undefined
    : "Enter a percent from 0 to 100";
}

function validateAmount(amountKobo: number): string | undefined {
  return isNumber(amountKobo) && amountKobo >= 0 ? undefined : "Cannot be negative";
}

export function validateProduct(name: string, input: PriceInput): ValidationResult {
  const errors: FieldMessages = {};
  const hints: FieldMessages = {};

  if (name.trim() === "") errors.name = "Enter a product name";

  if (!isNumber(input.costPriceKobo) || input.costPriceKobo === 0) {
    errors.costPrice = "Enter the cost price";
  } else if (input.costPriceKobo < 0) {
    errors.costPrice = "Cannot be negative";
  }

  const logisticsError = validateLines(input.logistics);
  if (logisticsError) errors.logistics = logisticsError;

  const otherCostsError = validateLines(input.otherCosts);
  if (otherCostsError) errors.otherCosts = otherCostsError;

  if (!Number.isInteger(input.batchQuantity) || input.batchQuantity < 1) {
    errors.batchQuantity = "Must be a whole number of 1 or more";
  }

  const cautionError =
    input.caution.type === "percent"
      ? validatePercent(input.caution.percent)
      : validateAmount(input.caution.amountKobo);
  if (cautionError) errors.caution = cautionError;

  if (!isNumber(input.markupPercent)) {
    errors.markup = "Enter the markup";
  } else if (input.markupPercent < 0) {
    errors.markup = "Cannot be negative";
  } else if (input.markupPercent > HIGH_MARKUP_PERCENT) {
    hints.markup = "That is a very high markup, check this";
  }

  if (input.discount.type === "percent") {
    const discountError = validatePercent(input.discount.percent);
    if (discountError) errors.discount = discountError;
  } else if (input.discount.type === "fixed") {
    const discountError = validateAmount(input.discount.amountKobo);
    if (discountError) errors.discount = discountError;
  }

  if (input.deliveryFeeKobo !== null) {
    const deliveryError = validateAmount(input.deliveryFeeKobo);
    if (deliveryError) errors.deliveryFee = deliveryError;
  }

  if (Object.keys(errors).length === 0 && Object.keys(hints).length === 0) return { ok: true };
  return { ok: false, errors, hints };
}
