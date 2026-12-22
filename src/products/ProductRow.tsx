import { Pressable, StyleSheet, Text } from "react-native";

import { formatNaira } from "../money";
import { calculatePrice } from "../pricing";
import type { Product } from "../storage/types";
import { colors, minTouchTarget, spacing } from "../ui/theme";
import { formatDate } from "./formatDate";

export function ProductRow({
  product,
  onPress,
}: {
  product: Product;
  onPress: () => void;
}) {
  const { recommended, discounted } = calculatePrice(product.input);
  const selling = `Selling price ${formatNaira(recommended.priceKobo)}`;
  const discount = discounted
    ? `Discount price ${formatNaira(discounted.priceKobo)}`
    : null;
  const updated = `Updated ${formatDate(product.updatedAt)}`;
  const label = [product.name, selling, discount, updated]
    .filter((part) => part !== null)
    .map((part, index) =>
      index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1),
    )
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.price}>{selling}</Text>
      {discount && <Text style={styles.price}>{discount}</Text>}
      <Text style={styles.updated}>{updated}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchTarget,
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
  },
  name: { color: colors.text, fontSize: 18, fontWeight: "600" },
  price: { color: colors.text, fontSize: 16 },
  updated: { color: colors.muted },
});
