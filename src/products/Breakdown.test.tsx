import { render, screen } from "@testing-library/react-native";

import type { PriceInput } from "../pricing";
import { AppProviders } from "../ui/AppProviders";
import { Breakdown } from "./Breakdown";
import { workedExample } from "./fixtures.testHelper";

const show = (input: PriceInput, price: "discount" | "full") =>
  render(<Breakdown input={input} price={price} />, { wrapper: AppProviders });

const expectLines = (lines: string[]) => {
  for (const line of lines) {
    expect(screen.getByLabelText(line)).toBeTruthy();
  }
};

describe("Breakdown", () => {
  it("adds up the discount price of the worked example", async () => {
    await show(workedExample, "discount");

    expectLines([
      "Cost price: ₦10,000",
      "Logistics per item: ₦1,500",
      "Packaging: ₦500",
      "Caution: ₦500",
      "Base cost: ₦12,500",
      "Your profit: ₦2,150",
      "Price: ₦14,650",
      "Delivery: ₦2,000",
      "Customer pays: ₦16,650",
    ]);
    expect(
      screen.getByText("Transportation ₦2,000 + Loading ₦1,000, shared by 2"),
    ).toBeTruthy();
    expect(screen.getByText("Caution, 5%")).toBeTruthy();
    expect(screen.getByText("Your profit, 14.7% margin")).toBeTruthy();
  });

  it("adds up the full price", async () => {
    await show(workedExample, "full");

    expectLines([
      "Your profit: ₦3,750",
      "Price: ₦16,250",
      "Customer pays: ₦18,250",
    ]);
    expect(screen.getByText("Your profit, 23.1% margin")).toBeTruthy();
  });

  it("tells screen readers what the written line adds", async () => {
    await show(workedExample, "full");

    for (const [line, text] of [
      ["Caution: ₦500", "5%"],
      ["Your profit: ₦3,750", "23.1% margin"],
      [
        "Logistics per item: ₦1,500",
        "Transportation ₦2,000 + Loading ₦1,000, shared by 2",
      ],
    ] as const) {
      expect(screen.getByLabelText(line).props.accessibilityValue).toEqual({
        text,
      });
    }
  });

  it("uses the full price when there is no discount", async () => {
    await show({ ...workedExample, discount: { type: "none" } }, "discount");

    expectLines(["Price: ₦16,250", "Your profit: ₦3,750"]);
  });

  it("leaves out what the product does not have", async () => {
    await show(
      {
        ...workedExample,
        logistics: [],
        otherCosts: [],
        caution: { type: "fixed", amountKobo: 70_000 },
        deliveryFeeKobo: null,
      },
      "full",
    );

    expectLines(["Caution: ₦700"]);
    expect(screen.getByText("Caution")).toBeTruthy();
    expect(screen.queryByLabelText(/^Logistics/)).toBeNull();
    expect(screen.queryByLabelText(/^Packaging/)).toBeNull();
    expect(screen.queryByLabelText(/^Delivery/)).toBeNull();
    expect(screen.queryByLabelText(/^Customer pays/)).toBeNull();
  });

  it("calls a price below base cost a loss", async () => {
    await show(
      { ...workedExample, discount: { type: "fixed", amountKobo: 500_000 } },
      "discount",
    );

    expectLines(["Your loss: -₦1,250"]);
    expect(screen.queryByText(/Your profit/)).toBeNull();
  });
});
