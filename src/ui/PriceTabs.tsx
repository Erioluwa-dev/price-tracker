import { Tabs } from "heroui-native/tabs";
import { Easing } from "react-native-reanimated";

import { haptics } from "./haptics";
import { easing, fonts, useTheme } from "./theme";

const slide = {
  type: "timing" as const,
  config: { duration: 420, easing: Easing.bezier(...easing) },
};
const indicatorAnimation = { translateX: slide, width: slide };

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; text: string }[];
  selected: T;
  onSelect: (value: T) => void;
  compact?: boolean;
};

export function PriceTabs<T extends string>({
  label,
  options,
  selected,
  onSelect,
  compact = false,
}: Props<T>) {
  const theme = useTheme();
  const radius = compact ? 18 : 20;

  function select(next: string) {
    const option = options.find(({ value }) => value === next);
    if (!option || option.value === selected) return;
    haptics.select();
    onSelect(option.value);
  }

  return (
    <Tabs value={selected} onValueChange={select}>
      <Tabs.List
        accessibilityLabel={label}
        background={null}
        className={compact ? "self-start gap-0" : "self-stretch gap-0"}
        style={{
          backgroundColor: compact ? theme.surfaceStrong : theme.surface,
          padding: compact ? 3 : 4,
          borderRadius: radius + 4,
        }}
      >
        <Tabs.Indicator
          animation={indicatorAnimation}
          style={{ backgroundColor: theme.selected, borderRadius: radius }}
        />
        {options.map(({ value, text }) => (
          <Tabs.Trigger
            key={value}
            value={value}
            accessibilityLabel={`${label}: ${text}`}
            className={compact ? "w-12 h-9 px-0" : "flex-1 h-10"}
            // The segments are drawn shorter than a 44pt target.
            hitSlop={{ top: 4, bottom: 4 }}
          >
            <Tabs.Label
              style={{
                color: value === selected ? theme.onSelected : theme.muted,
                fontFamily: fonts.semibold,
                fontSize: compact ? 16 : 15,
              }}
            >
              {text}
            </Tabs.Label>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs>
  );
}
