import { router } from "expo-router";
import { act, fireEvent, screen } from "expo-router/testing-library";

import CalculatorScreen from "../app/calculator";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));
const openProduct = async (name: string) =>
  fireEvent.press(await screen.findByText(name));
const goBack = () => act(async () => router.back());

// The editor's own button and the panel's confirm share a label; the panel's is last.
async function confirmDelete() {
  const buttons = screen.getAllByLabelText("Delete product");
  await fireEvent.press(buttons[buttons.length - 1]);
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
    await press("Save changes");
    expect(update).toHaveBeenCalledTimes(1);

    await goBack();
    await release();
    await act(async () => jest.runOnlyPendingTimers());

    expect(screen).toHavePathname("/product/id-1");
    expect((await store.repository.get("id-1"))?.name).toBe("White Rice");
  });

  it("stays on the product when left while the tick shows", async () => {
    const store = await seeded();
    await renderApp(store.repository, "/", CalculatorScreen);
    await openProduct("Basmati Rice");
    await press("Edit");
    await press("Save changes");

    await goBack();
    await act(async () => jest.advanceTimersByTime(1000));

    expect(screen).toHavePathname("/product/id-1");
  });

  it("stays on the product when a delete from the calculator finishes", async () => {
    const store = await seeded();
    const release = holdWrite(store, "delete");
    await renderApp(store.repository, "/", CalculatorScreen);
    await openProduct("Basmati Rice");
    await press("Edit");
    await screen.findByLabelText("Save changes");
    await press("Delete product");
    await confirmDelete();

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
    await press("Delete product");

    // Back alone lands on the list, where a stray dismiss would not show.
    await goBack();
    await openProduct("Brown Beans");
    await release();

    expect(screen).toHavePathname("/product/id-2");
    expect(await store.repository.get("id-1")).toBeNull();
  });
});
