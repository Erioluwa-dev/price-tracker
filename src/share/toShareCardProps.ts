import { calculatePrice, type Kobo } from "../pricing";
import type { Product } from "../storage/types";

// The image goes to customers, so this lists what may leave the phone. Never
// widen it to a Product, PriceInput or PriceResult: those carry cost and profit.
export interface ShareCardProps {
  name: string;
  sellingPriceKobo: Kobo;
  discountPriceKobo: Kobo | null;
  deliveryFeeKobo: Kobo | null;
}

export function toShareCardProps({ name, input }: Product): ShareCardProps {
  const { recommended, discounted } = calculatePrice(input);
  return {
    name,
    sellingPriceKobo: recommended.priceKobo,
    // Rounding can cancel a small discount; "you pay" the same price is noise.
    discountPriceKobo:
      discounted && discounted.priceKobo < recommended.priceKobo
        ? discounted.priceKobo
        : null,
    deliveryFeeKobo: input.deliveryFeeKobo,
  };
}
