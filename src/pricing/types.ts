export type Kobo = number;

export interface CostLine {
  label: string;
  amountKobo: Kobo;
}

export type Caution =
  | { type: "percent"; percent: number }
  | { type: "fixed"; amountKobo: Kobo };

export type Discount =
  | { type: "none" }
  | { type: "percent"; percent: number }
  | { type: "fixed"; amountKobo: Kobo };

export interface PriceInput {
  costPriceKobo: Kobo;
  logistics: CostLine[];
  batchQuantity: number;
  otherCosts: CostLine[];
  caution: Caution;
  markupPercent: number;
  discount: Discount;
  deliveryFeeKobo: Kobo | null;
}
