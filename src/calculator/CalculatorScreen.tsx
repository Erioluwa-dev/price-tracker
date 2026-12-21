import { Stack, useRouter } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { PriceInput } from "../pricing";
import { Button } from "../products/Button";
import { Message } from "../products/Message";
import { useProductRepository } from "../storage/RepositoryProvider";
import { ProductNotFoundError, type Product } from "../storage/types";
import { colors, spacing } from "../ui/theme";
import { CalculatorForm } from "./CalculatorForm";
import { emptyDraft, inputToDraft } from "./draft";

/** A new product without an id, otherwise the saved product with that id. */
export function CalculatorScreen({ id }: { id?: string }) {
  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={styles.screen}>
      {id === undefined ? (
        <Editor />
      ) : (
        <>
          <Stack.Screen options={{ title: "Edit product" }} />
          <SavedProduct id={id} />
        </>
      )}
    </SafeAreaView>
  );
}

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ready"; product: Product };

// Loads once, not on each focus: the form holds what the seller has typed.
function SavedProduct({ id }: { id: string }) {
  const repository = useProductRepository();
  const router = useRouter();
  // An object so that Retry can ask for the same product again.
  const [request, setRequest] = useState({ id });
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let current = true;
    repository.get(request.id).then(
      (product) => {
        if (!current) return;
        setState(product ? { status: "ready", product } : { status: "missing" });
      },
      (error: unknown) => {
        console.warn("Could not load the product", error);
        if (current) setState({ status: "error" });
      },
    );
    return () => {
      current = false;
    };
  }, [repository, request]);

  switch (state.status) {
    case "loading":
      return (
        <ActivityIndicator
          accessible
          accessibilityLabel="Loading"
          color={colors.primary}
          style={styles.loading}
        />
      );
    case "error":
      return (
        <Message text="Could not load this product">
          <Button
            label="Retry"
            onPress={() => {
              setState({ status: "loading" });
              setRequest({ id });
            }}
          />
        </Message>
      );
    case "missing":
      return (
        <Message text="Product not found">
          <Button label="Back to products" onPress={() => router.dismissTo("/")} />
        </Message>
      );
    case "ready":
      return <Editor key={state.product.id} product={state.product} />;
  }
}

type Failure = "save" | "gone" | "delete";

const FAILURE_TEXT: Record<Failure, string> = {
  save: "Could not save this product. Try again.",
  gone: "This product has been deleted, so your changes cannot be saved.",
  delete: "Could not delete this product. Try again.",
};

function Editor({ product }: { product?: Product }) {
  const repository = useProductRepository();
  const router = useRouter();
  const headerHeight = useHeaderHeight();
  // A ref, because a second tap can arrive before the buttons re-render.
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);

  // Stays busy after success, since the screen is on its way out.
  const write = async (action: () => Promise<unknown>, failed: "save" | "delete") => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailure(null);
    try {
      await action();
      router.dismissTo("/");
    } catch (error) {
      console.warn(`Could not ${failed} the product`, error);
      setFailure(error instanceof ProductNotFoundError ? "gone" : failed);
      busyRef.current = false;
      setBusy(false);
    }
  };

  const save = (name: string, input: PriceInput) =>
    void write(
      () =>
        product
          ? repository.update(product.id, name, input)
          : repository.create(name, input),
      "save",
    );

  const confirmDelete = ({ id, name }: Product) =>
    Alert.alert(
      "Delete product?",
      `“${name}” will be removed from this phone. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => void write(() => repository.delete(id), "delete"),
        },
      ],
    );

  let footer: ReactNode = null;
  if (failure || product) {
    footer = (
      <>
        {failure ? (
          <Text accessibilityRole="alert" style={styles.failure}>
            {FAILURE_TEXT[failure]}
          </Text>
        ) : null}
        {failure === "gone" ? (
          <Button label="Back to products" onPress={() => router.dismissTo("/")} />
        ) : null}
        {product && failure !== "gone" ? (
          <Button
            label="Delete"
            variant="danger"
            disabled={busy}
            onPress={() => confirmDelete(product)}
          />
        ) : null}
      </>
    );
  }

  return (
    <CalculatorForm
      initialDraft={product ? inputToDraft(product.name, product.input) : emptyDraft()}
      onSubmit={save}
      submitDisabled={busy}
      footer={footer}
      keyboardVerticalOffset={headerHeight}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  loading: { marginTop: spacing.lg },
  failure: { color: colors.danger, fontSize: 16 },
});
