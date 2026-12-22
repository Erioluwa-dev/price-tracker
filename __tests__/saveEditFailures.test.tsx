import { act, fireEvent, screen } from "expo-router/testing-library";

import CalculatorScreen from "../app/calculator";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));

/** Opens an amount's row, types into its panel and closes it. */
async function enter(row: string, input: string, text: string) {
  await fireEvent.press(screen.getByLabelText(new RegExp(`^${row}: `)));
  await type(input, text);
  await press("Done");
}
const costPrice = (text: string) =>
  enter("Cost price", "Cost price per item (₦)", text);

// The editor's own button and the panel's confirm share a label; the panel's is last.
async function confirmDelete() {
  const buttons = screen.getAllByLabelText("Delete product");
  expect(buttons).toHaveLength(2);
  await fireEvent.press(buttons[buttons.length - 1]);
}

const open = (store: ReturnType<typeof testRepository>, url: string) =>
  renderApp(store.repository, url, CalculatorScreen);

async function seeded() {
  const store = testRepository();
  await store.repository.create("Basmati Rice", workedExample);
  return store;
}

async function fillNewProduct() {
  await screen.findByLabelText("Save product");
  await type("Product name", "Bag");
  await costPrice("10000");
}

const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);

beforeEach(() => warn.mockClear());

