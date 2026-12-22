import { Button } from "heroui-native/button";
import type { LucideIcon } from "lucide-react-native";

import { haptics } from "./haptics";
import { useTheme } from "./theme";

interface IconButtonProps {
  icon: LucideIcon;
  /** The button's only name for screen readers. */
  label: string;
  onPress: () => void;
  size?: 44 | 56;
  variant?: "surface" | "primary" | "plain";
  disabled?: boolean;
  className?: string;
}

const looks = {
  surface: { variant: "secondary", root: "bg-surface", ink: "text" },
  primary: { variant: "primary", root: "", ink: "onPrimary" },
  plain: { variant: "ghost", root: "", ink: "text" },
} as const;

export function IconButton({
  icon: Icon,
  label,
  onPress,
  size = 44,
  variant = "surface",
  disabled = false,
  className = "",
}: IconButtonProps) {
  const theme = useTheme();
  const look = looks[variant];

  return (
    <Button
      isIconOnly
      variant={look.variant}
      feedbackVariant="scale"
      animation={{ scale: { value: 0.94 } }}
      className={`rounded-full ${size === 56 ? "h-14 w-14" : "h-11 w-11"} ${look.root} ${className}`}
      isDisabled={disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Icon size={size === 56 ? 24 : 22} strokeWidth={2} color={theme[look.ink]} />
    </Button>
  );
}
