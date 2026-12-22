import { Input } from "heroui-native/input";
import { Typography } from "heroui-native/text";
import { X } from "lucide-react-native";
import { useRef, useState } from "react";
import { Keyboard, ScrollView, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatNaira } from "../money";
import { calculatePrice, type PriceInput } from "../pricing";
import { Breakdown } from "../products/Breakdown";
import { BottomBar, useBottomBarSpace } from "../ui/BottomBar";
import { Button } from "../ui/Button";
import { haptics } from "../ui/haptics";
import { IconButton } from "../ui/IconButton";
import { PriceTabs } from "../ui/PriceTabs";
import { Sheet } from "../ui/Sheet";
import { useTheme } from "../ui/theme";
import type { FieldKey } from "../validation";
import { AmountSheet } from "./AmountSheet";
import { breakEvenPercent } from "./breakEven";
import { costRows, discountAsPercent, undiscountedInput } from "./costRows";
import { CostsCard, type CostTarget } from "./CostsCard";
import { DeliveryCard } from "./DeliveryCard";
import { draftToInput, type CalculatorDraft, type DraftLine, type LineErrors } from "./draft";
import { LinesSheet } from "./LinesSheet";
import { PriceHero } from "./PriceHero";
import { PricingCard } from "./PricingCard";
import { ErrorText } from "./Row";

export interface CalculatorFormProps {
  initialDraft: CalculatorDraft;
  title: string;
  onClose: () => void;
  onSubmit: (name: string, input: PriceInput) => void;
  saveLabel: "Save product" | "Save changes";
  busy?: boolean;
  done?: boolean;
  /** Shown as an alert above Save. */
  notice?: string | null;
  /** The "Delete product" button is shown only when this is given. */
  onDelete?: () => void;
}

type AmountField = "costPrice" | "caution" | "markup" | "discount" | "deliveryFee";
type ListName = "logistics" | "otherCosts";

