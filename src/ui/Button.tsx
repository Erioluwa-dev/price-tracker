import { Button as HeroButton } from "heroui-native/button";
import { Check } from "lucide-react-native";
import { StyleSheet } from "react-native";

import { haptics } from "./haptics";
import { useTheme } from "./theme";

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `secondary` is the quiet grey, `plainDanger` red words with no fill. */
  variant?: "primary" | "secondary" | "danger" | "plainDanger";
  disabled?: boolean;
  /** The write landed: a tick replaces the label and further presses do nothing. */
  done?: boolean;
  /** Layout only (margins, flex); colours and size belong to the variant. */
  className?: string;
}

const looks = {
  primary: { variant: "primary", root: "", label: "" },
  secondary: { variant: "secondary", root: "", label: "text-foreground" },
  danger: {
    variant: "danger",
    root: "bg-danger-fill",
    label: "text-on-danger-fill",
  },
  plainDanger: { variant: "ghost", root: "", label: "text-danger" },
} as const;

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  done = false,
  className = "",
}: ButtonProps) {
  const theme = useTheme();
  const look = looks[variant];
  const press = () => {
    haptics.tap();
    onPress();
  };

  return (
    <HeroButton
      variant={look.variant}
      feedbackVariant="scale"
      animation={{ scale: { value: 0.965 } }}
      className={`h-14 rounded-full px-6 ${look.root} ${className}`}
      isDisabled={disabled || done}
      // The disabled fade would dim the tick.
      style={done ? styles.done : undefined}
      onPress={press}
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || done }}
    >
      {done ? (
        <Check size={26} strokeWidth={2.4} color={theme.onPrimary} />
      ) : (
        <HeroButton.Label
          className={`text-[17px] font-semibold ${look.label}`}
        >
          {label}
        </HeroButton.Label>
      )}
    </HeroButton>
  );
}

const styles = StyleSheet.create({ done: { opacity: 1 } });
