import { calculatePrice } from "./calculatePrice";
import type { PriceInput } from "./types";

const naira = (n: number) => n * 100;

const example: PriceInput = {
  costPriceKobo: naira(10000),
  logistics: [
    { label: "Transportation", amountKobo: naira(2000) },
    { label: "Loading", amountKobo: naira(1000) },
  ],
  batchQuantity: 2,
  otherCosts: [{ label: "Packaging", amountKobo: naira(500) }],
  caution: { type: "percent", percent: 5 },
  markupPercent: 30,
  discount: { type: "percent", percent: 10 },
  deliveryFeeKobo: naira(2000),
};

describe("calculatePrice worked example", () => {
  const r = calculatePrice(example);

  it("computes costs", () => {
    expect(r.logisticsTotalKobo).toBe(naira(3000));
    expect(r.logisticsPerItemKobo).toBe(naira(1500));
    expect(r.cautionKobo).toBe(naira(500));
    expect(r.baseCostKobo).toBe(naira(12500));
  });

  it("computes recommended price", () => {
    expect(r.recommended.priceKobo).toBe(naira(16250));
    expect(r.recommended.profitKobo).toBe(naira(3750));
    expect(r.recommended.margin).toBeCloseTo(0.2308, 4);
    expect(r.recommended.customerTotalKobo).toBe(naira(18250));
  });

  it("computes discount price", () => {
    expect(r.discounted).not.toBeNull();
    expect(r.discounted?.priceKobo).toBe(naira(14650));
    expect(r.discounted?.profitKobo).toBe(naira(2150));
    expect(r.discounted?.customerTotalKobo).toBe(naira(16650));
    expect(r.discounted?.belowBreakEven).toBe(false);
    expect(r.discounted?.lossPerItemKobo).toBe(0);
    expect(r.discountExceedsPrice).toBe(false);
  });
});

describe("delivery", () => {
  it("changes only customer totals", () => {
    const on = calculatePrice(example);
    const off = calculatePrice({ ...example, deliveryFeeKobo: null });
    expect(off.recommended.customerTotalKobo).toBe(naira(16250));
    expect(off.discounted?.customerTotalKobo).toBe(naira(14650));
    expect({ ...on.recommended, customerTotalKobo: 0 }).toEqual({
      ...off.recommended,
      customerTotalKobo: 0,
    });
    expect(on.discounted?.priceKobo).toBe(off.discounted?.priceKobo);
    expect(on.discounted?.profitKobo).toBe(off.discounted?.profitKobo);
    expect(on.baseCostKobo).toBe(off.baseCostKobo);
  });
});

describe("discount edge cases", () => {
  it("is null when discount is none", () => {
    const r = calculatePrice({ ...example, discount: { type: "none" } });
    expect(r.discounted).toBeNull();
    expect(r.discountExceedsPrice).toBe(false);
  });

  it("flags below break-even with loss per item", () => {
    const r = calculatePrice({
      ...example,
      discount: { type: "percent", percent: 30 },
    });
    expect(r.discounted?.priceKobo).toBe(naira(11400));
    expect(r.discounted?.belowBreakEven).toBe(true);
    expect(r.discounted?.lossPerItemKobo).toBe(naira(1100));
    expect(r.discounted?.profitKobo).toBe(-naira(1100));
  });

  it("handles a fixed discount", () => {
    const r = calculatePrice({
      ...example,
      discount: { type: "fixed", amountKobo: naira(1625) },
    });
    expect(r.discounted?.priceKobo).toBe(naira(14650));
  });

  it("clamps a fixed discount at or above the price to zero", () => {
    const r = calculatePrice({
      ...example,
      discount: { type: "fixed", amountKobo: naira(16250) },
    });
    expect(r.discountExceedsPrice).toBe(true);
    expect(r.discounted?.priceKobo).toBe(0);
    expect(r.discounted?.margin).toBe(0);
    expect(r.discounted?.belowBreakEven).toBe(true);
    expect(r.discounted?.lossPerItemKobo).toBe(naira(12500));
  });
});

describe("other edge cases", () => {
  const bare: PriceInput = {
    costPriceKobo: naira(1000),
    logistics: [],
    batchQuantity: 1,
    otherCosts: [],
    caution: { type: "fixed", amountKobo: 0 },
    markupPercent: 0,
    discount: { type: "none" },
    deliveryFeeKobo: null,
  };

  it("handles markup 0, batch 1, no lines, fixed caution zero", () => {
    const r = calculatePrice(bare);
    expect(r.baseCostKobo).toBe(naira(1000));
    expect(r.recommended.priceKobo).toBe(naira(1000));
    expect(r.recommended.profitKobo).toBe(0);
    expect(r.recommended.margin).toBe(0);
  });

  it("uses a fixed caution amount", () => {
    const r = calculatePrice({
      ...bare,
      caution: { type: "fixed", amountKobo: naira(120) },
    });
    expect(r.cautionKobo).toBe(naira(120));
    expect(r.baseCostKobo).toBe(naira(1120));
    expect(r.recommended.priceKobo).toBe(naira(1150));
  });

  it("rounds up to next 50 naira", () => {
    const r = calculatePrice({ ...bare, costPriceKobo: 100001 });
    expect(r.recommended.priceKobo).toBe(105000);
  });

  it("leaves exact multiples unchanged", () => {
    const r = calculatePrice({ ...bare, costPriceKobo: 105000 });
    expect(r.recommended.priceKobo).toBe(105000);
  });

  it("rounds logistics per item up", () => {
    const r = calculatePrice({
      ...bare,
      logistics: [{ label: "Transportation", amountKobo: 1000 }],
      batchQuantity: 3,
    });
    expect(r.logisticsPerItemKobo).toBe(334);
  });

  it("rounds percent caution up", () => {
    const r = calculatePrice({
      ...bare,
      costPriceKobo: 10001,
      caution: { type: "percent", percent: 5 },
    });
    expect(r.cautionKobo).toBe(501);
  });

  it("avoids float drift on awkward percents", () => {
    const r = calculatePrice({
      ...bare,
      costPriceKobo: 10000,
      caution: { type: "percent", percent: 0.07 },
    });
    expect(r.cautionKobo).toBe(7);
  });
});
