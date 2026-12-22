import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { spacing, useTheme } from "./theme";

const FADE_HEIGHT = 40;
const ACTION_HEIGHT = 56;

/** How far scrolling content must be padded to clear the bar. */
export function useBottomBarSpace(): number {
  const { bottom } = useSafeAreaInsets();
  return FADE_HEIGHT + ACTION_HEIGHT + bottom + spacing.md;
}

/**
 * Actions floating over the foot of a screen, fading the content behind them.
 * Its parent must fill the screen. It rides above the keyboard.
 */
export function BottomBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      pointerEvents="box-none"
      style={styles.dock}
    >
      <LinearGradient
        colors={[theme.backgroundClear, theme.background, theme.background]}
        locations={[0, 0.45, 1]}
        pointerEvents="box-none"
        style={[styles.fade, { paddingBottom: bottom + spacing.md }]}
      >
        <View pointerEvents="box-none" className="flex-row gap-2.5">
          {children}
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 0, right: 0, bottom: 0 },
  fade: { paddingTop: FADE_HEIGHT, paddingHorizontal: 20 },
});
