import { ScrollView, StyleSheet, Text, View } from "react-native";

import { formatNaira } from "../money";
import type { PriceLine, PriceResult } from "../pricing";
import { colors, spacing } from "../ui/theme";

const formatMargin = (margin: number): string => `${(margin * 100).toFixed(1)}%`;

const ROWS: readonly { title: string; format: (line: PriceLine) => string }[] = [
  { title: "Price", format: (line) => formatNaira(line.priceKobo) },
  { title: "Profit", format: (line) => formatNaira(line.profitKobo) },
  { title: "Margin", format: (line) => formatMargin(line.margin) },
  { title: "Customer total", format: (line) => formatNaira(line.customerTotalKobo) },
];

function Summary({ title, value }: { title: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${title}: ${value}`} style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function ResultsPanel({ result }: { result: PriceResult | null }) {
  if (!result) {
    return (
      <View style={styles.panel}>
        <Text style={[styles.title, styles.content]}>
          Prices appear once the inputs are complete and valid.
        </Text>
      </View>
    );
  }

  const { recommended, discounted } = result;
  return (
    <View style={styles.panel}>
      <ScrollView contentContainerStyle={styles.content}>
        {discounted?.belowBreakEven ? (
          <Text accessibilityRole="alert" style={styles.warning}>
            Below break-even: you lose {formatNaira(discounted.lossPerItemKobo)} per item at the
            discount price.
          </Text>
        ) : null}
        <Summary title="Base cost" value={formatNaira(result.baseCostKobo)} />
        <Summary title="Logistics total" value={formatNaira(result.logisticsTotalKobo)} />
        <Summary title="Logistics per item" value={formatNaira(result.logisticsPerItemKobo)} />
        <View style={styles.row}>
          <Text style={styles.title} />
          <Text style={styles.heading}>Recommended</Text>
          {discounted ? <Text style={styles.heading}>Discount</Text> : null}
        </View>
        {ROWS.map(({ title, format }) => (
          <View
            key={title}
            accessible
            accessibilityLabel={
              `${title}: recommended ${format(recommended)}` +
              (discounted ? `, discount ${format(discounted)}` : "")
            }
            style={styles.row}
          >
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.value}>{format(recommended)}</Text>
            {discounted ? <Text style={styles.value}>{format(discounted)}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Capped so the form keeps room to scroll, even with the keyboard open.
  panel: {
    maxHeight: "45%",
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  content: { padding: spacing.md, gap: spacing.xs },
  row: { flexDirection: "row", gap: spacing.sm },
  title: { flex: 1, color: colors.muted, fontSize: 14 },
  heading: { flex: 1, color: colors.muted, fontSize: 12, textAlign: "right" },
  value: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "600", textAlign: "right" },
  warning: { color: colors.danger, fontSize: 14, fontWeight: "700" },
});
