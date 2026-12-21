import { fireEvent, render, screen } from "@testing-library/react-native";

import { CalculatorForm } from "./CalculatorForm";
import { emptyDraft } from "./draft";

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));

const open = (onSubmit?: jest.Mock) =>
  render(<CalculatorForm initialDraft={emptyDraft()} onSubmit={onSubmit} />);

describe("CalculatorForm", () => {
  it("shows the PRD worked example results as it is typed", async () => {
    await open();
    await type("Cost price per item (₦)", "10000");
    await type("Logistics line 1 amount", "2000");
    await press("Add Loading/offloading");
    await type("Logistics line 2 amount", "1000");
    await type("Items in batch", "2");
    await press("Add cost line");
    await type("Other cost line 1 name", "Packaging");
    await type("Other cost line 1 amount", "500");
    await press("Discount type: %");
    await type("Discount (%)", "10");
    await press("Delivery: On");
    await type("Delivery fee (₦)", "2000");

    for (const value of [
      "₦12,500",
      "₦3,000",
      "₦1,500",
      "₦16,250",
      "₦14,650",
      "₦3,750",
      "₦2,150",
      "23.1%",
      "14.7%",
      "₦18,250",
      "₦16,650",
    ]) {
      expect(screen.getByText(value)).toBeTruthy();
    }
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not complain about untouched fields on open", async () => {
    await open(jest.fn());
    expect(screen.queryByText("Enter the cost price")).toBeNull();
    expect(screen.queryByText("Enter a product name")).toBeNull();
    expect(screen.getByText(/Prices appear once/)).toBeTruthy();
  });

  it("shows a required error once the field is left", async () => {
    await open();
    await fireEvent(screen.getByLabelText("Cost price per item (₦)"), "blur");
    expect(screen.getByText("Enter the cost price")).toBeTruthy();
  });

  it("shows invalid text as an error and hides the results", async () => {
    await open();
    await type("Cost price per item (₦)", "10000");
    expect(screen.getByText("Base cost")).toBeTruthy();
    await type("Logistics line 1 amount", "12x");
    expect(screen.getByText("Enter an amount such as 1,500")).toBeTruthy();
    expect(screen.queryByText("Base cost")).toBeNull();
  });

  it("warns with the loss per item and still lets the seller save", async () => {
    const onSubmit = jest.fn();
    await open(onSubmit);
    await type("Product name", "Bag");
    await type("Cost price per item (₦)", "10000");
    await press("Discount type: %");
    await type("Discount (%)", "50");
    // base 10,500; price 13,650; half is 6,825, rounded up to 6,850
    expect(screen.getByRole("alert")).toHaveTextContent(/you lose ₦3,650 per item/);
    await press("Save product");
    expect(onSubmit).toHaveBeenCalledWith(
      "Bag",
      expect.objectContaining({ discount: { type: "percent", percent: 50 } }),
    );
  });

  it("blocks saving a fixed discount above the recommended price", async () => {
    const onSubmit = jest.fn();
    await open(onSubmit);
    await type("Product name", "Bag");
    await type("Cost price per item (₦)", "10000");
    await press("Discount type: ₦");
    await type("Discount (₦)", "20000");
    expect(screen.getByText(/cannot be more than the recommended price/)).toBeTruthy();
    await press("Save product");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows every required error on submit", async () => {
    const onSubmit = jest.fn();
    await open(onSubmit);
    await press("Save product");
    expect(screen.getByText("Enter a product name")).toBeTruthy();
    expect(screen.getByText("Enter the cost price")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("has no Save button without onSubmit", async () => {
    await open();
    expect(screen.queryByLabelText("Save product")).toBeNull();
  });

  it("adds, renames and removes lines", async () => {
    await open();
    await type("Cost price per item (₦)", "10000");
    await press("Add custom logistics line");
    await type("Logistics line 2 name", "Porter");
    await type("Logistics line 2 amount", "700");
    expect(screen.getByLabelText("Logistics total: ₦700")).toBeTruthy();

    await press("Remove logistics line 2");
    expect(screen.queryByLabelText("Logistics line 2 name")).toBeNull();
    expect(screen.getByLabelText("Logistics total: ₦0")).toBeTruthy();
  });
});
