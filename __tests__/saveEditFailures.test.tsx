import { act, fireEvent, screen } from "expo-router/testing-library";
import { Alert } from "react-native";

import CalculatorScreen from "../app/calculator";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));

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
  await type("Cost price per item (₦)", "10000");
}

const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);

async function answerConfirmation(choice: "Cancel" | "Delete") {
  const button = alert.mock.lastCall?.[2]?.find((b) => b.text === choice);
  expect(button).toBeDefined();
  await act(async () => button?.onPress?.());
}

beforeEach(() => {
  alert.mockClear();
  warn.mockClear();
});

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
    expect(screen.getByDisplayValue("10000")).toBeTruthy();
    expect(screen).toHavePathname("/calculator");

    await press("Save product");

    expect(await screen.findByText("Selling price ₦13,650")).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await store.repository.list()).toHaveLength(1);
  });

  it("says when the product was deleted meanwhile", async () => {
    const store = await seeded();
    await open(store, "/calculator?id=id-1");
    await screen.findByLabelText("Save product");
    await type("Product name", "Brown Rice");
    await store.repository.delete("id-1");

    await press("Save product");

    expect(
      await screen.findByText(
        "This product has been deleted, so your changes cannot be saved.",
      ),
    ).toBeTruthy();
    expect(screen.getByDisplayValue("Brown Rice")).toBeTruthy();
    expect(screen.queryByLabelText("Delete")).toBeNull();
    expect(await store.repository.list()).toHaveLength(0);
    await press("Back to products");
    expect(await screen.findByLabelText("Price your first product")).toBeTruthy();
  });

  it("saves a product that is below break-even", async () => {
    const store = testRepository();
    await open(store, "/calculator");
    await fillNewProduct();
    await press("Discount type: %");
    await type("Discount (%)", "50");
    expect(screen.getByText(/Below break-even/)).toBeTruthy();

    await press("Save product");

    expect(await screen.findByText("Discount price ₦6,850")).toBeTruthy();
    expect(await store.repository.list()).toHaveLength(1);
  });

  it("does not save invalid input, new or edited", async () => {
    const store = await seeded();
    const create = jest.spyOn(store.repository, "create");
    const update = jest.spyOn(store.repository, "update");
    await open(store, "/calculator?id=id-1");
    await screen.findByLabelText("Save product");
    await type("Cost price per item (₦)", "-5");

    await press("Save product");

    expect(screen.getByText("Cannot be negative")).toBeTruthy();
    expect(screen.getByText("Fix the fields marked above to save.")).toBeTruthy();
    expect(screen).toHavePathname("/calculator");
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it("starts an empty draft, without Delete, when there is no id", async () => {
    await open(await seeded(), "/calculator");

    expect(await screen.findByDisplayValue("Transportation")).toBeTruthy();
    expect(screen.getByLabelText("Product name")).toHaveProp("value", "");
    expect(screen.queryByLabelText("Delete")).toBeNull();
  });
});

describe("Editing a saved product", () => {
  it("says when the id is unknown and leads back", async () => {
    await open(testRepository(), "/calculator?id=nope");

    expect(await screen.findByText("Product not found")).toBeTruthy();
    expect(screen.queryByLabelText("Save product")).toBeNull();
    await press("Back to products");
    expect(await screen.findByLabelText("Price your first product")).toBeTruthy();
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
    expect(screen.queryByLabelText("Save product")).toBeNull();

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
    await screen.findByLabelText("Save product");

    await press("Delete");
    expect(alert).toHaveBeenLastCalledWith(
      "Delete product?",
      "“Basmati Rice” will be removed from this phone. This cannot be undone.",
      expect.anything(),
    );
    await answerConfirmation("Cancel");
    expect(await store.repository.get("id-1")).not.toBeNull();

    await press("Delete");
    await answerConfirmation("Delete");

    expect(await screen.findByLabelText("Price your first product")).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await store.repository.get("id-1")).toBeNull();
  });

  it("stays and says so when deleting fails", async () => {
    const store = await seeded();
    jest
      .spyOn(store.repository, "delete")
      .mockRejectedValueOnce(new Error("disk error"));
    await open(store, "/calculator?id=id-1");
    await press("Delete");

    await answerConfirmation("Delete");

    expect(
      await screen.findByText("Could not delete this product. Try again."),
    ).toBeTruthy();
    expect(screen).toHavePathname("/calculator");
    expect(screen.getByLabelText("Delete")).toBeEnabled();
    expect(screen.getByLabelText("Save product")).toBeEnabled();
  });
});
