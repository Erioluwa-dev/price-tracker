import { NumberFlow } from "number-flow-react-native";
import { View, useWindowDimensions } from "react-native";
import { Easing, useReducedMotion } from "react-native-reanimated";

import { formatNaira } from "../money";
import type { Kobo } from "../pricing/types";
import { easing, fonts, spacing, useTheme } from "./theme";

const transformTiming = { duration: 400, easing: Easing.bezierFn(...easing) };
const spinTiming = { duration: 620, easing: Easing.bezierFn(0.22, 1, 0.36, 1) };
const opacityTiming = { duration: 300, easing: Easing.ease };

// Glyph widths in em, to fit a long amount: NumberFlow cannot shrink to fit.
const symbolEm = 0.66;
const digitEm = 0.605;
const separatorEm = 0.27;

function widthInEm(label: string): number {
  return [...label].reduce((total, char) => {
    if (char === "," || char === ".") return total + separatorEm;
    return total + (char >= "0" && char <= "9" ? digitEm : symbolEm);
  }, 0);
}

type Props = {
  kobo: Kobo;
  size: number;
  tone?: "text" | "muted" | "faint" | "profit" | "danger";
};

export function RollingAmount({ kobo, size, tone = "text" }: Props) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const label = formatNaira(kobo);
  const abs = Math.abs(Math.round(kobo));
  const decimals = abs % 100 === 0 ? 0 : 2;

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <NumberFlow
          value={abs / 100}
          prefix={kobo < 0 ? "-₦" : "₦"}
          locales="en-US"
          format={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
          style={{
            color: theme[tone],
            fontFamily: fonts.semibold,
            fontSize: Math.min(size, Math.floor((width - 2 * spacing.lg) / widthInEm(label))),
            fontVariant: ["tabular-nums"],
          }}
          animated={!reducedMotion}
          transformTiming={transformTiming}
          spinTiming={spinTiming}
          opacityTiming={opacityTiming}
        />
      </View>
    </View>
  );
}
