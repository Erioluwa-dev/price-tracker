import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { HeroUINativeProvider } from "heroui-native/provider";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const config = { devInfo: { stylingPrinciples: false } };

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
