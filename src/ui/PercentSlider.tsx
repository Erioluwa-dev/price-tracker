import { Slider } from "heroui-native/slider";
import { View, type AccessibilityActionEvent } from "react-native";

import { haptics } from "./haptics";
import { useTheme } from "./theme";

const knob = 28;

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  mark?: number;
  valueText: string;
};

export function PercentSlider({ label, value, min, max, step, onChange, mark, valueText }: Props) {
  const theme = useTheme();
  const showMark = mark !== undefined && mark >= min && mark <= max;

  function change(next: number | number[]) {
    const first = Array.isArray(next) ? next[0] : next;
    const clamped = Math.min(max, Math.max(min, first));
    if (clamped === value) return;
    haptics.select();
    onChange(clamped);
  }

  function act({ nativeEvent }: AccessibilityActionEvent) {
    if (nativeEvent.actionName === "increment") change(value + step);
    if (nativeEvent.actionName === "decrement") change(value - step);
  }

  return (
    <Slider value={value} onChange={change} minValue={min} maxValue={max} step={step}>
      <Slider.Track
        className="bg-transparent"
        style={{ height: 34 }}
        background={
          <View
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 15,
              height: 4,
              borderRadius: 2,
              backgroundColor: theme.track,
            }}
          />
        }
      >
        <Slider.Fill style={{ top: 15, bottom: 15, backgroundColor: theme.gold }} />
        {showMark ? (
          // Inset by half a knob, so the tick sits where the knob's centre would.
          <View
            pointerEvents="none"
            style={{ position: "absolute", left: knob / 2 - 1, right: knob / 2 + 1, top: 10 }}
          >
            <View
              testID="break-even-mark"
              style={{
                start: `${((mark - min) / (max - min)) * 100}%`,
                width: 2,
                height: 14,
                borderRadius: 1,
                backgroundColor: theme.danger,
              }}
            />
          </View>
        ) : null}
        <Slider.Thumb
          className="p-0"
          style={{ width: knob, height: knob, backgroundColor: "transparent" }}
          classNames={{ thumbKnob: "bg-white" }}
          styles={{ thumbKnob: { borderRadius: knob / 2 } }}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: Math.round(value), text: valueText }}
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={act}
        />
      </Slider.Track>
    </Slider>
  );
}
