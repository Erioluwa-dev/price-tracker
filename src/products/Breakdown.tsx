import { Separator } from "heroui-native/separator";
import { Typography } from "heroui-native/text";
import { StyleSheet, View } from "react-native";

import { formatNaira } from "../money";
import { calculatePrice, type PriceInput } from "../pricing";

type Look = "plain" | "strong" | "profit" | "loss";

const looks: Record<Look, { label: string; value: string }> = {
  plain: { label: "font-normal text-muted", value: "font-normal text-foreground" },
  strong: {
    label: "font-semibold text-foreground",
    value: "font-semibold text-foreground",
  },
  profit: { label: "font-semibold text-profit", value: "font-semibold text-profit" },
  loss: { label: "font-semibold text-danger", value: "font-semibold text-danger" },
};

interface LineProps {
  label: string;
  value: string;
  /** What is written on the left, when it says more or less than `label`. */
  shown?: string;
  /** What `shown` and `sub` add to `label`, for screen readers. */
  detail?: string;
  sub?: string;
  look?: Look;
}

// Grouped so a screen reader says the name and the value together.
function Line({
  label,
  value,
  shown = label,
  detail,
  sub,
  look = "plain",
}: LineProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      accessibilityValue={detail === undefined ? undefined : { text: detail }}
      className="py-[11px]"
    >
      <View className="flex-row justify-between gap-4">
        <Typography className={`shrink text-[17px] ${looks[look].label}`}>
          {shown}
        </Typography>
        <Typography
          className={`text-[17px] ${looks[look].value}`}
          style={styles.figures}
        >
          {value}
        </Typography>
      </View>
      {sub === undefined ? null : (
        <Typography className="pt-1 text-[15px] leading-[21px] font-normal text-muted">
          {sub}
        </Typography>
      )}
    </View>
  );
}

const Rule = () => <Separator className="my-[5px] bg-line" />;

/** How one price is made up: costs, what the seller keeps, what is paid. */
export function Breakdown({
  input,
  price,
}: {
  input: PriceInput;
  price: "discount" | "full";
}) {
  const result = calculatePrice(input);
  const line =
    price === "discount" && result.discounted
      ? result.discounted
      : result.recommended;
  const { caution, deliveryFeeKobo } = input;
  const loses = line.profitKobo < 0;
  const margin = `${(line.margin * 100).toFixed(1)}% margin`;
  const percent =
    caution.type === "percent" ? `${caution.percent}%` : undefined;
  const logistics = `${input.logistics
    .map((cost) => `${cost.label} ${formatNaira(cost.amountKobo)}`)
    .join(" + ")}, shared by ${input.batchQuantity}`;

  return (
    <View>
      <Line label="Cost price" value={formatNaira(input.costPriceKobo)} />
      {result.logisticsTotalKobo > 0 && (
        <Line
          label="Logistics per item"
          shown="Logistics"
          value={formatNaira(result.logisticsPerItemKobo)}
          sub={logistics}
          detail={logistics}
        />
      )}
      {input.otherCosts.map((cost, index) => (
        <Line
          key={index}
          label={cost.label}
          value={formatNaira(cost.amountKobo)}
        />
      ))}
      <Line
        label="Caution"
        shown={percent === undefined ? "Caution" : `Caution, ${percent}`}
        detail={percent}
        value={formatNaira(result.cautionKobo)}
      />
      <Rule />
      <Line
        label="Base cost"
        value={formatNaira(result.baseCostKobo)}
        look="strong"
      />
      <Line
        label={loses ? "Your loss" : "Your profit"}
        shown={loses ? "Your loss" : `Your profit, ${margin}`}
        detail={loses ? undefined : margin}
        value={formatNaira(line.profitKobo)}
        look={loses ? "loss" : "profit"}
      />
      <Rule />
      <Line label="Price" value={formatNaira(line.priceKobo)} look="strong" />
      {deliveryFeeKobo !== null && (
        <>
          <Line label="Delivery" value={formatNaira(deliveryFeeKobo)} />
          <Line
            label="Customer pays"
            value={formatNaira(line.customerTotalKobo)}
            look="strong"
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ figures: { fontVariant: ["tabular-nums"] } });
