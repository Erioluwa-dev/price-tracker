import "../global.css";

import {
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
  useFonts,
} from "@expo-google-fonts/inter-tight";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { Appearance } from "react-native";
import { Uniwind } from "uniwind";

import { RepositoryProvider } from "../src/storage/RepositoryProvider";
import { AppProviders } from "../src/ui/AppProviders";
import { useTheme } from "../src/ui/theme";

// Uniwind reads "no preference" as light, the app as dark.
const scheme = Appearance.getColorScheme();
if (scheme !== "light" && scheme !== "dark") Uniwind.setTheme("dark");

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.warn("Could not hold the splash screen", error);
});

export default function RootLayout() {
  const theme = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    InterTight_400Regular,
    InterTight_500Medium,
    InterTight_600SemiBold,
  });
  // A font that fails to load costs the typeface, not the app.
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (fontError) console.warn("Could not load Inter Tight", fontError);
  }, [fontError]);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch((error: unknown) => {
      console.warn("Could not hide the splash screen", error);
    });
  }, [ready]);

  useEffect(() => {
    // Shows behind screens while they move.
    SystemUI.setBackgroundColorAsync(theme.background).catch(
      (error: unknown) => {
        console.warn("Could not colour the window", error);
      },
    );
  }, [theme.background]);

  if (!ready) return null;

  return (
    <AppProviders>
      <RepositoryProvider>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="calculator"
            options={{ presentation: "fullScreenModal", gestureEnabled: false }}
          />
          <Stack.Screen name="product/[id]" />
        </Stack>
      </RepositoryProvider>
    </AppProviders>
  );
}
