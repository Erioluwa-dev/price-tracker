import { Typography } from "heroui-native/text";
import { useEffect, useRef } from "react";
import { View } from "react-native";

import { formatNaira, parseNaira } from "../money";
import { haptics } from "../ui/haptics";
import { PercentSlider } from "../ui/PercentSlider";
import type { CalculatorDraft } from "./draft";
import { Card, ErrorText, Row } from "./Row";

const MARKUP_MAX = 100;
const DISCOUNT_MAX = 50;

interface PricingCardProps {
  draft: CalculatorDraft;
  discountPercent: number;
  breakEven: number | null;
  /** Null while there is no valid price to judge. */
  belowBreakEven: boolean | null;
  errors: { markup?: string; discount?: string };
  hint?: string;
  onOpen: (target: "markup" | "discount") => void;
  onChange: (changes: Partial<CalculatorDraft>) => void;
}

const clamp = (value: number, max: number): number => Math.min(max, Math.max(0, value || 0));

/** A warning tap each time the discount crosses below cost, but not for one already there. */
function useLossWarning(below: boolean | null) {
  const last = useRef(below);
  useEffect(() => {
    if (below === null) return;
    if (below && last.current !== true) haptics.warn();
    last.current = below;
  }, [below]);
}

function discountText({ discountType, discountPercent, discountFixed }: CalculatorDraft): string {
  if (discountType === "fixed") {
    const kobo = parseNaira(discountFixed);
    if (kobo !== null) return formatNaira(kobo);
    return discountFixed.trim() || "₦0";
  }
  const percent = discountType === "percent" ? discountPercent.trim() : "";
  return `${percent || "0"}%`;
}

export function PricingCard({
  draft,
  discountPercent,
  breakEven,
  belowBreakEven,
  errors,
  hint,
  onOpen,
  onChange,
}: PricingCardProps) {
  useLossWarning(belowBreakEven);
  const markup = `${draft.markupPercent.trim() || "0"}%`;
  const discount = discountText(draft);

  return (
    <Card>
      <Row
        label="Markup"
        value={markup}
        error={errors.markup}
        chevron={false}
        onPress={() => onOpen("markup")}
      />
      <PercentSlider
        label="Markup slider"
        value={clamp(Number(draft.markupPercent), MARKUP_MAX)}
        min={0}
        max={MARKUP_MAX}
        step={1}
        valueText={markup}
        onChange={(value) => onChange({ markupPercent: String(value) })}
      />
      {hint ? (
        <Typography className="pb-1 text-[15px] font-normal text-muted">{hint}</Typography>
      ) : null}
      <Row
        label="Discount"
        value={discount}
        error={errors.discount}
        chevron={false}
        onPress={() => onOpen("discount")}
      />
      <PercentSlider
        label="Discount slider"
        value={clamp(discountPercent, DISCOUNT_MAX)}
        min={0}
        max={DISCOUNT_MAX}
        step={1}
        valueText={discount}
        mark={breakEven ?? undefined}
        onChange={(value) =>
          onChange(
            value === 0
              ? { discountType: "none", discountPercent: "" }
              : { discountType: "percent", discountPercent: String(value) },
          )
        }
      />
      <View className="pb-3 pt-1">
        {belowBreakEven ? (
          <ErrorText message="Below break-even. You can still save it." />
        ) : breakEven === null ? null : (
          <Typography className="text-[15px] font-normal text-muted">
            {`You lose money past ${breakEven}%`}
          </Typography>
        )}
      </View>
    </Card>
  );
}
