import { useFocusEffect, useNavigation, useRouter } from "expo-router";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { ChevronLeft, Trash2 } from "lucide-react-native";
import { useCallback, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatNaira } from "../money";
import { calculatePrice } from "../pricing";
import { ShareSheet } from "../share/ShareSheet";
import { toShareCardProps } from "../share/toShareCardProps";
import { useProductRepository } from "../storage/RepositoryProvider";
import type { Product } from "../storage/types";
import { BottomBar, useBottomBarSpace } from "../ui/BottomBar";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";
import { Message } from "../ui/Message";
import { PriceTabs } from "../ui/PriceTabs";
import { RollingAmount } from "../ui/RollingAmount";
import { useTheme } from "../ui/theme";
import { Breakdown } from "./Breakdown";
import { DeleteSheet } from "./DeleteSheet";
import { formatDate } from "./formatDate";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "missing" }
  | { status: "ready"; product: Product };

export function ProductDetail({ id }: { id: string }) {
  const repository = useProductRepository();
  const router = useRouter();
  const navigation = useNavigation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottomSpace = useBottomBarSpace();
  // An object so that Retry can ask for the same product again.
  const [request, setRequest] = useState({ id });
  const [state, setState] = useState<State>({ status: "loading" });
  const [price, setPrice] = useState<"discount" | "full">("discount");
  const [panel, setPanel] = useState<"share" | "delete" | null>(null);
  // A ref too, because a second tap can land before the disabled state renders.
  const deletingNow = useRef(false);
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
      <View className="flex-1 items-center justify-center bg-background">
        <View accessible accessibilityLabel="Loading">
          <Spinner color={theme.primary} />
        </View>
      </View>
    );
  }

  if (state.status === "error") {
    return (
      <View className="flex-1 bg-background">
        <Message title="Could not load this product">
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
      <View className="flex-1 bg-background">
        <Message title="Product not found">
          <Button label="Back to products" onPress={backToList} />
        </Message>
      </View>
    );
  }

  const { product } = state;
  const { discount } = product.input;
  const { recommended, discounted } = calculatePrice(product.input);
  const shown = price === "discount" && discounted ? discounted : recommended;
  const loses = shown.profitKobo < 0;

  const remove = async () => {
    if (deletingNow.current) return;
    deletingNow.current = true;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await repository.delete(product.id);
      setPanel(null);
      // The seller may have left while the delete ran.
      if (navigation.isFocused()) backToList();
    } catch (error) {
      console.warn("Could not delete the product", error);
      setDeleteFailed(true);
      deletingNow.current = false;
      setDeleting(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View
        className="flex-row items-center justify-between px-4"
        style={{ paddingTop: insets.top + 8 }}
      >
        <IconButton
          icon={ChevronLeft}
          label="Back"
          // A product opened by link has nothing to go back to.
          onPress={() => (router.canGoBack() ? router.back() : backToList())}
        />
        <View className="flex-row gap-2">
          <Button
            label="Edit"
            variant="secondary"
            className="h-11 bg-surface px-5"
            disabled={deleting}
            onPress={() =>
              router.push({
                pathname: "/calculator",
                params: { id: product.id },
              })
            }
          />
          <IconButton
            icon={Trash2}
            label="Delete"
            disabled={deleting}
            onPress={() => {
              setDeleteFailed(false);
              setPanel("delete");
            }}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingTop: 26,
          paddingHorizontal: 24,
          paddingBottom: bottomSpace,
        }}
      >
        <Typography
          accessibilityRole="header"
          className="text-xl font-medium text-muted"
        >
          {product.name}
        </Typography>
        <View className="pt-2.5">
          <RollingAmount kobo={shown.priceKobo} size={66} />
        </View>
        <Typography
          accessibilityRole={loses ? "alert" : "text"}
          className={`pt-2 text-lg font-medium ${loses ? "text-danger" : "text-profit"}`}
        >
          {loses
            ? `You lose ${formatNaira(-shown.profitKobo)} on each one`
            : `You make ${formatNaira(shown.profitKobo)} on each one`}
        </Typography>
        {discounted && discount.type !== "none" && (
          <View className="pt-[26px]">
            <PriceTabs
              label="Which price"
              options={[
                {
                  value: "discount",
                  text:
                    discount.type === "percent"
                      ? `${discount.percent}% off`
                      : `${formatNaira(discount.amountKobo)} off`,
                },
                { value: "full", text: "Full price" },
              ]}
              selected={price}
              onSelect={setPrice}
            />
          </View>
        )}
        <Typography
          accessibilityRole="header"
          className="pt-[34px] pb-1.5 text-xl font-semibold text-foreground"
        >
          How it adds up
        </Typography>
        <Breakdown input={product.input} price={price} />
        <Typography className="pt-[22px] text-[15px] font-normal text-muted">
          {`Updated ${formatDate(product.updatedAt)}`}
        </Typography>
      </ScrollView>

      <BottomBar>
        <Button
          label="Share price"
          className="flex-1"
          onPress={() => setPanel("share")}
        />
      </BottomBar>

      <ShareSheet
        {...toShareCardProps(product)}
        visible={panel === "share"}
        onClose={() => setPanel(null)}
      />
      <DeleteSheet
        name={product.name}
        visible={panel === "delete"}
        busy={deleting}
        failure={
          deleteFailed ? "Could not delete this product. Try again." : null
        }
        onClose={() => setPanel(null)}
        onConfirm={() => void remove()}
      />
    </View>
  );
}