describe("Saving from the calculator", () => {
  it("creates one product when Save is tapped twice before a re-render", async () => {
    const store = testRepository();
    const create = jest.spyOn(store.repository, "create");
    await open(store, "/calculator");
    await fillNewProduct();
    const save = screen.getByLabelText("Save product");

    // fireEvent re-renders between presses, so both taps go to the same handler here.
    await act(async () => {
      save.props.onClick({});
      save.props.onClick({});
    });

    expect(create).toHaveBeenCalledTimes(1);
    expect(await store.repository.list()).toHaveLength(1);
  });

  it("keeps what was typed after a failure and saves on the next try", async () => {
    const store = testRepository();
    jest
      .spyOn(store.repository, "create")
      .mockRejectedValueOnce(new Error("disk full"));
    await open(store, "/calculator");
    await fillNewProduct();

    await press("Save product");

    expect(
      await screen.findByText("Could not save this product. Try again."),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("Bag")).toBeTruthy();
    expect(screen.getByLabelText("Cost price: ₦10,000")).toBeTruthy();
    expect(screen).toHavePathname("/calculator");

    await press("Save product");

    expect(await screen.findByLabelText(/^Bag, selling price ₦13,650/)).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await store.repository.list()).toHaveLength(1);
  });

  it("shows the tick, then leaves for the list, saving once", async () => {
    const store = testRepository();
    const create = jest.spyOn(store.repository, "create");
    await open(store, "/calculator");
    await fillNewProduct();

    await press("Save product");
    await act(async () => jest.advanceTimersByTime(400));

    expect(screen).toHavePathname("/calculator");
    expect(screen.getByLabelText("Save product")).toBeDisabled();
    await press("Save product");
    expect(create).toHaveBeenCalledTimes(1);

    await act(async () => jest.advanceTimersByTime(200));

    expect(screen).toHavePathname("/");
    // The list is told which row to light.
    expect(await screen.findByTestId("saved-light")).toBeTruthy();
  });

  it("says when the product was deleted meanwhile", async () => {
    const store = await seeded();
    await open(store, "/calculator?id=id-1");
    await screen.findByLabelText("Save changes");
    await type("Product name", "Brown Rice");
    await store.repository.delete("id-1");

    await press("Save changes");

    expect(
      await screen.findByText(
        "This product has been deleted, so your changes cannot be saved.",
      ),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("Brown Rice")).toBeTruthy();
    expect(screen.queryByLabelText("Delete product")).toBeNull();
    expect(await store.repository.list()).toHaveLength(0);
    // The only way out leads to the list, not to the deleted product.
    await press("Close");
    expect(await screen.findByText("Price your first product")).toBeTruthy();
  });

  it("saves a product that is below break-even", async () => {
    const store = testRepository();
    await open(store, "/calculator");
    await fillNewProduct();
    await enter("Discount", "Discount (%)", "50");
    expect(screen.getByText(/Below break-even/)).toBeTruthy();

    await press("Save product");

    expect(await screen.findByLabelText(/discount price ₦6,850/)).toBeTruthy();
    expect(await store.repository.list()).toHaveLength(1);
  });

  it("does not save invalid input, new or edited", async () => {
    const store = await seeded();
    const create = jest.spyOn(store.repository, "create");
    const update = jest.spyOn(store.repository, "update");
    await open(store, "/calculator?id=id-1");
    await screen.findByLabelText("Save changes");
    await costPrice("-5");

    await press("Save changes");

    expect(screen.getByText("Cannot be negative")).toBeTruthy();
    expect(screen.getByText("Fix the fields marked above to save.")).toBeTruthy();
    expect(screen).toHavePathname("/calculator");
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("starts an empty draft, without Delete, when there is no id", async () => {
    await open(await seeded(), "/calculator");

    expect(await screen.findByText("New product")).toBeTruthy();
    expect(screen.getByLabelText("Logistics: ₦0")).toBeTruthy();
    expect(screen.getByLabelText("Product name")).toHaveProp("value", "");
    expect(screen.queryByLabelText("Delete product")).toBeNull();
  });
});

describe("Editing a saved product", () => {
  it("says when the id is unknown and leads back", async () => {
    await open(testRepository(), "/calculator?id=nope");

    expect(await screen.findByText("Product not found")).toBeTruthy();
    expect(screen.queryByLabelText("Save changes")).toBeNull();
    expect(screen.getByLabelText("Close")).toBeTruthy();
    await press("Back to products");
    expect(await screen.findByText("Price your first product")).toBeTruthy();
  });

  it("shows loading, then a load failure that Retry recovers from", async () => {
    const store = await seeded();
    let fail: (error: Error) => void = () => undefined;
    jest.spyOn(store.repository, "get").mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
    );
    await open(store, "/calculator?id=id-1");
    expect(screen.getByLabelText("Loading")).toBeTruthy();
    expect(screen.queryByLabelText("Save changes")).toBeNull();
    expect(screen.getByLabelText("Close")).toBeTruthy();

    await act(async () => fail(new Error("disk error")));

    expect(await screen.findByText("Could not load this product")).toBeTruthy();
    await press("Retry");
    expect(await screen.findByDisplayValue("Basmati Rice")).toBeTruthy();
  });

  it("deletes after confirmation and returns to the list", async () => {
    const store = await seeded();
    await open(store, "/");
    await fireEvent.press(await screen.findByText("Basmati Rice"));
    await press("Edit");
    await screen.findByLabelText("Save changes");

    await press("Delete product");
    expect(screen.getByText("Delete Basmati Rice?")).toBeTruthy();
    expect(screen.getByText("You can’t undo this.")).toBeTruthy();
    await press("Keep");
    expect(screen.queryByText("Delete Basmati Rice?")).toBeNull();
    expect(await store.repository.get("id-1")).not.toBeNull();

    await press("Delete product");
    await confirmDelete();

    expect(await screen.findByText("Price your first product")).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await store.repository.get("id-1")).toBeNull();
  });

  it("stays and says so when deleting fails", async () => {
    const store = await seeded();
    jest
      .spyOn(store.repository, "delete")
      .mockRejectedValueOnce(new Error("disk error"));
    await open(store, "/calculator?id=id-1");
    await press("Delete product");

    await confirmDelete();

    expect(
      await screen.findByText("Could not delete this product. Try again."),
    ).toBeTruthy();
    expect(screen).toHavePathname("/calculator");
    for (const button of screen.getAllByLabelText("Delete product")) {
      expect(button).toBeEnabled();
    }
    expect(screen.getByLabelText("Save changes")).toBeEnabled();
  });
});
