import type { Kobo, PriceInput } from "./types";

const ROUND_STEP_KOBO = 5000;
const BASIS_POINTS = 10000;

export interface PriceLine {
  priceKobo: Kobo;
  /** Negative when selling at a loss. */
  profitKobo: Kobo;
  /** Fraction of price; 0 when price is 0 to avoid dividing by zero. */
  margin: number;
  customerTotalKobo: Kobo;
}

export interface DiscountLine extends PriceLine {
  belowBreakEven: boolean;
  lossPerItemKobo: Kobo;
}

export interface PriceResult {
  logisticsTotalKobo: Kobo;
  /** Rounded up so the batch total is always fully recovered. */
  logisticsPerItemKobo: Kobo;
  cautionKobo: Kobo;
  baseCostKobo: Kobo;
  recommended: PriceLine;
  discounted: DiscountLine | null;
  discountExceedsPrice: boolean;
}

const sum = (lines: { amountKobo: Kobo }[]): Kobo =>
  lines.reduce((total, line) => total + line.amountKobo, 0);

// Percentages become integer basis points so repeated float math cannot drift.
// Prices round UP to the next step to protect profit.
const toBasisPoints = (percent: number): number =>
  Math.round(percent * (BASIS_POINTS / 100));

const ceilDiv = (numerator: number, denominator: number): number =>
  Math.ceil(numerator / denominator);

const roundUpScaled = (scaledKobo: number): Kobo =>
  ceilDiv(scaledKobo, BASIS_POINTS * ROUND_STEP_KOBO) * ROUND_STEP_KOBO;

const roundUp50 = (kobo: Kobo): Kobo => roundUpScaled(kobo * BASIS_POINTS);

function priceLine(
  priceKobo: Kobo,
  baseCostKobo: Kobo,
  deliveryFeeKobo: Kobo,
): PriceLine {
  const profitKobo = priceKobo - baseCostKobo;
  return {
    priceKobo,
    profitKobo,
    margin: priceKobo === 0 ? 0 : profitKobo / priceKobo,
    customerTotalKobo: priceKobo + deliveryFeeKobo,
  };
}

export function calculatePrice(input: PriceInput): PriceResult {
  const deliveryFeeKobo = input.deliveryFeeKobo ?? 0;
  const logisticsTotalKobo = sum(input.logistics);
  const logisticsPerItemKobo = ceilDiv(
    logisticsTotalKobo,
    Math.max(1, input.batchQuantity),
  );
  const cautionKobo =
    input.caution.type === "percent"
      ? ceilDiv(
          input.costPriceKobo * toBasisPoints(input.caution.percent),
          BASIS_POINTS,
        )
      : input.caution.amountKobo;
  const baseCostKobo =
    input.costPriceKobo +
    logisticsPerItemKobo +
    sum(input.otherCosts) +
    cautionKobo;

  const recommendedKobo = roundUpScaled(
    baseCostKobo * (BASIS_POINTS + toBasisPoints(input.markupPercent)),
  );
  const recommended = priceLine(recommendedKobo, baseCostKobo, deliveryFeeKobo);

  const { discount } = input;
  let discountedKobo: Kobo | null = null;
  if (discount.type === "percent") {
    const keepBp = Math.max(
      0,
      BASIS_POINTS - Math.min(BASIS_POINTS, toBasisPoints(discount.percent)),
    );
    discountedKobo = roundUpScaled(recommendedKobo * keepBp);
  } else if (discount.type === "fixed") {
    discountedKobo = roundUp50(Math.max(0, recommendedKobo - discount.amountKobo));
  }

  const discounted: DiscountLine | null =
    discountedKobo === null
      ? null
      : {
          ...priceLine(discountedKobo, baseCostKobo, deliveryFeeKobo),
          belowBreakEven: discountedKobo < baseCostKobo,
          lossPerItemKobo: Math.max(0, baseCostKobo - discountedKobo),
        };

  return {
    logisticsTotalKobo,
    logisticsPerItemKobo,
    cautionKobo,
    baseCostKobo,
    recommended,
    discounted,
    discountExceedsPrice:
      discount.type === "fixed" && discount.amountKobo >= recommendedKobo,
  };
}
