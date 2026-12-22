import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentProps } from "react";

import { AppProviders } from "../ui/AppProviders";
import { haptics } from "../ui/haptics";
import { CalculatorForm } from "./CalculatorForm";
import { emptyDraft, type CalculatorDraft } from "./draft";

jest.mock("../ui/haptics");

type Props = Partial<ComponentProps<typeof CalculatorForm>>;

const open = (props: Props = {}) =>
  render(
    <CalculatorForm
      initialDraft={emptyDraft()}
      title="New product"
      onClose={jest.fn()}
      onSubmit={jest.fn()}
      saveLabel="Save product"
      {...props}
    />,
    { wrapper: AppProviders },
  );

const draftWith = (changes: Partial<CalculatorDraft>): CalculatorDraft => ({
  ...emptyDraft(),
  ...changes,
});

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
const last = (label: string) => {
  const found = screen.getAllByLabelText(label);
  return found[found.length - 1];
};
// The panel on top comes last.
const done = () => fireEvent.press(last("Done"));
const close = () => fireEvent.press(last("Close panel"));
const step = (label: string, actionName: "increment" | "decrement") =>
  fireEvent(screen.getByLabelText(label), "accessibilityAction", { nativeEvent: { actionName } });

/** Opens a row, types into its panel and closes it. */
async function enter(row: string, field: string, text: string) {
  await press(row);
  await type(field, text);
  await done();
}

const enterCost = (text: string) => enter("Cost price: ₦0", "Cost price per item (₦)", text);

const hero = () => screen.getByLabelText("See how it adds up");

