import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { formatNaira } from "../money";
import { calculatePrice, type PriceInput, type PriceLine } from "../pricing";
import { colors, spacing } from "../ui/theme";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

// Grouped so a screen reader says the name and the value together.
function Line({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const Note = ({ text }: { text: string }) => (
  <Text style={styles.note}>{text}</Text>
);

const formatMargin = (margin: number) => `${(margin * 100).toFixed(1)}%`;

function PriceLines({ name, line }: { name: string; line: PriceLine }) {
  return (
    <>
      <Line label={`${name} price`} value={formatNaira(line.priceKobo)} />
      <Line label={`${name} profit`} value={formatNaira(line.profitKobo)} />
      <Line label={`${name} margin`} value={formatMargin(line.margin)} />
    </>
  );
}

export function Breakdown({ input }: { input: PriceInput }) {
  const result = calculatePrice(input);
  const { caution, discount } = input;
  const { recommended, discounted } = result;

  return (
    <>
      <Section title="Cost">
        <Line label="Cost price" value={formatNaira(input.costPriceKobo)} />
      </Section>

      <Section title="Logistics">
        {input.logistics.length === 0 && <Note text="No logistics costs" />}
        {input.logistics.map((cost, index) => (
          <Line
            key={index}
            label={cost.label}
            value={formatNaira(cost.amountKobo)}
          />
        ))}
        <Line
          label="Logistics total"
          value={formatNaira(result.logisticsTotalKobo)}
        />
        <Line label="Items in batch" value={String(input.batchQuantity)} />
        <Line
          label="Logistics per item"
          value={formatNaira(result.logisticsPerItemKobo)}
        />
      </Section>

      <Section title="Other costs">
        {input.otherCosts.length === 0 && <Note text="No other costs" />}
        {input.otherCosts.map((cost, index) => (
          <Line
            key={index}
            label={cost.label}
            value={formatNaira(cost.amountKobo)}
          />
        ))}
      </Section>

      <Section title="Pricing">
        <Line
          label={
            caution.type === "percent"
              ? `Caution (${caution.percent}% of cost)`
              : "Caution (fixed amount)"
          }
          value={formatNaira(result.cautionKobo)}
        />
        <Line label="Base cost" value={formatNaira(result.baseCostKobo)} />
        <Line label="Markup" value={`${input.markupPercent}%`} />
        <PriceLines name="Recommended" line={recommended} />
      </Section>

      <Section title="Discount">
        {discount.type === "none" || !discounted ? (
          <Note text="No discount" />
        ) : (
          <>
            <Line
              label="Discount"
              value={
                discount.type === "percent"
                  ? `${discount.percent}% off`
                  : `${formatNaira(discount.amountKobo)} off`
              }
            />
            <PriceLines name="Discount" line={discounted} />
            {discounted.belowBreakEven && (
              <Text accessibilityRole="alert" style={styles.warning}>
                {`Below break-even: you lose ${formatNaira(discounted.lossPerItemKobo)} per item`}
              </Text>
            )}
          </>
        )}
      </Section>

      <Section title="Delivery and customer total">
        {input.deliveryFeeKobo === null ? (
          <Note text="No delivery" />
        ) : (
          <Line
            label="Delivery fee"
            value={formatNaira(input.deliveryFeeKobo)}
          />
        )}
        <Line
          label="Recommended customer total"
          value={formatNaira(recommended.customerTotalKobo)}
        />
        {discounted && (
          <Line
            label="Discounted customer total"
            value={formatNaira(discounted.customerTotalKobo)}
          />
        )}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
  },
  title: { color: colors.text, fontSize: 16, fontWeight: "700" },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  label: { flexShrink: 1, color: colors.muted, fontSize: 16 },
  value: { color: colors.text, fontSize: 16 },
  note: { color: colors.muted, fontSize: 16 },
  warning: { color: colors.danger, fontSize: 16, fontWeight: "700" },
});
