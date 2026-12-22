import { costRows, discountAsPercent } from "./costRows";
import { emptyDraft } from "./draft";

test("reads each row while the rest of the draft is unfinished", () => {
  const rows = costRows({
    ...emptyDraft(),
    logistics: [{ id: "a", label: "", amount: "3,000" }],
    batchQuantity: "2",
    otherCosts: [{ id: "b", label: "Box", amount: "500" }],
    markupPercent: "x",
    deliveryFee: "2,000",
  });
  expect(rows).toEqual({
    costPrice: 0,
    logisticsPerItem: 150_000,
    otherCosts: 50_000,
    caution: 0,
    deliveryFee: 200_000,
  });
});

test("says which row cannot be read, leaving the others", () => {
  const rows = costRows({ ...emptyDraft(), costPrice: "12x", batchQuantity: "0" });
  expect(rows.costPrice).toBeNull();
  expect(rows.logisticsPerItem).toBeNull();
  expect(rows.otherCosts).toBe(0);
});

test("takes a percentage caution from the cost price", () => {
  expect(costRows({ ...emptyDraft(), costPrice: "18,000" }).caution).toBe(90_000);
});

test("has no discount share without a price", () => {
  expect(discountAsPercent({ ...emptyDraft(), discountType: "fixed", discountFixed: "5" })).toBe(0);
});
