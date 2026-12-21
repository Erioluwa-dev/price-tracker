import { StyleSheet, View } from "react-native";

import { spacing } from "../ui/theme";
import type { DraftLine, LineErrors } from "./draft";
import { Button, Field } from "./fields";

interface LineListProps {
  /** Names the list in accessibility labels, e.g. "Logistics line". */
  itemName: string;
  amountCaption: string;
  lines: DraftLine[];
  errors: LineErrors;
  onChange: (lines: DraftLine[]) => void;
}

export function LineList({ itemName, amountCaption, lines, errors, onChange }: LineListProps) {
  const update = (id: string, changes: Partial<DraftLine>) =>
    onChange(lines.map((line) => (line.id === id ? { ...line, ...changes } : line)));

  return lines.map((line, index) => {
    const name = `${itemName} ${index + 1}`;
    return (
      <View key={line.id} style={styles.line}>
        <View style={styles.name}>
          <Field
            label={`${name} name`}
            caption="Name"
            value={line.label}
            error={errors[line.id]?.label}
            onChangeText={(label) => update(line.id, { label })}
          />
        </View>
        <View style={styles.amount}>
          <Field
            label={`${name} amount`}
            caption={amountCaption}
            value={line.amount}
            error={errors[line.id]?.amount}
            keyboardType="decimal-pad"
            placeholder="0"
            onChangeText={(amount) => update(line.id, { amount })}
          />
        </View>
        <View style={styles.remove}>
          <Button
            text="✕"
            label={`Remove ${name.toLowerCase()}`}
            onPress={() => onChange(lines.filter((other) => other.id !== line.id))}
          />
        </View>
      </View>
    );
  });
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  name: { flex: 3 },
  amount: { flex: 2 },
  // Lines up with the inputs, below their captions.
  remove: { paddingTop: spacing.lg },
});
