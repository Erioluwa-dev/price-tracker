import type { ComponentRef, Ref } from "react";
import { StyleSheet, Text, View } from "react-native";

import { formatNaira } from "../money";
import { colors, spacing } from "../ui/theme";
import type { ShareCardProps } from "./toShareCardProps";

// Grouped so a screen reader says the name and the value together.
function Price({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: "pay" | "struck";
}) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          emphasis === "pay" && styles.pay,
          emphasis === "struck" && styles.struck,
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/** What the customer sees; the view behind `ref` is what gets captured. */
export function ShareCard({
  ref,
  name,
  sellingPriceKobo,
  discountPriceKobo,
  deliveryFeeKobo,
}: ShareCardProps & { ref?: Ref<ComponentRef<typeof View>> }) {
  return (
    // Android drops layout-only views, which leaves nothing to capture.
    <View ref={ref} testID="share-card" collapsable={false} style={styles.card}>
      <Text accessibilityRole="header" style={styles.name}>
        {name}
      </Text>
      {discountPriceKobo === null ? (
        <Price
          label="Price"
          value={formatNaira(sellingPriceKobo)}
          emphasis="pay"
        />
      ) : (
        <>
          <Price
            label="Usual price"
            value={formatNaira(sellingPriceKobo)}
            emphasis="struck"
          />
          <Price
            label="Discount price"
            value={formatNaira(discountPriceKobo)}
            emphasis="pay"
          />
        </>
      )}
      {deliveryFeeKobo !== null && (
        <Price label="Delivery" value={formatNaira(deliveryFeeKobo)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Opaque and square, so the PNG has no see-through corners in a dark chat.
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
  },
  name: { color: colors.text, fontSize: 22, fontWeight: "700" },
  label: { color: colors.muted, fontSize: 16 },
  value: { color: colors.text, fontSize: 18 },
  pay: { color: colors.primary, fontSize: 32, fontWeight: "700" },
  struck: { color: colors.muted, textDecorationLine: "line-through" },
});
