import { act, fireEvent, screen } from "expo-router/testing-library";

import type { Product } from "../src/storage/types";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

async function seeded() {
  const store = testRepository();
  await store.repository.create("Basmati Rice", workedExample);
  store.setDate(20);
  await store.repository.create("Beans", {
    ...workedExample,
    discount: { type: "none" },
  });
  return store;
}

const router = () =>
  jest.requireActual<typeof import("expo-router")>("expo-router").router;

const search = (text: string) =>
  fireEvent.changeText(
    screen.getByLabelText("Search products by name"),
    text,
  );

describe("Products list", () => {
  it("shows name, selling price, discount price and last updated", async () => {
    const { repository } = await seeded();
    await renderApp(repository);

    expect(
      await screen.findByLabelText(
        "Basmati Rice, selling price ₦16,250, discount price ₦14,650, updated 1 Dec 2026",
      ),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Beans, selling price ₦16,250, updated 20 Dec 2026"),
    ).toBeTruthy();
    expect(screen.getByText("₦14,650")).toBeTruthy();
    // Rice shows the full price struck under the discount; Beans pays it.
    expect(screen.getAllByText("₦16,250")).toHaveLength(2);
    expect(screen.getByText("20 Dec 2026")).toBeTruthy();
    expect(screen.getByText("Products")).toBeTruthy();
  });

  it("opens a product", async () => {
    const { repository } = await seeded();
    await renderApp(repository);

    await fireEvent.press(await screen.findByText("Beans"));

    expect(await screen.findByLabelText("Base cost: ₦12,500")).toBeTruthy();
    expect(screen).toHavePathname("/product/id-2");
  });

  it("goes to the calculator from the add button", async () => {
    const { repository } = await seeded();
    await renderApp(repository);

    await fireEvent.press(await screen.findByLabelText("Add product"));

    expect(await screen.findByText("Calculator stub new")).toBeTruthy();
  });

  it("invites the first product when there are none", async () => {
    await renderApp(testRepository().repository);

    expect(await screen.findByText("Price your first product")).toBeTruthy();
    expect(screen.queryByLabelText("Search products by name")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Add product"));

    expect(await screen.findByText("Calculator stub new")).toBeTruthy();
  });

  it("searches by name", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await screen.findByText("Beans");

    await search("rice");

    expect(await screen.findByText("Basmati Rice")).toBeTruthy();
    expect(screen.queryByText("Beans")).toBeNull();
  });

  it("says when nothing matches, separately from the empty state", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await screen.findByText("Beans");

    await search("yam");

    expect(await screen.findByText("Nothing called “yam”")).toBeTruthy();
    expect(screen.queryByText("Price your first product")).toBeNull();
    expect(screen.getByLabelText("Search products by name")).toBeTruthy();
  });

  it("adds a product from the no-match notice", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await screen.findByText("Beans");
    await search("yam");
    await screen.findByText("Nothing called “yam”");

    // The notice's button and the round one at the foot.
    const [fromNotice, atFoot] = screen.getAllByLabelText("Add product");
    expect(atFoot).toBeTruthy();
    await fireEvent.press(fromNotice);

    expect(await screen.findByText("Calculator stub new")).toBeTruthy();
  });

  it("shows every product again when the search is cleared", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await screen.findByText("Beans");
    await search("rice");

    await fireEvent.press(screen.getByLabelText("Clear search"));

    expect(await screen.findByText("Beans")).toBeTruthy();
  });

  it("ignores a slow older search that finishes last", async () => {
    const { repository } = await seeded();
    const realSearch = repository.search.bind(repository);
    let finishSlow: () => Promise<void> = async () => undefined;
    jest.spyOn(repository, "search").mockImplementation(async (query) => {
      const found: Product[] = await realSearch(query);
      if (query === "bea") {
        await new Promise<void>((resolve) => {
          finishSlow = async () => resolve();
        });
      }
      return found;
    });
    await renderApp(repository);
    await screen.findByText("Beans");

    await search("bea");
    await search("rice");
    await screen.findByText("Basmati Rice");
    await act(() => finishSlow());

    expect(screen.getByText("Basmati Rice")).toBeTruthy();
    expect(screen.queryByText("Beans")).toBeNull();
  });

  it("reloads when the screen is focused again", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await fireEvent.press(await screen.findByText("Beans"));
    await screen.findByLabelText("Edit");

    await repository.delete("id-2");
    await act(() => router().back());

    expect(await screen.findByText("Basmati Rice")).toBeTruthy();
    expect(screen.queryByText("Beans")).toBeNull();
  });

  it("shows a load failure and recovers on Try again", async () => {
    const { repository } = await seeded();
    jest
      .spyOn(repository, "search")
      .mockRejectedValueOnce(new Error("disk error"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await renderApp(repository);

    expect(
      await screen.findByText("Could not load your products"),
    ).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Try again"));

    expect(await screen.findByText("Beans")).toBeTruthy();
    warn.mockRestore();
  });

  it("lights the saved row once, not again on the next focus", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/?saved=id-1");
    await screen.findByText("Beans");

    expect(screen.getByTestId("saved-light")).toBeTruthy();
    expect(screen).toHaveSearchParams({});
    await act(() => jest.advanceTimersByTime(900));
    expect(screen.queryByTestId("saved-light")).toBeNull();

    await fireEvent.press(screen.getByText("Basmati Rice"));
    await screen.findByLabelText("Edit");
    await act(() => router().back());
    await screen.findByText("Beans");

    expect(screen.queryByTestId("saved-light")).toBeNull();
  });

  it("lights the row again for a second save, clearing the search", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await screen.findByText("Beans");
    for (const round of [1, 2]) {
      await search("yam");
      await screen.findByText("Nothing called “yam”");

      await act(() => router().setParams({ saved: "id-1" }));

      expect(await screen.findByText("Basmati Rice")).toBeTruthy();
      expect(screen.getAllByTestId("saved-light")).toHaveLength(1);
      await act(() => jest.advanceTimersByTime(900 * round));
      expect(screen.queryByTestId("saved-light")).toBeNull();
    }
  });
});
