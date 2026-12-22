import { PressableFeedback } from "heroui-native/pressable-feedback";
import { Typography } from "heroui-native/text";

import { formatNaira } from "../money";
import type { PriceResult } from "../pricing";
import { RollingAmount } from "../ui/RollingAmount";

interface PriceHeroProps {
  result: PriceResult | null;
  costBlank: boolean;
  onPress: () => void;
}

function summary(result: PriceResult | null, costBlank: boolean) {
  if (!result) {
    return {
      kobo: 0,
      text: costBlank ? "Add the cost price to begin" : "Check the costs marked below",
      colour: "text-muted",
    };
  }
  const line = result.discounted ?? result.recommended;
  return line.profitKobo < 0
    ? {
        kobo: line.priceKobo,
        text: `You lose ${formatNaira(-line.profitKobo)} on each one`,
        colour: "text-danger",
      }
    : {
        kobo: line.priceKobo,
        text: `You make ${formatNaira(line.profitKobo)}, ${(line.margin * 100).toFixed(1)}% margin`,
        colour: "text-profit",
      };
}

/** The price the customer pays and what it earns; opens the breakdown. */
export function PriceHero({ result, costBlank, onPress }: PriceHeroProps) {
  const { kobo, text, colour } = summary(result, costBlank);
  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel="See how it adds up"
      accessibilityValue={{ text: `${formatNaira(kobo)}. ${text}` }}
      accessibilityState={{ disabled: !result }}
      isDisabled={!result}
      className="items-center px-6 pb-3 pt-2"
      onPress={onPress}
    >
      <RollingAmount kobo={kobo} size={60} tone={result ? "text" : "faint"} />
      <Typography className={`text-center text-[17px] font-medium ${colour}`}>{text}</Typography>
    </PressableFeedback>
  );
}
