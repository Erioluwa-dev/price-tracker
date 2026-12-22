import { calculatePrice, type PriceInput } from "../pricing";
import { breakEvenPercent } from "./breakEven";

const input: PriceInput = {
  costPriceKobo: 1_000_000,
  logistics: [],
  batchQuantity: 1,
  otherCosts: [],
  caution: { type: "percent", percent: 5 },
  markupPercent: 30,
  discount: { type: "none" },
  deliveryFeeKobo: null,
};

const losesAt = (percent: number) =>
  calculatePrice({ ...input, discount: { type: "percent", percent } }).discounted?.belowBreakEven;

test("is the last whole percent that does not lose money, on the rounded price", () => {
  expect(breakEvenPercent(input)).toBe(23);
  expect(losesAt(23)).toBe(false);
  expect(losesAt(24)).toBe(true);
});

test("is zero when there is no markup", () => {
  expect(breakEvenPercent({ ...input, markupPercent: 0 })).toBe(0);
});

test("ignores the discount already on the input", () => {
  expect(breakEvenPercent({ ...input, discount: { type: "percent", percent: 50 } })).toBe(23);
});

test("is unknown without a valid input", () => {
  expect(breakEvenPercent(null)).toBeNull();
});
