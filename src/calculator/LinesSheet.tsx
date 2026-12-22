import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { Button as HeroButton } from "heroui-native/button";
import { Minus, Plus, X } from "lucide-react-native";
import { useState } from "react";
import { Keyboard, StyleSheet, Text, View } from "react-native";

import { formatNaira, parseNaira } from "../money";
import type { Kobo } from "../pricing";
import { Button } from "../ui/Button";
import { haptics } from "../ui/haptics";
import { IconButton } from "../ui/IconButton";
import { Sheet } from "../ui/Sheet";
import { fonts, spacing, useTheme } from "../ui/theme";
import { AmountSheet } from "./AmountSheet";
import type { DraftLine, LineErrors } from "./draft";

type Props = {
  visible: boolean;
  onClose: () => void;
  list: "logistics" | "otherCosts";
  lines: DraftLine[];
  errors: LineErrors;
  onChange: (lines: DraftLine[]) => void;
  /** An empty label is a line the seller names. */
  onAdd: (label: string) => void;
  batch?: { value: string; error?: string; onChange: (text: string) => void };
  eachKobo: Kobo | null;
  clearTop?: number;
};

const lists = {
  logistics: {
    title: "Logistics",
    note: "Total for the batch",
    totalCaption: "Batch total",
    totalLabel: "Logistics total",
    line: "Logistics line",
    add: "Add custom logistics line",
    suggestions: ["Loading/offloading", "Storage", "Customs/clearing"],
  },
  otherCosts: {
    title: "Other costs",
    note: "For each item",
    totalCaption: "Total per item",
    totalLabel: "Other costs total",
    line: "Other cost line",
    add: "Add cost line",
    suggestions: ["Gift box", "Packaging"],
  },
};

/** An amount as the pill shows it; text that is not an amount is shown as typed. */
function shownAmount(amount: string): string {
  if (amount.trim() === "") return "₦0";
  const kobo = parseNaira(amount);
  return kobo === null ? amount : formatNaira(kobo);
}

