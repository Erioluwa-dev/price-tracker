import { useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";

import { calculatePrice, type PriceInput } from "../pricing";
import { colors, spacing } from "../ui/theme";
import type { FieldKey } from "../validation";
import { draftToInput, type CalculatorDraft, type DraftLine } from "./draft";
import { Button, Choice, Field, Group } from "./fields";
import { LineList } from "./LineList";
import { ResultsPanel } from "./ResultsPanel";

const LOGISTICS_SUGGESTIONS = ["Loading/offloading", "Storage", "Customs/clearing"];

type TextKey = {
  [K in keyof CalculatorDraft]: CalculatorDraft[K] extends string ? K : never;
}[keyof CalculatorDraft];

interface CalculatorFormProps {
  initialDraft: CalculatorDraft;
  /** The Save button is shown only when this is given. */
  onSubmit?: (name: string, input: PriceInput) => void;
  submitDisabled?: boolean;
  /** Shown under the Save button, inside the scrolling form. */
  footer?: ReactNode;
  /** Height of whatever sits above the form, so the keyboard offset is right. */
  keyboardVerticalOffset?: number;
}

export function CalculatorForm({
  initialDraft,
  onSubmit,
  submitDisabled,
  footer,
  keyboardVerticalOffset,
}: CalculatorFormProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const addedLines = useRef(0);

  const { input, name, errors, lineErrors, hints } = draftToInput(draft);
  const canSubmit = input !== null && !errors.name;

  const change = (changes: Partial<CalculatorDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const touch = (field: FieldKey) => setTouched((current) => ({ ...current, [field]: true }));

  const bind = (field: FieldKey, key: TextKey) => ({
    value: draft[key],
    // A blank field stays quiet until the seller has been to it.
    error: submitted || touched[field] || draft[key].trim() !== "" ? errors[field] : undefined,
    onChangeText: (text: string) => {
      touch(field);
      change({ [key]: text });
    },
    onBlur: () => touch(field),
  });

  const addLine = (list: "logistics" | "otherCosts", label: string) => {
    addedLines.current += 1;
    const line: DraftLine = { id: `new-${addedLines.current}`, label, amount: "" };
    setDraft((current) => ({ ...current, [list]: [...current[list], line] }));
  };

  const submit = () => {
    setSubmitted(true);
    if (input && canSubmit) onSubmit?.(name, input);
  };

  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}
      style={styles.screen}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        <Group title="Costs">
          <Field label="Product name" {...bind("name", "name")} />
          <Field
            label="Cost price per item (₦)"
            keyboardType="decimal-pad"
            {...bind("costPrice", "costPrice")}
          />
          <Text style={styles.subheading}>Other costs per item</Text>
          <LineList
            itemName="Other cost line"
            amountCaption="Per item (₦)"
            lines={draft.otherCosts}
            errors={lineErrors.otherCosts}
            onChange={(otherCosts) => change({ otherCosts })}
          />
          <Button text="Add cost line" onPress={() => addLine("otherCosts", "")} />
          <Choice
            label="Caution type"
            options={[
              { value: "percent", text: "%" },
              { value: "fixed", text: "₦" },
            ]}
            selected={draft.cautionType}
            onSelect={(cautionType) => change({ cautionType })}
          />
          {draft.cautionType === "percent" ? (
            <Field
              label="Caution (%)"
              keyboardType="decimal-pad"
              {...bind("caution", "cautionPercent")}
            />
          ) : (
            <Field
              label="Caution (₦)"
              keyboardType="decimal-pad"
              {...bind("caution", "cautionFixed")}
            />
          )}
        </Group>

        <Group title="Logistics">
          <LineList
            itemName="Logistics line"
            amountCaption="Batch total (₦)"
            lines={draft.logistics}
            errors={lineErrors.logistics}
            onChange={(logistics) => change({ logistics })}
          />
          <View style={styles.suggestions}>
            {LOGISTICS_SUGGESTIONS.map((suggestion) => (
              <Button
                key={suggestion}
                text={`+ ${suggestion}`}
                label={`Add ${suggestion}`}
                onPress={() => addLine("logistics", suggestion)}
              />
            ))}
            <Button
              text="+ Custom"
              label="Add custom logistics line"
              onPress={() => addLine("logistics", "")}
            />
          </View>
          <Field
            label="Items in batch"
            keyboardType="number-pad"
            {...bind("batchQuantity", "batchQuantity")}
          />
        </Group>

        <Group title="Pricing">
          <Field
            label="Markup (%)"
            keyboardType="decimal-pad"
            hint={hints.markup}
            {...bind("markup", "markupPercent")}
          />
          <Choice
            label="Discount type"
            options={[
              { value: "none", text: "None" },
              { value: "percent", text: "%" },
              { value: "fixed", text: "₦" },
            ]}
            selected={draft.discountType}
            onSelect={(discountType) => change({ discountType })}
          />
          {draft.discountType === "percent" ? (
            <Field
              label="Discount (%)"
              keyboardType="decimal-pad"
              {...bind("discount", "discountPercent")}
            />
          ) : null}
          {draft.discountType === "fixed" ? (
            <Field
              label="Discount (₦)"
              keyboardType="decimal-pad"
              {...bind("discount", "discountFixed")}
            />
          ) : null}
        </Group>

        <Group title="Delivery">
          <Choice
            label="Delivery"
            options={[
              { value: "off", text: "Off" },
              { value: "on", text: "On" },
            ]}
            selected={draft.deliveryEnabled ? "on" : "off"}
            onSelect={(value) => change({ deliveryEnabled: value === "on" })}
          />
          {draft.deliveryEnabled ? (
            <Field
              label="Delivery fee (₦)"
              keyboardType="decimal-pad"
              {...bind("deliveryFee", "deliveryFee")}
            />
          ) : null}
        </Group>

        {onSubmit ? (
          <>
            {submitted && !canSubmit ? (
              <Text accessibilityRole="alert" style={styles.error}>
                Fix the fields marked above to save.
              </Text>
            ) : null}
            <Button
              text="Save"
              label="Save product"
              filled
              disabled={submitDisabled}
              onPress={submit}
            />
          </>
        ) : null}
        {footer}
      </ScrollView>
      <ResultsPanel result={input ? calculatePrice(input) : null} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  subheading: { color: colors.text, fontSize: 16, fontWeight: "600" },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  error: { color: colors.danger, fontSize: 14 },
});
