import type { PriceInput } from "../pricing/types";
import { validateProduct } from "./index";

const valid: PriceInput = {
  costPriceKobo: 1000000,
  logistics: [{ label: "Transportation", amountKobo: 50000 }],
  batchQuantity: 10,
  otherCosts: [{ label: "Packaging", amountKobo: 10000 }],
  caution: { type: "percent", percent: 5 },
  markupPercent: 30,
  discount: { type: "percent", percent: 10 },
  deliveryFeeKobo: 200000,
};

const withInput = (patch: Partial<PriceInput>): PriceInput => ({ ...valid, ...patch });

const errorsOf = (name: string, input: PriceInput) => validateProduct(name, input).errors;

const OK = { ok: true, errors: {}, hints: {} };

describe("validateProduct", () => {
  it("accepts a valid product", () => {
    expect(validateProduct("Rice", valid)).toEqual(OK);
  });

  it("accepts minimal values: markup 0, no discount, no delivery, batch 1", () => {
    const input = withInput({
      markupPercent: 0,
      discount: { type: "none" },
      deliveryFeeKobo: null,
      batchQuantity: 1,
      logistics: [],
      otherCosts: [],
      caution: { type: "fixed", amountKobo: 0 },
    });
    expect(validateProduct("Rice", input)).toEqual(OK);
  });

  it("requires a name", () => {
    expect(errorsOf("", valid).name).toBe("Enter a product name");
    expect(errorsOf("   ", valid).name).toBe("Enter a product name");
  });

  it("requires a cost price above zero", () => {
    expect(errorsOf("Rice", withInput({ costPriceKobo: 0 })).costPrice).toBe(
      "Enter the cost price",
    );
    expect(errorsOf("Rice", withInput({ costPriceKobo: Number.NaN })).costPrice).toBe(
      "Enter the cost price",
    );
  });

  it("rejects a negative cost price", () => {
    expect(errorsOf("Rice", withInput({ costPriceKobo: -1 })).costPrice).toBe(
      "Cannot be negative",
    );
  });

  it("rejects negative logistics and other cost amounts", () => {
    expect(
      errorsOf("Rice", withInput({ logistics: [{ label: "Fuel", amountKobo: -5 }] })).logistics,
    ).toBe("Cannot be negative");
    expect(
      errorsOf("Rice", withInput({ otherCosts: [{ label: "Tax", amountKobo: -5 }] })).otherCosts,
    ).toBe("Cannot be negative");
  });

  it("requires a label on every cost line", () => {
    expect(
      errorsOf("Rice", withInput({ logistics: [{ label: "  ", amountKobo: 100 }] })).logistics,
    ).toBe("Give each line a name");
    expect(
      errorsOf("Rice", withInput({ otherCosts: [{ label: "", amountKobo: 100 }] })).otherCosts,
    ).toBe("Give each line a name");
  });

  it("requires a whole batch quantity of 1 or more", () => {
    for (const batchQuantity of [0, -2, 1.5, Number.NaN]) {
      expect(errorsOf("Rice", withInput({ batchQuantity })).batchQuantity).toBe(
        "Must be a whole number of 1 or more",
      );
    }
  });

  it("requires markup of 0 or more", () => {
    expect(errorsOf("Rice", withInput({ markupPercent: -1 })).markup).toBe("Cannot be negative");
    expect(errorsOf("Rice", withInput({ markupPercent: Number.NaN })).markup).toBe(
      "Enter the markup",
    );
  });

  it("hints, without erroring, when markup is above 300", () => {
    const result = validateProduct("Rice", withInput({ markupPercent: 301 }));
    expect(result).toEqual({
      ok: true,
      errors: {},
      hints: { markup: "That is a very high markup, check this" },
    });
  });

  it("keeps the markup hint alongside real errors with ok false", () => {
    const result = validateProduct("", withInput({ markupPercent: 400 }));
    expect(result.ok).toBe(false);
    expect(result.hints.markup).toBeDefined();
  });

  it("does not hint at exactly 300", () => {
    expect(validateProduct("Rice", withInput({ markupPercent: 300 }))).toEqual(OK);
  });

  it("limits discount percent to 0-100", () => {
    expect(
      errorsOf("Rice", withInput({ discount: { type: "percent", percent: 101 } })).discount,
    ).toBe("Enter a percent from 0 to 100");
    expect(
      errorsOf("Rice", withInput({ discount: { type: "percent", percent: -1 } })).discount,
    ).toBe("Enter a percent from 0 to 100");
    expect(
      errorsOf("Rice", withInput({ discount: { type: "percent", percent: 100 } })).discount,
    ).toBeUndefined();
  });

  it("rejects a negative fixed discount", () => {
    expect(
      errorsOf("Rice", withInput({ discount: { type: "fixed", amountKobo: -1 } })).discount,
    ).toBe("Cannot be negative");
  });

  it("limits caution percent to 0-100", () => {
    expect(
      errorsOf("Rice", withInput({ caution: { type: "percent", percent: 101 } })).caution,
    ).toBe("Enter a percent from 0 to 100");
    expect(
      errorsOf("Rice", withInput({ caution: { type: "percent", percent: -1 } })).caution,
    ).toBe("Enter a percent from 0 to 100");
  });

  it("rejects a negative fixed caution", () => {
    expect(
      errorsOf("Rice", withInput({ caution: { type: "fixed", amountKobo: -1 } })).caution,
    ).toBe("Cannot be negative");
  });

  it("rejects a negative delivery fee but allows null and zero", () => {
    expect(errorsOf("Rice", withInput({ deliveryFeeKobo: -1 })).deliveryFee).toBe(
      "Cannot be negative",
    );
    expect(validateProduct("Rice", withInput({ deliveryFeeKobo: null }))).toEqual(OK);
    expect(validateProduct("Rice", withInput({ deliveryFeeKobo: 0 }))).toEqual(OK);
  });

  it("does not check a fixed discount against the price", () => {
    const input = withInput({ discount: { type: "fixed", amountKobo: 999999999 } });
    expect(validateProduct("Rice", input)).toEqual(OK);
  });

  it("reports several errors at once", () => {
    const result = validateProduct("", withInput({ costPriceKobo: 0, batchQuantity: 0 }));
    expect(result.ok).toBe(false);
    expect(Object.keys(result.errors).sort()).toEqual(["batchQuantity", "costPrice", "name"]);
  });
});
