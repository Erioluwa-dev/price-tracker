import { calculatePrice, type PriceInput } from "../pricing";

/**
 * The highest whole percent off that still recovers the base cost, judged on the
 * rounded price. Null without a valid input.
 */
export function breakEvenPercent(input: PriceInput | null): number | null {
  if (!input) return null;
  for (let percent = 100; percent >= 0; percent -= 1) {
    const { discounted } = calculatePrice({ ...input, discount: { type: "percent", percent } });
    if (discounted && !discounted.belowBreakEven) return percent;
  }
  return null;
}
