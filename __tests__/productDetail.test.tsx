import { act, fireEvent, screen } from "expo-router/testing-library";
import { Alert } from "react-native";

import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

async function seeded(input = workedExample) {
  const store = testRepository();
  await store.repository.create("Basmati Rice", input);
  return store;
}

const goBack = async () => {
  const { router } =
    jest.requireActual<typeof import("expo-router")>("expo-router");
  await act(() => router.back());
};

const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

async function answerConfirmation(choice: "Cancel" | "Delete") {
  const button = alert.mock.lastCall?.[2]?.find((b) => b.text === choice);
  expect(button).toBeDefined();
  await act(async () => button?.onPress?.());
}

beforeEach(() => alert.mockClear());

describe("Product detail", () => {
  it("shows every line and the totals of the worked example", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await screen.findByText("Basmati Rice");

    for (const line of [
      "Cost price: ₦10,000",
      "Transportation: ₦2,000",
      "Loading: ₦1,000",
      "Logistics total: ₦3,000",
      "Items in batch: 2",
      "Logistics per item: ₦1,500",
      "Packaging: ₦500",
      "Caution (5% of cost): ₦500",
      "Base cost: ₦12,500",
      "Markup: 30%",
      "Recommended price: ₦16,250",
      "Recommended profit: ₦3,750",
      "Recommended margin: 23.1%",
      "Discount: 10% off",
      "Discount price: ₦14,650",
      "Discount profit: ₦2,150",
      "Discount margin: 14.7%",
      "Delivery fee: ₦2,000",
      "Recommended customer total: ₦18,250",
      "Discounted customer total: ₦16,650",
    ]) {
      // The share card repeats the discount price line.
      const shown = line.startsWith("Discount price:") ? 2 : 1;
      expect(screen.getAllByLabelText(line)).toHaveLength(shown);
    }
    expect(screen.queryByText(/Below break-even/)).toBeNull();
  });

  it("leaves out what the product does not have", async () => {
    const { repository } = await seeded({
      ...workedExample,
      logistics: [],
      otherCosts: [],
      caution: { type: "fixed", amountKobo: 70_000 },
      discount: { type: "none" },
      deliveryFeeKobo: null,
    });
    await renderApp(repository, "/product/id-1");
    await screen.findByText("Basmati Rice");

    expect(screen.getByLabelText("Caution (fixed amount): ₦700")).toBeTruthy();
    expect(screen.getByText("No logistics costs")).toBeTruthy();
    expect(screen.getByText("No other costs")).toBeTruthy();
    expect(screen.getByText("No discount")).toBeTruthy();
    expect(screen.getByText("No delivery")).toBeTruthy();
    expect(screen.queryByText("Discount price")).toBeNull();
    expect(screen.queryByText("Discounted customer total")).toBeNull();
  });

  it("warns when the discount price is below break-even", async () => {
    const { repository } = await seeded({
      ...workedExample,
      discount: { type: "fixed", amountKobo: 500_000 },
    });
    await renderApp(repository, "/product/id-1");

    expect(
      await screen.findByText("Below break-even: you lose ₦1,250 per item"),
    ).toBeTruthy();
    expect(screen.getByLabelText("Discount: ₦5,000 off")).toBeTruthy();
    expect(screen.getByLabelText("Discount profit: -₦1,250")).toBeTruthy();
  });

  it("opens the calculator for this product from Edit", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");

    await fireEvent.press(await screen.findByLabelText("Edit"));

    expect(await screen.findByText("Calculator stub id-1")).toBeTruthy();
  });

  it("shows changes made while another screen was on top", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await fireEvent.press(await screen.findByLabelText("Edit"));
    await screen.findByText("Calculator stub id-1");

    await repository.update("id-1", "Brown Rice", workedExample);
    await goBack();

    expect(await screen.findByText("Brown Rice")).toBeTruthy();
  });

  it("keeps the product when deletion is cancelled", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");

    await fireEvent.press(await screen.findByLabelText("Delete"));
    expect(alert).toHaveBeenCalledTimes(1);
    await answerConfirmation("Cancel");

    expect(await repository.get("id-1")).not.toBeNull();
    expect(screen.getByText("Basmati Rice")).toBeTruthy();
  });

  it("deletes on confirmation and returns to the list", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await fireEvent.press(await screen.findByText("Basmati Rice"));
    await fireEvent.press(await screen.findByLabelText("Delete"));

    await answerConfirmation("Delete");

    expect(
      await screen.findByLabelText("Price your first product"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await repository.get("id-1")).toBeNull();
  });

  it("returns to the list after deleting a product opened by link", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await fireEvent.press(await screen.findByLabelText("Delete"));

    await answerConfirmation("Delete");

    expect(
      await screen.findByLabelText("Price your first product"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
  });

  it("shows an error and stays when deleting fails", async () => {
    const { repository } = await seeded();
    jest
      .spyOn(repository, "delete")
      .mockRejectedValueOnce(new Error("disk error"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await renderApp(repository, "/product/id-1");
    await fireEvent.press(await screen.findByLabelText("Delete"));

    await answerConfirmation("Delete");

    expect(
      await screen.findByText("Could not delete this product. Try again."),
    ).toBeTruthy();
    expect(screen).toHavePathname("/product/id-1");
    expect(screen.getByLabelText("Delete")).toBeEnabled();
    warn.mockRestore();
  });

  it("says when the product does not exist", async () => {
    await renderApp(testRepository().repository, "/product/nope");

    expect(await screen.findByText("Product not found")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Back to products"));
    expect(
      await screen.findByLabelText("Price your first product"),
    ).toBeTruthy();
  });

  it("shows a load failure and recovers on Retry", async () => {
    const { repository } = await seeded();
    jest
      .spyOn(repository, "get")
      .mockRejectedValueOnce(new Error("disk error"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await renderApp(repository, "/product/id-1");
    expect(
      await screen.findByText("Could not load this product"),
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Retry"));

    expect(await screen.findByText("Basmati Rice")).toBeTruthy();
    warn.mockRestore();
  });
});
