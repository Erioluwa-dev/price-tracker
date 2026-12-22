import { fireEvent, screen } from "expo-router/testing-library";

import CalculatorScreen from "../app/calculator";
import { testRepository } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));
const costPrice = async (row: string, text: string) => {
  await press(row);
  await type("Cost price per item (₦)", text);
  await press("Done");
};

describe("Save and edit flow", () => {
  it("creates, lists, opens, edits, saves and lists again", async () => {
    const { repository, setDate } = testRepository();
    await renderApp(repository, "/", CalculatorScreen);

    await press("Add product");
    await screen.findByLabelText("Save product");
    await type("Product name", "Bag");
    await costPrice("Cost price: ₦0", "10000");
    await press("Save product");

    expect(
      await screen.findByLabelText("Bag, selling price ₦13,650, updated 1 Dec 2026"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
    const created = await repository.get("id-1");

    setDate(20);
    await press("Bag, selling price ₦13,650, updated 1 Dec 2026");
    await press("Edit");

    expect(await screen.findByText("Edit product")).toBeTruthy();
    expect(screen.getByDisplayValue("Bag")).toBeTruthy();
    await costPrice("Cost price: ₦10,000", "20000");
    await press("Save changes");

    expect(
      await screen.findByLabelText("Bag, selling price ₦27,300, updated 20 Dec 2026"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
    const saved = await repository.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.createdAt).toBe(created?.createdAt);
    expect(saved[0]?.updatedAt).toBeGreaterThan(saved[0]?.createdAt ?? Infinity);
  });
});
