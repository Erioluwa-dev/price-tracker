import { useNavigation, useRouter } from "expo-router";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { X } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { PriceInput } from "../pricing";
import { DeleteSheet } from "../products/DeleteSheet";
import { useProductRepository } from "../storage/RepositoryProvider";
import { ProductNotFoundError, type Product } from "../storage/types";
import { Button } from "../ui/Button";
import { haptics } from "../ui/haptics";
import { IconButton } from "../ui/IconButton";
import { Message } from "../ui/Message";
import { useTheme } from "../ui/theme";
import { CalculatorForm } from "./CalculatorForm";
import { emptyDraft, inputToDraft } from "./draft";

/** How long the tick on Save shows before the screen leaves. */
const SAVED_PAUSE_MS = 550;

/** A new product without an id, otherwise the saved product with that id. */
export function CalculatorScreen({ id }: { id?: string }) {
  return id === undefined ? <Editor /> : <SavedProduct id={id} />;
}

// A product opened by link has nothing to go back to.
function useClose() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.dismissTo("/"));
}

/** The header for the states that have no form, as native headers are hidden. */
function Frame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const close = useClose();

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-center justify-between px-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <IconButton icon={X} label="Close" onPress={close} />
        <Typography
          accessibilityRole="header"
          className="text-[17px] font-semibold text-foreground"
        >
          Edit product
        </Typography>
        {/* As wide as the button, so the title sits in the middle. */}
        <View className="w-11" />
      </View>
      {children}
    </View>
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
  const theme = useTheme();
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
        <Frame>
          <View className="flex-1 items-center justify-center">
            <View accessible accessibilityLabel="Loading">
              <Spinner color={theme.primary} />
            </View>
          </View>
        </Frame>
      );
    case "error":
      return (
        <Frame>
          <Message title="Could not load this product">
            <Button
              label="Retry"
              onPress={() => {
                setState({ status: "loading" });
                setRequest({ id });
              }}
            />
          </Message>
        </Frame>
      );
    case "missing":
      return (
        <Frame>
          <Message title="Product not found">
            <Button
              label="Back to products"
              onPress={() => router.dismissTo("/")}
            />
          </Message>
        </Frame>
      );
    case "ready":
      return <Editor key={state.product.id} product={state.product} />;
  }
}

type SaveFailure = "save" | "gone";

const SAVE_FAILURE_TEXT: Record<SaveFailure, string> = {
  save: "Could not save this product. Try again.",
  gone: "This product has been deleted, so your changes cannot be saved.",
};

function Editor({ product }: { product?: Product }) {
  const repository = useProductRepository();
  const router = useRouter();
  const navigation = useNavigation();
  const reducedMotion = useReducedMotion();
  const close = useClose();
  // A ref, because a second tap can arrive before the buttons re-render.
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  // Leaves once the tick has been seen. Unmounting first cancels it.
  useEffect(() => {
    if (savedId === null) return;
    const timer = setTimeout(
      () => {
        // The seller may have left while the write ran.
        if (!navigation.isFocused()) return;
        router.dismissTo({ pathname: "/", params: { saved: savedId } });
      },
      reducedMotion ? 0 : SAVED_PAUSE_MS,
    );
    return () => clearTimeout(timer);
  }, [savedId, reducedMotion, navigation, router]);

  // Stays busy after success, since the screen is on its way out.
  const save = async (name: string, input: PriceInput) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const saved = product
        ? await repository.update(product.id, name, input)
        : await repository.create(name, input);
      haptics.success();
      setSavedId(saved.id);
    } catch (error) {
      console.warn("Could not save the product", error);
      setFailure(error instanceof ProductNotFoundError ? "gone" : "save");
      busyRef.current = false;
      setBusy(false);
    }
  };

  const remove = async (productId: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await repository.delete(productId);
      setConfirming(false);
      // The seller may have left while the delete ran.
      if (navigation.isFocused()) router.dismissTo("/");
    } catch (error) {
      console.warn("Could not delete the product", error);
      setDeleteFailed(true);
      setDeleting(false);
      busyRef.current = false;
      setBusy(false);
    }
  };

  const gone = failure === "gone";

  return (
    <>
      <CalculatorForm
        initialDraft={
          product ? inputToDraft(product.name, product.input) : emptyDraft()
        }
        title={product ? "Edit product" : "New product"}
        saveLabel={product ? "Save changes" : "Save product"}
        // A deleted product has no screen to go back to.
        onClose={gone ? () => router.dismissTo("/") : close}
        onSubmit={(name, input) => void save(name, input)}
        busy={busy}
        done={savedId !== null}
        notice={failure === null ? null : SAVE_FAILURE_TEXT[failure]}
        onDelete={
          product && !gone
            ? () => {
                if (busyRef.current) return;
                setDeleteFailed(false);
                setConfirming(true);
              }
            : undefined
        }
      />
      {product ? (
        <DeleteSheet
          name={product.name}
          visible={confirming}
          busy={deleting}
          failure={
            deleteFailed ? "Could not delete this product. Try again." : null
          }
          onClose={() => setConfirming(false)}
          onConfirm={() => void remove(product.id)}
        />
      ) : null}
    </>
  );
}
