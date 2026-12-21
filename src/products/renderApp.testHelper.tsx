import { Stack, useLocalSearchParams } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { Text } from "react-native";

import ProductsScreen from "../../app/index";
import { RepositoryProvider } from "../storage/RepositoryProvider";
import type { ProductRepository } from "../storage/types";

// The calculator belongs to another card, so a stub shows what it was sent.
function CalculatorStub() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <Text>{`Calculator stub ${id ?? "new"}`}</Text>;
}

function ProductStub() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Text>{`Product stub ${id}`}</Text>;
}

export function renderApp(repository: ProductRepository, initialUrl = "/") {
  return renderRouter(
    {
      _layout: () => (
        <RepositoryProvider repository={repository}>
          <Stack />
        </RepositoryProvider>
      ),
      index: ProductsScreen,
      calculator: CalculatorStub,
      "product/[id]": ProductStub,
    },
    { initialUrl },
  );
}
