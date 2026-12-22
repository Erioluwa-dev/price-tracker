import { Stack, useLocalSearchParams } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import type { ReactElement } from "react";
import { Text } from "react-native";

import ProductsScreen from "../../app/index";
import ProductDetailScreen from "../../app/product/[id]";
import { RepositoryProvider } from "../storage/RepositoryProvider";
import type { ProductRepository } from "../storage/types";
import { AppProviders } from "../ui/AppProviders";

// Shows what the calculator was sent, for tests about the screens around it.
// Tests that use the calculator pass the real screen.
function CalculatorStub() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <Text>{`Calculator stub ${id ?? "new"}`}</Text>;
}

export function renderApp(
  repository: ProductRepository,
  initialUrl = "/",
  calculator: () => ReactElement = CalculatorStub,
) {
  return renderRouter(
    {
      _layout: () => (
        <AppProviders>
          <RepositoryProvider repository={repository}>
            <Stack screenOptions={{ headerShown: false }} />
          </RepositoryProvider>
        </AppProviders>
      ),
      index: ProductsScreen,
      calculator,
      "product/[id]": ProductDetailScreen,
    },
    { initialUrl },
  );
}