export function LinesSheet({
  visible,
  onClose,
  list,
  lines,
  errors,
  onChange,
  onAdd,
  batch,
  eachKobo,
  clearTop,
}: Props) {
  const theme = useTheme();
  const copy = lists[list];
  // `open` is apart from the target so the panel keeps its content while it slides away.
  const [amount, setAmount] = useState<{ target: string | "batch"; open: boolean }>({
    target: "batch",
    open: false,
  });
  if (!visible && amount.open) setAmount({ ...amount, open: false });

  const update = (id: string, changes: Partial<DraftLine>) =>
    onChange(lines.map((line) => (line.id === id ? { ...line, ...changes } : line)));

  const type = (target: string) => {
    haptics.tap();
    Keyboard.dismiss();
    setAmount({ target, open: true });
  };
  const closeAmount = () => setAmount((current) => ({ ...current, open: false }));

  const total = lines.reduce((sum, line) => sum + (parseNaira(line.amount) ?? 0), 0);
  const unused = copy.suggestions.filter(
    (suggestion) => !lines.some((line) => line.label.trim() === suggestion),
  );
  const items = Math.floor(Number(batch?.value)) || 0;
  const step = (by: number) => batch?.onChange(String(Math.max(1, items + by)));

  const editedIndex = lines.findIndex((line) => line.id === amount.target);
  const edited = lines[editedIndex];
  const countOpen = amount.target === "batch";

  const chip = (text: string, label: string, value: string) => (
    <HeroButton
      key={label}
      variant="outline"
      feedbackVariant="scale"
      className="h-11 rounded-full px-4 border-line-strong"
      accessibilityLabel={label}
      onPress={() => {
        haptics.tap();
        onAdd(value);
      }}
    >
      <HeroButton.Label className="text-[15px] font-medium text-foreground">
        {text}
      </HeroButton.Label>
    </HeroButton>
  );

  const errorText = (message: string | undefined) =>
    message ? (
      <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
        {message}
      </Text>
    ) : null;

  return (
    <>
      <Sheet
        visible={visible}
        onClose={onClose}
        title={copy.title}
        note={copy.note}
        clearTop={clearTop}
      >
        {lines.map((line, index) => {
          const name = `${copy.line} ${index + 1}`;
          const error = errors[line.id];
          return (
            <View key={line.id}>
              <View style={styles.row}>
                <BottomSheetTextInput
                  accessibilityLabel={`${name} name`}
                  accessibilityHint={error?.label}
                  placeholder="Name this cost"
                  placeholderTextColor={theme.muted}
                  selectionColor={theme.gold}
                  cursorColor={theme.gold}
                  returnKeyType="done"
                  value={line.label}
                  onChangeText={(label) => update(line.id, { label })}
                  style={[styles.name, { color: theme.text }]}
                />
                <HeroButton
                  variant="secondary"
                  feedbackVariant="scale"
                  className="h-11 rounded-full px-3.5 bg-surface-strong"
                  accessibilityLabel={`${name} amount: ${shownAmount(line.amount)}`}
                  onPress={() => type(line.id)}
                >
                  <HeroButton.Label
                    numberOfLines={1}
                    className={`text-[17px] font-semibold ${error?.amount ? "text-danger" : "text-foreground"}`}
                  >
                    {shownAmount(line.amount)}
                  </HeroButton.Label>
                </HeroButton>
                <IconButton
                  icon={X}
                  variant="plain"
                  label={`Remove ${name.toLowerCase()}`}
                  onPress={() => onChange(lines.filter((other) => other.id !== line.id))}
                />
              </View>
              {errorText(error?.label)}
              {errorText(error?.amount)}
            </View>
          );
        })}

        <View style={styles.chips}>
          {unused.map((suggestion) => chip(`+ ${suggestion}`, `Add ${suggestion}`, suggestion))}
          {chip("+ Other", copy.add, "")}
        </View>

        <View
          accessible
          accessibilityLabel={`${copy.totalLabel}: ${formatNaira(total)}`}
          style={styles.total}
        >
          <Text style={[styles.totalText, { color: theme.muted }]}>{copy.totalCaption}</Text>
          <Text style={[styles.totalText, { color: theme.muted }]}>{formatNaira(total)}</Text>
        </View>

        {batch ? (
          <View style={[styles.batch, { borderTopColor: theme.lineStrong }]}>
            <View style={styles.row}>
              <Text style={[styles.batchCaption, { color: theme.text }]}>Items in this batch</Text>
              <IconButton
                icon={Minus}
                label="Fewer items in batch"
                disabled={items === 1}
                onPress={() => step(-1)}
              />
              <HeroButton
                variant="ghost"
                className="h-11 min-w-13 px-1"
                accessibilityLabel={`Items in batch: ${batch.value || "none"}`}
                onPress={() => type("batch")}
              >
                <HeroButton.Label className="text-[19px] font-semibold text-foreground">
                  {batch.value || "0"}
                </HeroButton.Label>
              </HeroButton>
              <IconButton icon={Plus} label="More items in batch" onPress={() => step(1)} />
            </View>
            {errorText(batch.error)}
          </View>
        ) : null}

        <Button
          label={eachKobo === null ? "Done" : `Done, ${formatNaira(eachKobo)} each`}
          onPress={onClose}
          className="mt-4"
        />
      </Sheet>

      {/* Beside the panel, not in it: it stacks on top and closes back to this one. */}
      <AmountSheet
        visible={visible && amount.open && (countOpen ? batch !== undefined : edited !== undefined)}
        onClose={closeAmount}
        title={countOpen ? "Items in this batch" : edited?.label.trim() || "Amount"}
        inputLabel={countOpen ? "Items in batch" : `${copy.line} ${editedIndex + 1} amount`}
        kind={countOpen ? "count" : "naira"}
        value={(countOpen ? batch?.value : edited?.amount) ?? ""}
        onChange={(text) => {
          if (countOpen) batch?.onChange(text);
          else if (edited) update(edited.id, { amount: text });
        }}
        error={countOpen ? batch?.error : errors[amount.target]?.amount}
        clearTop={clearTop}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs, minHeight: 56, paddingLeft: 6 },
  name: { flex: 1, minWidth: 0, height: 48, padding: 0, fontFamily: fonts.regular, fontSize: 17 },
  error: { fontFamily: fonts.regular, fontSize: 14, paddingHorizontal: 6, paddingBottom: spacing.xs },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    paddingTop: 10,
    paddingHorizontal: 6,
  },
  total: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    paddingTop: 12,
  },
  totalText: { fontFamily: fonts.regular, fontSize: 15, fontVariant: ["tabular-nums"] },
  batch: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14, paddingTop: 10 },
  batchCaption: { flex: 1, fontFamily: fonts.regular, fontSize: 17 },
});
