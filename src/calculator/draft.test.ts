import type { PriceInput } from "../pricing";
import { draftToInput, emptyDraft, inputToDraft, type CalculatorDraft } from "./draft";

const draft = (changes: Partial<CalculatorDraft> = {}): CalculatorDraft => ({
  ...emptyDraft(),
  name: "Bag",
  costPrice: "10,000",
  ...changes,
});

const saved: PriceInput = {
  costPriceKobo: 1000050,
  logistics: [
    { label: "Transportation", amountKobo: 200000 },
    { label: "Storage", amountKobo: 0 },
  ],
  batchQuantity: 2,
  otherCosts: [{ label: "Packaging", amountKobo: 50000 }],
  caution: { type: "percent", percent: 2.5 },
  markupPercent: 30,
  discount: { type: "percent", percent: 10 },
  deliveryFeeKobo: 200000,
};

describe("emptyDraft", () => {
  it("has the PRD defaults", () => {
    expect(emptyDraft()).toMatchObject({
      cautionType: "percent",
      cautionPercent: "5",
      markupPercent: "30",
      batchQuantity: "1",
      discountType: "none",
      deliveryEnabled: false,
      otherCosts: [],
    });
    expect(emptyDraft().logistics).toEqual([
      expect.objectContaining({ label: "Transportation", amount: "" }),
    ]);
  });
});

describe("draftToInput", () => {
  it("drops lines with a blank amount", () => {
    expect(draftToInput(draft()).input).toMatchObject({
      costPriceKobo: 1000000,
      logistics: [],
      deliveryFeeKobo: null,
    });
  });

  it.each([
    ["costPrice", { costPrice: "12x" }],
    ["batchQuantity", { batchQuantity: "2x" }],
    ["batchQuantity", { batchQuantity: "" }],
    ["batchQuantity", { batchQuantity: "1.5" }],
    ["batchQuantity", { batchQuantity: "0" }],
    ["markup", { markupPercent: "" }],
    ["markup", { markupPercent: "3o" }],
    ["markup", { markupPercent: "-5" }],
    ["caution", { cautionPercent: "12x" }],
    ["caution", { cautionType: "fixed", cautionFixed: "12x" }],
    ["discount", { discountType: "percent", discountPercent: "101" }],
    ["discount", { discountType: "fixed", discountFixed: "12x" }],
    ["deliveryFee", { deliveryEnabled: true, deliveryFee: "12x" }],
  ] as const)("reports an error on %s for %o", (field, changes) => {
    const result = draftToInput(draft(changes));
    expect(result.errors[field]).toBeTruthy();
    expect(result.input).toBeNull();
  });

  it("reports unparseable and unnamed lines per line", () => {
    const result = draftToInput(
      draft({
        logistics: [{ id: "a", label: "Transportation", amount: "12x" }],
        otherCosts: [{ id: "b", label: " ", amount: "500" }],
      }),
    );
    expect(result.lineErrors.logistics.a.amount).toBeTruthy();
    expect(result.lineErrors.otherCosts.b.label).toBe("Give this line a name");
    expect(result.input).toBeNull();
  });

  it("keeps a missing name out of the pricing result", () => {
    const result = draftToInput(draft({ name: " " }));
    expect(result.errors.name).toBeTruthy();
    expect(result.input).not.toBeNull();
  });

  it("rejects a fixed discount above the recommended price, but not one equal to it", () => {
    const fixed = (discountFixed: string) =>
      draftToInput(draft({ discountType: "fixed", discountFixed }));
    // 10,000 + 5% caution, 30% markup, rounded up = 13,650
    expect(fixed("13,650").input).not.toBeNull();
    expect(fixed("13,651").input).toBeNull();
    expect(fixed("13,651").errors.discount).toContain("₦13,650");
  });

  it("treats a blank discount or delivery fee as nothing", () => {
    expect(
      draftToInput(draft({ discountType: "percent", deliveryEnabled: true })).input,
    ).toMatchObject({ discount: { type: "none" }, deliveryFeeKobo: 0 });
  });

  it("hints at a very high markup without blocking", () => {
    const result = draftToInput(draft({ markupPercent: "400" }));
    expect(result.hints.markup).toBeTruthy();
    expect(result.input).not.toBeNull();
  });
});

describe("round trip", () => {
  it.each<[string, PriceInput]>([
    ["percent caution and discount", saved],
    [
      "fixed caution and discount, no delivery",
      {
        ...saved,
        logistics: [],
        otherCosts: [],
        caution: { type: "fixed", amountKobo: 12345 },
        discount: { type: "fixed", amountKobo: 100000 },
        deliveryFeeKobo: null,
      },
    ],
    [
      "zero values",
      {
        ...saved,
        caution: { type: "percent", percent: 0 },
        markupPercent: 0,
        discount: { type: "none" },
        deliveryFeeKobo: 0,
      },
    ],
  ])("%s", (_, input) => {
    const result = draftToInput(inputToDraft("Bag", input));
    expect(result.name).toBe("Bag");
    expect(result.input).toEqual(input);
  });
});
