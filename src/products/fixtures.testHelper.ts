import type { PriceInput } from "../pricing";
import { InMemoryProductRepository } from "../storage/inMemoryProductRepository";

/** The worked example from PRD section 4. */
export const workedExample: PriceInput = {
  costPriceKobo: 1_000_000,
  logistics: [
    { label: "Transportation", amountKobo: 200_000 },
    { label: "Loading", amountKobo: 100_000 },
  ],
  batchQuantity: 2,
  otherCosts: [{ label: "Packaging", amountKobo: 50_000 }],
  caution: { type: "percent", percent: 5 },
  markupPercent: 30,
  discount: { type: "percent", percent: 10 },
  deliveryFeeKobo: 200_000,
};

/** A repository with a settable clock and predictable ids (id-1, id-2, ...). */
export function testRepository() {
  let time = new Date(2026, 11, 1, 12).getTime();
  let count = 0;
  const repository = new InMemoryProductRepository({
    now: () => time,
    newId: () => `id-${++count}`,
  });
  return {
    repository,
    setDate(day: number) {
      time = new Date(2026, 11, day, 12).getTime();
    },
  };
}
