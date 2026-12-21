import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { colors, minTouchTarget, spacing } from "../ui/theme";

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

type FieldProps = TextInputProps & {
  label: string;
  /** Visible caption when it should differ from the accessibility label. */
  caption?: string;
  error?: string;
  hint?: string;
};

export function Field({ label, caption = label, error, hint, style, ...input }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{caption}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...input}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: readonly { value: T; text: string }[];
  selected: T;
  onSelect: (value: T) => void;
}

export function Choice<T extends string>({ label, options, selected, onSelect }: ChoiceProps<T>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {options.map((option) => {
          const checked = option.value === selected;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option.text}`}
              accessibilityState={{ checked }}
              onPress={() => onSelect(option.value)}
              style={[styles.button, styles.option, checked ? styles.buttonFilled : null]}
            >
              <Text style={checked ? styles.filledText : styles.buttonText}>{option.text}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

interface ButtonProps {
  text: string;
  label?: string;
  filled?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function Button({
  text,
  label = text,
  filled = false,
  disabled = false,
  onPress,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        filled ? styles.buttonFilled : null,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={filled ? styles.filledText : styles.buttonText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: spacing.sm,
    padding: spacing.md,
    gap: spacing.md,
  },
  groupTitle: { color: colors.text, fontSize: 18, fontWeight: "700" },
  field: { gap: spacing.xs },
  label: { color: colors.muted, fontSize: 14 },
  input: {
    minHeight: minTouchTarget,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.sm,
    color: colors.text,
    backgroundColor: colors.surface,
    fontSize: 16,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 14 },
  hint: { color: colors.muted, fontSize: 14 },
  row: { flexDirection: "row", gap: spacing.sm },
  button: {
    minHeight: minTouchTarget,
    minWidth: minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: spacing.sm,
  },
  option: { flex: 1 },
  disabled: { opacity: 0.5 },
  buttonFilled: { backgroundColor: colors.primary },
  buttonText: { color: colors.primary, fontSize: 16 },
  filledText: { color: colors.onPrimary, fontSize: 16, fontWeight: "700" },
});
