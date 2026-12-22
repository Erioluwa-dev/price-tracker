import { calculatePrice, type Kobo, type PriceInput } from "../pricing";
import { draftToInput, type CalculatorDraft, type DraftLine } from "./draft";

/** What each cost row shows; null when its own text cannot be read. */
export interface CostRows {
  costPrice: Kobo | null;
  logisticsPerItem: Kobo | null;
  otherCosts: Kobo | null;
  caution: Kobo | null;
  deliveryFee: Kobo | null;
}

// A valid draft with nothing in it, so one row can be read while others are unfinished.
const neutral = (draft: CalculatorDraft): CalculatorDraft => ({
  ...draft,
  name: "",
  costPrice: "1",
  logistics: [],
  batchQuantity: "1",
  otherCosts: [],
  cautionType: "fixed",
  cautionFixed: "",
  markupPercent: "0",
  discountType: "none",
  deliveryEnabled: false,
});

// A line with no name yet still has an amount worth showing.
const labelled = (lines: DraftLine[]): DraftLine[] => lines.map((line) => ({ ...line, label: "x" }));

export function costRows(draft: CalculatorDraft): CostRows {
  const blank = neutral(draft);
  const read = (changes: Partial<CalculatorDraft>): PriceInput | null =>
    draftToInput({ ...blank, ...changes }).input;

  const costPrice =
    draft.costPrice.trim() === ""
      ? 0
      : (read({ costPrice: draft.costPrice })?.costPriceKobo ?? null);
  const logistics = read({
    logistics: labelled(draft.logistics),
    batchQuantity: draft.batchQuantity,
  });
  const other = read({ otherCosts: labelled(draft.otherCosts) });
  // Without a cost price, a percentage is taken of nothing.
  const hasCost = costPrice !== null && costPrice > 0;
  const caution = read({
    costPrice: hasCost ? draft.costPrice : blank.costPrice,
    cautionType: draft.cautionType,
    cautionPercent: draft.cautionPercent,
    cautionFixed: draft.cautionFixed,
  });
  const delivery = read({ deliveryEnabled: true, deliveryFee: draft.deliveryFee });

  let cautionKobo: Kobo | null = null;
  if (caution) {
    cautionKobo =
      draft.cautionType === "percent" && !hasCost ? 0 : calculatePrice(caution).cautionKobo;
  }

  return {
    costPrice,
    logisticsPerItem: logistics ? calculatePrice(logistics).logisticsPerItemKobo : null,
    otherCosts: other ? calculatePrice(other).baseCostKobo - other.costPriceKobo : null,
    caution: cautionKobo,
    deliveryFee: delivery?.deliveryFeeKobo ?? null,
  };
}

/** The price before any discount, or null while the rest of the draft is invalid. */
export function undiscountedInput(draft: CalculatorDraft): PriceInput | null {
  return draftToInput({ ...draft, discountType: "none" }).input;
}

/** Where the discount sits on a percent scale; a ₦ discount as its share of the price. */
export function discountAsPercent(draft: CalculatorDraft): number {
  if (draft.discountType === "none") return 0;
  if (draft.discountType === "percent") return Number(draft.discountPercent) || 0;
  const input = undiscountedInput(draft);
  const fixed = draftToInput({
    ...neutral(draft),
    costPrice: draft.discountFixed,
  }).input;
  if (!input || !fixed) return 0;
  const { priceKobo } = calculatePrice(input).recommended;
  return priceKobo === 0 ? 0 : Math.round((fixed.costPriceKobo / priceKobo) * 100);
}
