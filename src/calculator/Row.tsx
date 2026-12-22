import { PressableFeedback } from "heroui-native/pressable-feedback";
import { Typography } from "heroui-native/text";
import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useTheme } from "../ui/theme";

export function Card({ children }: { children: ReactNode }) {
  return <View className="rounded-3xl bg-surface px-[18px] py-1">{children}</View>;
}

export function ErrorText({ message }: { message?: string }) {
  return message ? (
    <Typography accessibilityRole="alert" className="pb-2 text-[14px] font-normal text-danger">
      {message}
    </Typography>
  ) : null;
}

interface RowProps {
  label: string;
  /** Muted words after the label, such as "÷ 10". */
  detail?: string;
  value: string;
  error?: string;
  onPress: () => void;
  chevron?: boolean;
}

/** A named amount that opens its panel. */
export function Row({ label, detail, value, error, onPress, chevron = true }: RowProps) {
  const theme = useTheme();
  return (
    <View>
      <PressableFeedback
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityHint={error}
        className="min-h-[54px] flex-row items-center gap-2"
        onPress={onPress}
      >
        <Typography className="shrink grow text-[17px] font-normal text-foreground">
          {label}
          {detail ? (
            <Typography className="text-[17px] font-normal text-muted">{` ${detail}`}</Typography>
          ) : null}
        </Typography>
        <Typography
          numberOfLines={1}
          className={`text-[17px] font-semibold ${error ? "text-danger" : "text-foreground"}`}
          style={styles.figures}
        >
          {value}
        </Typography>
        {chevron ? <ChevronRight size={18} color={theme.faint} /> : null}
      </PressableFeedback>
      <ErrorText message={error} />
    </View>
  );
}

const styles = StyleSheet.create({ figures: { fontVariant: ["tabular-nums"] } });
