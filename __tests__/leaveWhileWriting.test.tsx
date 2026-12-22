import { router } from "expo-router";
import { act, fireEvent, screen } from "expo-router/testing-library";
import { Alert } from "react-native";

import CalculatorScreen from "../app/calculator";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));
const openProduct = async (name: string) =>
  fireEvent.press(await screen.findByText(name));
const goBack = () => act(async () => router.back());

const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

async function confirmDeletion() {
  const button = alert.mock.lastCall?.[2]?.find((b) => b.text === "Delete");
  expect(button).toBeDefined();
  await act(async () => button?.onPress?.());
}

async function seeded() {
  const store = testRepository();
  await store.repository.create("Basmati Rice", workedExample);
  await store.repository.create("Brown Beans", workedExample);
  return store;
}

/** Keeps the next write from finishing until the returned function is called. */
function holdWrite(
  store: ReturnType<typeof testRepository>,
  method: "update" | "delete",
) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  if (method === "update") {
    const update = store.repository.update.bind(store.repository);
    jest
      .spyOn(store.repository, "update")
      .mockImplementationOnce(async (...args) => {
        await gate;
        return update(...args);
      });
  } else {
    const remove = store.repository.delete.bind(store.repository);
    jest
      .spyOn(store.repository, "delete")
      .mockImplementationOnce(async (id) => {
        await gate;
        return remove(id);
      });
  }
  return () => act(async () => release());
}

beforeEach(() => alert.mockClear());

describe("Leaving while a write is still running", () => {
  it("stays on the product when a save from the calculator finishes", async () => {
    const store = await seeded();
    const release = holdWrite(store, "update");
    const update = jest.mocked(store.repository.update);
    await renderApp(store.repository, "/", CalculatorScreen);
    await openProduct("Basmati Rice");
    await press("Edit");
    await fireEvent.changeText(
      await screen.findByLabelText("Product name"),
      "White Rice",
    );
    await press("Save product");
    expect(update).toHaveBeenCalledTimes(1);

    await goBack();
    await release();

    expect(screen).toHavePathname("/product/id-1");
    expect((await store.repository.get("id-1"))?.name).toBe("White Rice");
  });

  it("stays on the product when a delete from the calculator finishes", async () => {
    const store = await seeded();
    const release = holdWrite(store, "delete");
    await renderApp(store.repository, "/", CalculatorScreen);
    await openProduct("Basmati Rice");
    await press("Edit");
    await screen.findByLabelText("Save product");
    await press("Delete");
    await confirmDeletion();

    await goBack();
    await release();

    expect(screen).toHavePathname("/product/id-1");
    expect(await store.repository.get("id-1")).toBeNull();
  });

  it("stays on the next product when a delete from product detail finishes", async () => {
    const store = await seeded();
    const release = holdWrite(store, "delete");
    await renderApp(store.repository);
    await openProduct("Basmati Rice");
    await press("Delete");
    await confirmDeletion();

    // Back alone lands on the list, where a stray dismiss would not show.
    await goBack();
    await openProduct("Brown Beans");
    await release();

    expect(screen).toHavePathname("/product/id-2");
    expect(await store.repository.get("id-1")).toBeNull();
  });
});
