import { fireEvent, screen } from "expo-router/testing-library";

import CalculatorScreen from "../app/calculator";
import { testRepository } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));

describe("Save and edit flow", () => {
  it("creates, lists, opens, edits, saves and lists again", async () => {
    const { repository, setDate } = testRepository();
    await renderApp(repository, "/", CalculatorScreen);

    await press("Price your first product");
    await screen.findByLabelText("Save product");
    await type("Product name", "Bag");
    await type("Cost price per item (₦)", "10000");
    await press("Save product");

    expect(
      await screen.findByLabelText("Bag, selling price ₦13,650, updated 1 Dec 2026"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
    const created = await repository.get("id-1");

    setDate(20);
    await press("Bag, selling price ₦13,650, updated 1 Dec 2026");
    await press("Edit");

    expect(await screen.findByDisplayValue("10,000")).toBeTruthy();
    // The native header takes its title as a prop, not as rendered text.
    expect(screen.container.queryAll((node) => node.props.title === "Edit product")).not.toHaveLength(0);
    expect(screen.getByDisplayValue("Bag")).toBeTruthy();
    await type("Cost price per item (₦)", "20000");
    await press("Save product");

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
