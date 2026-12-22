import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import { SearchField } from "heroui-native/search-field";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { Plus } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  useColorScheme,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProductRepository } from "../storage/RepositoryProvider";
import type { Product } from "../storage/types";
import { BottomBar, useBottomBarSpace } from "../ui/BottomBar";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Message } from "../ui/Message";
import { useTheme } from "../ui/theme";
import { ProductRow } from "./ProductRow";

const marks = {
  light: require("../../assets/images/mark-light.png"),
  dark: require("../../assets/images/mark-dark.png"),
};

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; products: Product[]; query: string };

export function ProductsList() {
  const repository = useProductRepository();
  const router = useRouter();
  const navigation =
    useNavigation<{ setParams: (params: { saved: undefined }) => void }>();
  const theme = useTheme();
  const scheme = useColorScheme() === "light" ? "light" : "dark";
  const { top } = useSafeAreaInsets();
  const barSpace = useBottomBarSpace();
  const list = useRef<FlatList<Product>>(null);
  // An object so that Retry can ask for the same query again.
  const [request, setRequest] = useState({ query: "" });
  const [state, setState] = useState<State>({ status: "loading" });

  const { saved } = useLocalSearchParams<{ saved?: string }>();
  const [seenSaved, setSeenSaved] = useState<string>();
  const [litId, setLitId] = useState<string>();
  if (saved !== seenSaved) {
    setSeenSaved(saved);
    if (saved !== undefined) {
      setLitId(saved);
      // A search left in the field could hide the product just saved.
      setRequest({ query: "" });
    }
  }

  // The param is used up here, so returning to the screen does not relight.
  useEffect(() => {
    if (saved === undefined) return;
    list.current?.scrollToOffset({ offset: 0, animated: false });
    // Not router.setParams, which refuses on a launch straight into this URL.
    navigation.setParams({ saved: undefined });
  }, [saved, navigation]);

  const clearLit = useCallback(() => setLitId(undefined), []);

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

  // Judged by the query that produced the results, not by what is typed now.
  const searched = state.status === "ready" ? state.query.trim() : "";
  const empty =
    state.status === "ready" && state.products.length === 0 && searched === "";

  const content = () => {
    if (state.status === "loading") {
      return (
        <View
          accessible
          accessibilityLabel="Loading"
          className="flex-1 items-center justify-center"
        >
          <Spinner color={theme.primary} />
        </View>
      );
    }

    if (state.status === "error") {
      return (
        <Message
          title="Could not load your products"
          text="Something went wrong reading this phone’s storage."
        >
          <Button
            label="Try again"
            onPress={() => {
              setState({ status: "loading" });
              setRequest(({ query }) => ({ query }));
            }}
          />
        </Message>
      );
    }

    if (empty) {
      return (
        <Message
          title="Price your first product"
          text="Enter what it cost you and see what to charge."
        >
          <Button label="Add product" onPress={addProduct} />
        </Message>
      );
    }

    return (
      <FlatList
        ref={list}
        data={state.products}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.list, { paddingBottom: barSpace }]}
        ListEmptyComponent={
          <Message
            title={`Nothing called “${searched}”`}
            text="Check the spelling, or add it as a new product."
          >
            <Button label="Add product" onPress={addProduct} />
          </Message>
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            lit={item.id === litId}
            onLit={clearLit}
            onPress={() =>
              router.push({
                pathname: "/product/[id]",
                params: { id: item.id },
              })
            }
          />
        )}
      />
    );
  };

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-end justify-between px-6 pb-[18px]"
        style={{ paddingTop: top + 14 }}
      >
        <Typography
          accessibilityRole="header"
          className="text-4xl font-semibold tracking-tighter text-foreground"
        >
          Products
        </Typography>
        <Image
          accessible
          accessibilityRole="image"
          accessibilityLabel="Folabbs Timepieces"
          source={marks[scheme]}
          resizeMode="contain"
          style={styles.mark}
        />
      </View>
      {content()}
      {state.status === "ready" && !empty ? (
        <BottomBar>
          <SearchField
            className="flex-1"
            value={request.query}
            onChange={(query) => setRequest({ query })}
          >
            <SearchField.Group>
              <SearchField.SearchIcon className="start-5" />
              <SearchField.Input
                accessibilityLabel="Search products by name"
                placeholder="Search"
                autoCorrect={false}
                className="h-14 rounded-full border-0 bg-surface ps-[52px] pe-[52px] text-[17px] font-normal text-foreground"
              />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <IconButton
            icon={Plus}
            label="Add product"
            size={56}
            variant="primary"
            onPress={addProduct}
          />
        </BottomBar>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 12 },
  mark: { width: 36, height: 40 },
});
