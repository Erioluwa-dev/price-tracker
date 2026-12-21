import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../ui/theme";

/** A centred notice with an optional action, for empty and failed screens. */
export function Message({
  text,
  children,
}: {
  text: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  text: { color: colors.text, fontSize: 16, textAlign: "center" },
});
