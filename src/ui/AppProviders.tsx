import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { HeroUINativeProvider } from "heroui-native/provider";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

// The app shows no toasts, and their layer breaks under Jest's fake timers.
const config = { devInfo: { stylingPrinciples: false }, toast: "disabled" as const };

/** What HeroUI and the sheets need around them, in the app and in tests. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <HeroUINativeProvider config={config}>
        <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
