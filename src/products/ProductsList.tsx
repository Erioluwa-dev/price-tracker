import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import { useProductRepository } from "../storage/RepositoryProvider";
import type { Product } from "../storage/types";
import { colors, minTouchTarget, spacing } from "../ui/theme";
import { Button } from "./Button";
import { Message } from "./Message";
import { ProductRow } from "./ProductRow";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; products: Product[]; query: string };

export function ProductsList() {
  const repository = useProductRepository();
  const router = useRouter();
  // An object so that Retry can ask for the same query again.
  const [request, setRequest] = useState({ query: "" });
  const [state, setState] = useState<State>({ status: "loading" });

  // Runs on focus and on each new request. The cleanup marks the previous run
  // stale, so a slow older search cannot overwrite a newer one.
  useFocusEffect(
    useCallback(() => {
      let current = true;
      const { query } = request;
      repository.search(query).then(
        (products) => {
          if (current) setState({ status: "ready", products, query });
        },
        (error: unknown) => {
          console.warn("Could not load products", error);
          if (current) setState({ status: "error" });
        },
      );
      return () => {
        current = false;
      };
    }, [repository, request]),
  );

  const addProduct = () => router.push("/calculator");

  if (state.status === "loading") {
    return (
      <View style={styles.screen}>
        <ActivityIndicator
          accessible
          accessibilityLabel="Loading"
          color={colors.primary}
        />
      </View>
    );
  }

  if (state.status === "error") {
    return (
      <View style={styles.screen}>
        <Message text="Could not load your products">
          <Button
            label="Retry"
            onPress={() => {
              setState({ status: "loading" });
              setRequest(({ query }) => ({ query }));
            }}
          />
        </Message>
      </View>
    );
  }

  // Judged by the query that produced the results, not by what is typed now.
  const searched = state.query.trim();
  if (state.products.length === 0 && searched === "") {
    return (
      <View style={styles.screen}>
        <Message text="No saved products yet">
          <Button label="Price your first product" onPress={addProduct} />
        </Message>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <TextInput
          accessibilityLabel="Search products by name"
          placeholder="Search by name"
          placeholderTextColor={colors.muted}
          value={request.query}
          onChangeText={(query) => setRequest({ query })}
          autoCorrect={false}
          style={styles.search}
        />
        <Button label="Add product" onPress={addProduct} />
      </View>
      <FlatList
        data={state.products}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Message text={`No matches for “${searched}”`} />}
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            onPress={() =>
              router.push({
                pathname: "/product/[id]",
                params: { id: item.id },
              })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { gap: spacing.sm, padding: spacing.md },
  search: {
    minHeight: minTouchTarget,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
  list: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
});
