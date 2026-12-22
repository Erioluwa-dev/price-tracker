import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { Button } from "../ui/Button";
import { Keypad } from "../ui/Keypad";
import { PriceTabs } from "../ui/PriceTabs";
import { Sheet } from "../ui/Sheet";
import { fonts, spacing, useTheme } from "../ui/theme";
import { deleteKey, pressKey, typedText, type AmountKind } from "./amountText";

type Unit = "percent" | "fixed";

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** The field's name for screen readers. */
  inputLabel: string;
  kind: AmountKind;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  hint?: string;
  units?: { label: string; selected: Unit; onSelect: (unit: Unit) => void };
  clearTop?: number;
};

const unitOptions = [
  { value: "percent", text: "%" },
  { value: "fixed", text: "₦" },
] as const;

export function AmountSheet({
  visible,
  onClose,
  title,
  inputLabel,
  kind,
  value,
  onChange,
  error,
  hint,
  units,
  clearTop,
}: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  // Long figures shrink rather than scroll out of sight.
  const size = Math.min(54, Math.floor((width - 64) / (0.62 * (value.length + 1))));
  const figure = {
    color: value ? theme.text : theme.faint,
    fontFamily: fonts.semibold,
    fontSize: size,
    letterSpacing: size * -0.045,
    fontVariant: ["tabular-nums" as const],
  };

  return (
    <Sheet visible={visible} onClose={onClose} clearTop={clearTop}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {title}
        </Text>
        {units ? (
          <PriceTabs
            compact
            label={units.label}
            options={unitOptions}
            selected={units.selected}
            onSelect={units.onSelect}
          />
        ) : null}
      </View>

      <View style={styles.amount}>
        {kind === "naira" ? <Text style={figure}>₦</Text> : null}
        <View style={styles.field}>
          {/* A text input does not size itself to its text everywhere; this does it for it. */}
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            numberOfLines={1}
            style={[figure, styles.sizer]}
          >
            {value || "0"}
          </Text>
          <BottomSheetTextInput
            accessibilityLabel={inputLabel}
            accessibilityHint={error}
            // The keypad below is the keyboard; paste and hardware keys still reach the field.
            showSoftInputOnFocus={false}
            autoFocus
            autoCorrect={false}
            value={value}
            onChangeText={(text) => onChange(typedText(value, text, kind))}
            placeholder="0"
            placeholderTextColor={theme.faint}
            selectionColor={theme.gold}
            cursorColor={theme.gold}
            style={[figure, styles.input]}
          />
        </View>
        {kind === "percent" ? <Text style={figure}>%</Text> : null}
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={[styles.message, { color: theme.danger }]}>
          {error}
        </Text>
      ) : null}
      {hint ? <Text style={[styles.message, { color: theme.muted }]}>{hint}</Text> : null}

      <Keypad
        leftKey={kind === "percent" ? "." : "000"}
        onKey={(key) => onChange(pressKey(value, key, kind))}
        onDelete={() => onChange(deleteKey(value, kind))}
      />
      <Button label="Done" onPress={onClose} className="mt-2.5" />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    minHeight: 40,
    paddingHorizontal: 6,
  },
  title: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 18 },
  amount: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: spacing.md,
    paddingBottom: 14,
  },
  // The extra points leave room for the caret.
  field: { flexShrink: 1, minHeight: 56, justifyContent: "center", paddingRight: 6 },
  sizer: { opacity: 0 },
  input: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    padding: 0,
    includeFontPadding: false,
  },
  message: {
    fontFamily: fonts.regular,
    fontSize: 15,
    textAlign: "center",
    paddingHorizontal: 6,
    paddingBottom: spacing.sm,
  },
});