describe("CalculatorForm", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the PRD worked example results as it is typed", async () => {
    await open();
    await enterCost("10000");

    await press("Logistics: ₦0");
    await press("Logistics line 1 amount: ₦0");
    await type("Logistics line 1 amount", "2000");
    await done();
    await press("Add Loading/offloading");
    await press("Logistics line 2 amount: ₦0");
    await type("Logistics line 2 amount", "1000");
    await done();
    await press("Items in batch: 1");
    await type("Items in batch", "2");
    await done();
    expect(screen.getByLabelText("Logistics total: ₦3,000")).toBeOnTheScreen();
    await press("Done, ₦1,500 each");

    await press("Other costs: ₦0");
    await press("Add cost line");
    await type("Other cost line 1 name", "Packaging");
    await press("Other cost line 1 amount: ₦0");
    await type("Other cost line 1 amount", "500");
    await done();
    await press("Done, ₦500 each");

    await enter("Discount: 0%", "Discount (%)", "10");
    await press("Charge for delivery");
    await enter("Delivery fee: ₦0", "Delivery fee (₦)", "2000");

    expect(screen.getByLabelText("Logistics: ₦1,500")).toBeOnTheScreen();
    expect(screen.getByLabelText("Other costs: ₦500")).toBeOnTheScreen();
    expect(screen.getByLabelText("Caution: ₦500")).toBeOnTheScreen();
    expect(screen.getByText("You make ₦2,150, 14.7% margin")).toBeOnTheScreen();
    expect(hero()).toHaveAccessibilityValue({ text: "₦14,650. You make ₦2,150, 14.7% margin" });
    expect(screen.queryByRole("alert")).toBeNull();

    await press("See how it adds up");
    expect(screen.getByLabelText("Price: 10% off")).toBeOnTheScreen();
    for (const line of [
      "Logistics per item: ₦1,500",
      "Base cost: ₦12,500",
      "Your profit: ₦2,150",
      "Price: ₦14,650",
      "Customer pays: ₦16,650",
    ]) {
      expect(screen.getByLabelText(line)).toBeOnTheScreen();
    }

    await press("Price: Full price");
    for (const line of ["Your profit: ₦3,750", "Price: ₦16,250", "Customer pays: ₦18,250"]) {
      expect(screen.getByLabelText(line)).toBeOnTheScreen();
    }
    expect(screen.getByText("Your profit, 23.1% margin")).toBeOnTheScreen();
  });

  it("does not complain about untouched fields on open", async () => {
    await open();
    expect(screen.queryByText("Enter the cost price")).toBeNull();
    expect(screen.queryByText("Enter a product name")).toBeNull();
    expect(screen.getByText("Add the cost price to begin")).toBeOnTheScreen();
    expect(hero()).toBeDisabled();
  });

  it("shows a required error once the panel has been opened and closed", async () => {
    await open();
    await press("Cost price: ₦0");
    expect(screen.queryByText("Enter the cost price")).toBeNull();
    await close();
    expect(screen.getByText("Enter the cost price")).toBeOnTheScreen();
  });

  it("shows invalid text as an error and hides the results", async () => {
    await open();
    await enterCost("10000");
    expect(screen.getByText(/You make/)).toBeOnTheScreen();

    await press("Logistics: ₦0");
    await press("Logistics line 1 amount: ₦0");
    await type("Logistics line 1 amount", "12x");
    // Under the row, in the lines panel and in the amount panel.
    expect(screen.getAllByText("Enter an amount such as 1,500").length).toBeGreaterThan(1);
    expect(screen.getByText("Check the costs marked below")).toBeOnTheScreen();
    expect(screen.queryByText(/You make/)).toBeNull();
    expect(hero()).toBeDisabled();
  });

  it("asks for a line name only once its panel has been closed", async () => {
    await open();
    await press("Other costs: ₦0");
    await press("Add cost line");
    await press("Other cost line 1 amount: ₦0");
    await type("Other cost line 1 amount", "500");
    await done();
    expect(screen.queryByText("Give this line a name")).toBeNull();
    await close();
    expect(screen.getByText("Give this line a name")).toBeOnTheScreen();
    expect(screen.getByLabelText("Other costs: ₦500")).toBeOnTheScreen();
  });

  it("warns with the loss per item and still lets the seller save", async () => {
    const onSubmit = jest.fn();
    await open({ onSubmit });
    await type("Product name", "Bag");
    await enterCost("10000");
    await enter("Discount: 0%", "Discount (%)", "50");

    // base 10,500; price 13,650; half is 6,825, rounded up to 6,850
    expect(screen.getByText("You lose ₦3,650 on each one")).toBeOnTheScreen();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Below break-even. You can still save it.",
    );
    await press("Save product");
    expect(onSubmit).toHaveBeenCalledWith(
      "Bag",
      expect.objectContaining({ discount: { type: "percent", percent: 50 } }),
    );
  });

  it("warns by touch only on the change to below break-even", async () => {
    await open({ initialDraft: draftWith({ costPrice: "10,000" }) });
    expect(screen.getByText("You lose money past 23%")).toBeOnTheScreen();
    expect(screen.getByTestId("break-even-mark")).toBeOnTheScreen();

    await enter("Discount: 0%", "Discount (%)", "23");
    expect(haptics.warn).not.toHaveBeenCalled();
    await step("Discount slider", "increment");
    await step("Discount slider", "increment");
    expect(haptics.warn).toHaveBeenCalledTimes(1);
  });

  it("does not warn by touch for a product that opens below break-even", async () => {
    await open({
      initialDraft: draftWith({
        costPrice: "10,000",
        discountType: "percent",
        discountPercent: "40",
      }),
    });
    expect(screen.getByText("Below break-even. You can still save it.")).toBeOnTheScreen();
    expect(haptics.warn).not.toHaveBeenCalled();
  });

  it("moves the discount by slider, with zero meaning no discount", async () => {
    const onSubmit = jest.fn();
    await open({ onSubmit, initialDraft: draftWith({ name: "Bag", costPrice: "10,000" }) });
    await step("Discount slider", "increment");
    expect(screen.getByLabelText("Discount: 1%")).toBeOnTheScreen();
    await step("Discount slider", "decrement");
    await press("Save product");
    expect(onSubmit).toHaveBeenCalledWith(
      "Bag",
      expect.objectContaining({ discount: { type: "none" } }),
    );
  });

  it("places a naira discount on the slider as its share of the price", async () => {
    await open({
      initialDraft: draftWith({
        costPrice: "10,000",
        discountType: "fixed",
        discountFixed: "1,365",
      }),
    });
    expect(screen.getByLabelText("Discount: ₦1,365")).toBeOnTheScreen();
    expect(screen.getByLabelText("Discount slider").props.accessibilityValue.now).toBe(10);
    await press("See how it adds up");
    expect(screen.getByLabelText("Price: Discounted")).toBeOnTheScreen();
  });

  it("keeps a markup over 100 while the slider stays at its end", async () => {
    await open({ initialDraft: draftWith({ costPrice: "10,000", markupPercent: "350" }) });
    expect(screen.getByLabelText("Markup: 350%")).toBeOnTheScreen();
    expect(screen.getByLabelText("Markup slider").props.accessibilityValue.now).toBe(100);
    expect(screen.getByText("That is a very high markup, check this")).toBeOnTheScreen();
    await step("Markup slider", "increment");
    expect(screen.getByLabelText("Markup: 350%")).toBeOnTheScreen();
  });

  it("switches the caution between percent and naira", async () => {
    await open({ initialDraft: draftWith({ costPrice: "10,000" }) });
    await press("Caution: ₦500");
    await press("Caution type: ₦");
    await type("Caution (₦)", "900");
    await done();
    expect(screen.getByLabelText("Caution: ₦900")).toBeOnTheScreen();
  });

  it("blocks saving a fixed discount above the recommended price", async () => {
    const onSubmit = jest.fn();
    await open({ onSubmit });
    await type("Product name", "Bag");
    await enterCost("10000");
    await press("Discount: 0%");
    await press("Discount type: ₦");
    await type("Discount (₦)", "20000");
    expect(screen.getAllByText(/cannot be more than the recommended price/)).toHaveLength(2);
    await done();
    await press("Save product");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows every required error on submit", async () => {
    const onSubmit = jest.fn();
    await open({ onSubmit });
    await press("Save product");
    expect(screen.getByText("Enter a product name")).toBeOnTheScreen();
    expect(screen.getByText("Enter the cost price")).toBeOnTheScreen();
    expect(screen.getByText("Fix the fields marked above to save.")).toBeOnTheScreen();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("adds, renames and removes lines", async () => {
    await open();
    await enterCost("10000");
    await press("Logistics: ₦0");
    await press("Add custom logistics line");
    await type("Logistics line 2 name", "Porter");
    await press("Logistics line 2 amount: ₦0");
    await type("Logistics line 2 amount", "700");
    await done();
    expect(screen.getByLabelText("Logistics total: ₦700")).toBeOnTheScreen();

    await press("Remove logistics line 2");
    expect(screen.queryByLabelText("Logistics line 2 name")).toBeNull();
    expect(screen.getByLabelText("Logistics total: ₦0")).toBeOnTheScreen();
  });

  it("closes, deletes and shows the screen's notice", async () => {
    const onClose = jest.fn();
    const onDelete = jest.fn();
    await open({ onClose, onDelete, notice: "Could not save this product. Try again." });
    expect(screen.getByRole("alert")).toHaveTextContent("Could not save this product. Try again.");
    await press("Close");
    await press("Delete product");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Close", "Cost price: ₦18,000", "Cost price per item (₦)"],
    ["See how it adds up", "Cost price: ₦18,000", "Cost price per item (₦)"],
    ["Close", "Logistics: ₦0", "Items in batch: 1"],
  ])("%s closes the panel opened by %s, not the calculator", async (button, row, inPanel) => {
    const onClose = jest.fn();
    await open({ onClose, initialDraft: draftWith({ costPrice: "18,000" }) });
    await press(row);
    expect(screen.getByLabelText(inPanel)).toBeOnTheScreen();

    await press(button);
    expect(screen.queryByLabelText(inPanel)).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByText("How it adds up")).toBeNull();
  });

  it("Close leaves no amount panel behind when one is open over the lines", async () => {
    const onClose = jest.fn();
    await open({ onClose });
    await press("Logistics: ₦0");
    await press("Logistics line 1 amount: ₦0");
    await press("Close");
    expect(screen.queryByLabelText("Logistics line 1 amount")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    await press("Logistics: ₦0");
    expect(screen.getByLabelText("Logistics line 1 name")).toBeOnTheScreen();
    expect(screen.queryByLabelText("Logistics line 1 amount")).toBeNull();
  });

  it("has no Delete button without onDelete, and no second save while busy", async () => {
    const onSubmit = jest.fn();
    await open({
      onSubmit,
      busy: true,
      saveLabel: "Save changes",
      initialDraft: draftWith({ name: "Bag", costPrice: "10,000" }),
    });
    expect(screen.queryByLabelText("Delete product")).toBeNull();
    expect(screen.getByLabelText("Save changes")).toBeDisabled();
  });
});
