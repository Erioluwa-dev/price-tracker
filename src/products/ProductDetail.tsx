import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ShareSection } from "../share/ShareSection";
import { toShareCardProps } from "../share/toShareCardProps";
import { useProductRepository } from "../storage/RepositoryProvider";
import type { Product } from "../storage/types";
import { colors, spacing } from "../ui/theme";
import { Breakdown } from "./Breakdown";
import { Button } from "./Button";
import { formatDate } from "./formatDate";
import { Message } from "./Message";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ready"; product: Product };

export function ProductDetail({ id }: { id: string }) {
  const repository = useProductRepository();
  const router = useRouter();
  // An object so that Retry can ask for the same product again.
  const [request, setRequest] = useState({ id });
  const [state, setState] = useState<State>({ status: "loading" });
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      repository.get(request.id).then(
        (product) => {
          if (!current) return;
          setState(
            product ? { status: "ready", product } : { status: "missing" },
          );
        },
        (error: unknown) => {
          console.warn("Could not load the product", error);
          if (current) setState({ status: "error" });
        },
      );
      return () => {
        current = false;
      };
    }, [repository, request]),
  );

  const backToList = () => router.dismissTo("/");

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
        <Message text="Could not load this product">
          <Button
            label="Retry"
            onPress={() => {
              setState({ status: "loading" });
              setRequest({ id });
            }}
          />
        </Message>
      </View>
    );
  }

  if (state.status === "missing") {
    return (
      <View style={styles.screen}>
        <Message text="Product not found">
          <Button label="Back to products" onPress={backToList} />
        </Message>
      </View>
    );
  }

  const { product } = state;

  const remove = async () => {
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await repository.delete(product.id);
      backToList();
    } catch (error) {
      console.warn("Could not delete the product", error);
      setDeleteFailed(true);
      setDeleting(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      "Delete product?",
      `“${product.name}” will be removed from this phone. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => void remove() },
      ],
    );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.updated}>
        {`Updated ${formatDate(product.updatedAt)}`}
      </Text>
      {/* The card's heading is also this screen's: the name appears once. */}
      <ShareSection {...toShareCardProps(product)} />
      <Breakdown input={product.input} />
      {deleteFailed && (
        <Text accessibilityRole="alert" style={styles.failure}>
          Could not delete this product. Try again.
        </Text>
      )}
      <Button
        label="Edit"
        disabled={deleting}
        onPress={() =>
          router.push({
            pathname: "/calculator",
            params: { id: product.id },
          })
        }
      />
      <Button
        label="Delete"
        variant="danger"
        disabled={deleting}
        onPress={confirmDelete}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.lg * 2,
  },
  updated: { color: colors.muted },
  failure: { color: colors.danger, fontSize: 16 },
});
