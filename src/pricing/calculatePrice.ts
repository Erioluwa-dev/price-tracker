import type { Kobo, PriceInput } from "./types";

const ROUND_STEP_KOBO = 5000;
const BASIS_POINTS = 10000;

export interface PriceLine {
  /** Selling price per item. */
  priceKobo: Kobo;
  /** priceKobo minus baseCostKobo; negative when selling at a loss. */
  profitKobo: Kobo;
  /** profitKobo / priceKobo as a fraction; 0 when price is 0. */
  margin: number;
  /** priceKobo plus the delivery fee (0 when delivery is off). */
  customerTotalKobo: Kobo;
}

export interface DiscountLine extends PriceLine {
  /** True when priceKobo is below baseCostKobo. */
  belowBreakEven: boolean;
  /** baseCostKobo minus priceKobo when below break-even, otherwise 0. */
  lossPerItemKobo: Kobo;
}

export interface PriceResult {
  logisticsTotalKobo: Kobo;
  /** Logistics total spread over the batch, rounded up. */
  logisticsPerItemKobo: Kobo;
  cautionKobo: Kobo;
  /** Cost + logistics per item + other costs + caution. */
  baseCostKobo: Kobo;
  recommended: PriceLine;
  /** Null when the discount type is "none". */
  discounted: DiscountLine | null;
  /** True when a fixed discount is at least the recommended price. */
  discountExceedsPrice: boolean;
}

const sum = (lines: { amountKobo: Kobo }[]): Kobo =>
  lines.reduce((total, line) => total + line.amountKobo, 0);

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