export function CalculatorForm({
  initialDraft,
  title,
  onClose,
  onSubmit,
  saveLabel,
  busy = false,
  done = false,
  notice,
  onDelete,
}: CalculatorFormProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useBottomBarSpace();
  const [draft, setDraft] = useState(initialDraft);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // Each target outlives `open`, so a panel keeps its content while it slides away.
  const [amount, setAmount] = useState<{ field: AmountField; open: boolean }>({
    field: "costPrice",
    open: false,
  });
  const [lines, setLines] = useState<{ list: ListName; open: boolean }>({
    list: "logistics",
    open: false,
  });
  const [breakdown, setBreakdown] = useState(false);
  const [priceShown, setPriceShown] = useState<"discount" | "full">("discount");
  const [clearTop, setClearTop] = useState(0);
  const addedLines = useRef(0);

  const { input, name, errors, lineErrors, hints } = draftToInput(draft);
  const result = input ? calculatePrice(input) : null;
  const rows = costRows(draft);
  const canSubmit = input !== null && !errors.name;

  const change = (changes: Partial<CalculatorDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const touch = (...fields: FieldKey[]) =>
    setTouched((current) => ({
      ...current,
      ...Object.fromEntries(fields.map((field) => [field, true])),
    }));
  const visited = (field: FieldKey) => submitted || touched[field] === true;

  const texts = {
    name: draft.name,
    costPrice: draft.costPrice,
    batchQuantity: draft.batchQuantity,
    caution: draft.cautionType === "percent" ? draft.cautionPercent : draft.cautionFixed,
    markup: draft.markupPercent,
    discount: draft.discountType === "fixed" ? draft.discountFixed : draft.discountPercent,
    deliveryFee: draft.deliveryFee,
  };
  // A blank field stays quiet until the seller has been to it.
  const errorOf = (field: keyof typeof texts) =>
    visited(field) || texts[field].trim() !== "" ? errors[field] : undefined;

  const listErrors = (list: ListName): LineErrors =>
    Object.fromEntries(
      Object.entries(lineErrors[list]).map(([id, error]) => [
        id,
        visited(list) ? error : { amount: error.amount },
      ]),
    );
  const firstLineError = (list: ListName) =>
    Object.values(listErrors(list))
      .map((error) => error.amount ?? error.label)
      .find((message) => message !== undefined);

  const openAmount = (field: AmountField) => {
    haptics.tap();
    Keyboard.dismiss();
    setAmount({ field, open: true });
  };
  const closeAmount = () => {
    touch(amount.field);
    setAmount((current) => ({ ...current, open: false }));
  };
  const openCost = (target: CostTarget) => {
    if (target === "costPrice" || target === "caution") {
      openAmount(target);
      return;
    }
    haptics.tap();
    Keyboard.dismiss();
    setLines({ list: target, open: true });
  };
  const closeLines = () => {
    if (lines.list === "logistics") touch("logistics", "batchQuantity");
    else touch("otherCosts");
    setLines((current) => ({ ...current, open: false }));
  };

  // The header and price stay bare above a panel, so a press there closes the
  // panel. Closing the screen instead would lose the draft.
  const closeTopPanel = (): boolean => {
    if (amount.open) closeAmount();
    else if (lines.open) closeLines();
    else return false;
    return true;
  };

  const addLine = (label: string) => {
    addedLines.current += 1;
    const line: DraftLine = { id: `new-${addedLines.current}`, label, amount: "" };
    setDraft((current) => ({ ...current, [lines.list]: [...current[lines.list], line] }));
  };

  const submit = () => {
    setSubmitted(true);
    if (input && canSubmit) onSubmit(name, input);
  };

  const measureHero = ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    setClearTop(layout.y + layout.height);

  const amountPanels = {
    costPrice: {
      title: "Cost price",
      inputLabel: "Cost price per item (₦)",
      kind: "naira",
      value: draft.costPrice,
      onChange: (costPrice: string) => change({ costPrice }),
    },
    caution: {
      title: "Caution",
      inputLabel: draft.cautionType === "percent" ? "Caution (%)" : "Caution (₦)",
      kind: draft.cautionType === "percent" ? "percent" : "naira",
      value: texts.caution,
      onChange: (text: string) =>
        change(
          draft.cautionType === "percent" ? { cautionPercent: text } : { cautionFixed: text },
        ),
      units: {
        label: "Caution type",
        selected: draft.cautionType,
        onSelect: (cautionType: "percent" | "fixed") => change({ cautionType }),
      },
    },
    markup: {
      title: "Markup",
      inputLabel: "Markup (%)",
      kind: "percent",
      value: draft.markupPercent,
      onChange: (markupPercent: string) => change({ markupPercent }),
      hint: hints.markup,
    },
    discount: {
      title: "Discount",
      inputLabel: draft.discountType === "fixed" ? "Discount (₦)" : "Discount (%)",
      kind: draft.discountType === "fixed" ? "naira" : "percent",
      value: texts.discount,
      onChange: (text: string) =>
        change(
          draft.discountType === "fixed"
            ? { discountFixed: text }
            : { discountType: "percent", discountPercent: text },
        ),
      units: {
        label: "Discount type",
        selected: draft.discountType === "fixed" ? "fixed" : "percent",
        onSelect: (discountType: "percent" | "fixed") => change({ discountType }),
      },
    },
    deliveryFee: {
      title: "Delivery fee",
      inputLabel: "Delivery fee (₦)",
      kind: "naira",
      value: draft.deliveryFee,
      onChange: (deliveryFee: string) => change({ deliveryFee }),
    },
  } as const;

  const failed = submitted && !canSubmit;
  const discountTab =
    input?.discount.type === "percent" ? `${input.discount.percent}% off` : "Discounted";
  const nameError = errorOf("name");

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="h-14 flex-row items-center gap-3 px-4">
        <IconButton
          icon={X}
          label="Close"
          onPress={() => {
            if (!closeTopPanel()) onClose();
          }}
        />
        <Typography
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-1 text-center text-[17px] font-semibold text-foreground"
        >
          {title}
        </Typography>
        <View className="w-11" />
      </View>

      <View onLayout={measureHero}>
        <PriceHero
          result={result}
          costBlank={draft.costPrice.trim() === ""}
          onPress={() => {
            haptics.tap();
            if (closeTopPanel()) return;
            Keyboard.dismiss();
            setBreakdown(true);
          }}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 4,
          gap: 12,
          // Room for a message above Save.
          paddingBottom: barSpace + (failed || notice ? 60 : 0),
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <View className="rounded-3xl bg-surface px-1.5 py-1">
            <Input
              accessibilityLabel="Product name"
              accessibilityHint={nameError}
              placeholder="Product name"
              placeholderTextColor={theme.muted}
              selectionColor={theme.gold}
              cursorColor={theme.gold}
              returnKeyType="done"
              value={draft.name}
              onChangeText={(text) => change({ name: text })}
              onBlur={() => touch("name")}
              onSubmitEditing={() => Keyboard.dismiss()}
              className="h-12 border-0 bg-transparent px-3 text-[17px] font-medium text-foreground shadow-none"
            />
          </View>
          <View className="px-[18px] pt-1">
            <ErrorText message={nameError} />
          </View>
        </View>

        <CostsCard
          draft={draft}
          rows={rows}
          errors={{
            costPrice: errorOf("costPrice"),
            logistics: errorOf("batchQuantity") ?? firstLineError("logistics"),
            otherCosts: firstLineError("otherCosts"),
            caution: errorOf("caution"),
          }}
          onOpen={openCost}
        />

        <PricingCard
          draft={draft}
          discountPercent={discountAsPercent(draft)}
          breakEven={breakEvenPercent(undiscountedInput(draft))}
          belowBreakEven={result ? (result.discounted?.belowBreakEven ?? false) : null}
          errors={{ markup: errorOf("markup"), discount: errorOf("discount") }}
          hint={hints.markup}
          onOpen={openAmount}
          onChange={change}
        />

        <DeliveryCard
          enabled={draft.deliveryEnabled}
          fee={rows.deliveryFee === null ? draft.deliveryFee : formatNaira(rows.deliveryFee)}
          error={errorOf("deliveryFee")}
          onToggle={(deliveryEnabled) => change({ deliveryEnabled })}
          onOpen={() => openAmount("deliveryFee")}
        />

        {onDelete ? (
          <Button
            label="Delete product"
            variant="plainDanger"
            disabled={busy || done}
            onPress={onDelete}
          />
        ) : null}
      </ScrollView>

      <BottomBar>
        <View className="flex-1 gap-2">
          {failed || notice ? (
            // Filled, because the form scrolls behind the bar.
            <View className="rounded-2xl bg-surface-strong px-4 pb-1.5 pt-3">
              {notice ? <ErrorText message={notice} /> : null}
              {failed ? <ErrorText message="Fix the fields marked above to save." /> : null}
            </View>
          ) : null}
          <Button label={saveLabel} disabled={busy} done={done} onPress={submit} />
        </View>
      </BottomBar>

      <AmountSheet
        visible={amount.open}
        onClose={closeAmount}
        {...amountPanels[amount.field]}
        error={errorOf(amount.field)}
        clearTop={clearTop}
      />

      <LinesSheet
        visible={lines.open}
        onClose={closeLines}
        list={lines.list}
        lines={draft[lines.list]}
        errors={listErrors(lines.list)}
        onChange={(next) => change({ [lines.list]: next })}
        onAdd={addLine}
        batch={
          lines.list === "logistics"
            ? {
                value: draft.batchQuantity,
                error: errorOf("batchQuantity"),
                onChange: (batchQuantity) => change({ batchQuantity }),
              }
            : undefined
        }
        eachKobo={lines.list === "logistics" ? rows.logisticsPerItem : rows.otherCosts}
        clearTop={clearTop}
      />

      <Sheet visible={breakdown} onClose={() => setBreakdown(false)} title="How it adds up">
        {input ? (
          <>
            {result?.discounted ? (
              <PriceTabs
                label="Price"
                options={[
                  { value: "discount", text: discountTab },
                  { value: "full", text: "Full price" },
                ]}
                selected={priceShown}
                onSelect={setPriceShown}
              />
            ) : null}
            <Breakdown input={input} price={priceShown} />
          </>
        ) : null}
      </Sheet>
    </View>
  );
}
