import { Delete } from "lucide-react-native";
import { Text, View } from "react-native";
import SimpleKeypad from "react-native-simple-keypad";

import { haptics } from "./haptics";
import { fonts, useTheme } from "./theme";

type Props = {
  leftKey: "000" | ".";
  onKey: (key: string) => void;
  onDelete: () => void;
};

export function Keypad({ leftKey, onKey, onDelete }: Props) {
  const theme = useTheme();
  const textStyle = { color: theme.text, fontFamily: fonts.medium, fontSize: 25 };

  function press(key: string | number) {
    haptics.tap();
    if (key === "delete") onDelete();
    else onKey(String(key));
  }

  return (
    <View>
      <SimpleKeypad
        onKeyPress={press}
        // The library draws its spare bottom-left key only for "biometric auth".
        onBioAuthPress={() => press(leftKey)}
        bioMetricAuthIcon={
          <Text accessibilityLabel={leftKey === "." ? "Decimal point" : leftKey} style={textStyle}>
            {leftKey}
          </Text>
        }
        // Its keys take no accessibility props, so the icon names the delete key.
        backspaceIcon={
          <View accessibilityLabel="Delete digit">
            <Delete color={theme.text} size={26} strokeWidth={1.8} />
          </View>
        }
        textStyle={textStyle}
        rowStyle={{ minHeight: 56, paddingHorizontal: 0, gap: 2, marginBottom: 2 }}
        buttonStyle={{ height: 56, borderRadius: 18 }}
        animated
        animationProps={{
          activeColor: theme.surfaceStrong,
          activeTextScale: 1,
          pressInDuration: 0,
          pressOutDuration: 350,
        }}
      />
    </View>
  );
}
