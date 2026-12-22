import type { ComponentRef, Ref } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { formatNaira } from "../money";
import { fonts, spacing } from "../ui/theme";
import type { ShareCardProps } from "./toShareCardProps";

// Not theme colours: the logo is drawn for black, and the customer gets the
// same image whichever theme the seller's phone is in.
const ink = {
  background: "#000000",
  text: "#FFFFFF",
  muted: "#B4B4B0",
  line: "#2A2A2A",
};

/** What the customer sees; the view behind `ref` is what gets captured. */
export function ShareCard({
  ref,
  name,
  sellingPriceKobo,
  discountPriceKobo,
  deliveryFeeKobo,
}: ShareCardProps & { ref?: Ref<ComponentRef<typeof View>> }) {
  const paid = discountPriceKobo ?? sellingPriceKobo;
  const usual = formatNaira(sellingPriceKobo);
  return (
    // Android drops layout-only views, which leaves nothing to capture.
    <View ref={ref} testID="share-card" collapsable={false} style={styles.card}>
      <Image
        source={require("../../assets/images/logo-on-black.png")}
        accessibilityLabel="Folabbs Timepieces, Time in Style"
        accessible
        // Android fades images in, which a quick capture would catch halfway.
        fadeDuration={0}
        style={styles.logo}
      />
      <Text accessibilityRole="header" style={styles.name}>
        {name}
      </Text>
      {/* Plain text, not a rolling number: a capture must not catch it mid-roll. */}
      <View
        accessible
        accessibilityLabel={`${discountPriceKobo === null ? "Price" : "Discount price"}: ${formatNaira(paid)}`}
      >
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.pay}>
          {formatNaira(paid)}
        </Text>
      </View>
      {discountPriceKobo !== null && (
        <View accessible accessibilityLabel={`Usual price: ${usual}`}>
          <Text style={styles.usual}>
            Usual price <Text style={styles.struck}>{usual}</Text>
          </Text>
        </View>
      )}
      {deliveryFeeKobo !== null && (
        <View
          accessible
          accessibilityLabel={`Delivery: ${formatNaira(deliveryFeeKobo)}`}
          style={styles.delivery}
        >
          <Text style={styles.deliveryLabel}>Delivery</Text>
          <Text style={styles.deliveryFee}>
            {formatNaira(deliveryFeeKobo)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Opaque and square, so the PNG has no see-through corners in a dark chat.
  card: {
    backgroundColor: ink.background,
    paddingTop: 34,
    paddingHorizontal: 28,
    paddingBottom: 26,
  },
  logo: { alignSelf: "center", width: 172, height: 128 },
  name: {
    paddingTop: 38,
    color: ink.muted,
    fontFamily: fonts.regular,
    fontSize: 18,
  },
  pay: {
    paddingTop: spacing.xs,
    color: ink.text,
    fontFamily: fonts.semibold,
    fontSize: 56,
    letterSpacing: -2.5,
  },
  usual: {
    paddingTop: 6,
    color: ink.muted,
    fontFamily: fonts.regular,
    fontSize: 17,
  },
  struck: { textDecorationLine: "line-through" },
  delivery: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: 26,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: ink.line,
  },
  deliveryLabel: {
    color: ink.muted,
    fontFamily: fonts.regular,
    fontSize: 17,
  },
  deliveryFee: {
    color: ink.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
});
