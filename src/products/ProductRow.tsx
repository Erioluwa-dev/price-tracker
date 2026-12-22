import { PressableFeedback } from "heroui-native/pressable-feedback";
import { Typography } from "heroui-native/text";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { formatNaira } from "../money";
import { calculatePrice } from "../pricing";
import type { Product } from "../storage/types";
import { easing } from "../ui/theme";
import { formatDate } from "./formatDate";

const LIGHT_MS = 900;

// Under reduced motion, withTiming jumps to the end, so there is no light.
function SavedLight({ onDone }: { onDone: () => void }) {
  const opacity = useSharedValue(1);
  const fading = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    opacity.set(
      withTiming(0, { duration: LIGHT_MS, easing: Easing.bezier(...easing) }),
    );
    const done = setTimeout(onDone, LIGHT_MS);
    return () => clearTimeout(done);
  }, [opacity, onDone]);

  return (
    <Animated.View
      testID="saved-light"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, fading]}
    >
      <View className="flex-1 rounded-2xl bg-surface" />
    </Animated.View>
  );
}

export function ProductRow({
  product,
  onPress,
  lit,
  onLit,
}: {
  product: Product;
  onPress: () => void;
  /** Just saved: the row starts lit and fades. */
  lit: boolean;
  onLit: () => void;
}) {
  const { recommended, discounted } = calculatePrice(product.input);
  const selling = `Selling price ${formatNaira(recommended.priceKobo)}`;
  const discount = discounted
    ? `Discount price ${formatNaira(discounted.priceKobo)}`
    : null;
  const date = formatDate(product.updatedAt);
  const label = [product.name, selling, discount, `Updated ${date}`]
    .filter((part) => part !== null)
    .map((part, index) =>
      index === 0 ? part : part.charAt(0).toLowerCase() + part.slice(1),
    )
    .join(", ");

  return (
    <PressableFeedback
      accessibilityRole="button"
      accessibilityLabel={label}
      animation={{ scale: { value: 0.98 } }}
      onPress={onPress}
      className="min-h-11 flex-row items-center gap-4 rounded-2xl px-3 py-[15px]"
    >
      {lit ? <SavedLight onDone={onLit} /> : null}
      <View className="min-w-0 flex-1 gap-1">
        <Typography className="text-[17px] font-medium text-foreground">
          {product.name}
        </Typography>
        <Typography className="text-[15px] text-muted">{date}</Typography>
      </View>
      <View className="items-end gap-1">
        <Typography
          className="text-[19px] font-semibold tracking-tight text-foreground"
          style={styles.figures}
        >
          {formatNaira((discounted ?? recommended).priceKobo)}
        </Typography>
        {discounted ? (
          <Typography
            className="text-[15px] text-muted line-through"
            style={styles.figures}
          >
            {formatNaira(recommended.priceKobo)}
          </Typography>
        ) : null}
      </View>
    </PressableFeedback>
  );
}

const styles = StyleSheet.create({
  figures: { fontVariant: ["tabular-nums"] },
});
