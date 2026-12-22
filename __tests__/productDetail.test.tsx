import { act, fireEvent, screen } from "expo-router/testing-library";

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

const press = async (label: string) =>
  fireEvent.press(await screen.findByLabelText(label));

/** Keeps the next delete from finishing until the returned function is called. */
function holdDelete({ repository }: ReturnType<typeof testRepository>) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const remove = repository.delete.bind(repository);
  const spy = jest
    .spyOn(repository, "delete")
    .mockImplementationOnce(async (id) => {
      await gate;
      return remove(id);
    });
  return { spy, release: () => act(async () => release()) };
}

describe("Product detail", () => {
  it("shows every line and the totals of the worked example", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await screen.findByText("Basmati Rice");

    for (const line of [
      "₦14,650",
      "Cost price: ₦10,000",
      "Logistics per item: ₦1,500",
      "Packaging: ₦500",
      "Caution: ₦500",
      "Base cost: ₦12,500",
      "Your profit: ₦2,150",
      "Price: ₦14,650",
      "Delivery: ₦2,000",
      "Customer pays: ₦16,650",
    ]) {
      expect(screen.getByLabelText(line)).toBeTruthy();
    }
    expect(
      screen.getByText("Transportation ₦2,000 + Loading ₦1,000, shared by 2"),
    ).toBeTruthy();
    expect(screen.getByText("Your profit, 14.7% margin")).toBeTruthy();
    expect(screen.getByText("You make ₦2,150 on each one")).toBeTruthy();
    expect(screen.getByText("Updated 1 Dec 2026")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("switches the price, the line and the breakdown to the full price", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    expect(
      await screen.findByLabelText("Which price: 10% off"),
    ).toBeSelected();

    await press("Which price: Full price");

    expect(screen.getByLabelText("Which price: Full price")).toBeSelected();
    expect(screen.getByLabelText("₦16,250")).toBeTruthy();
    expect(screen.getByText("You make ₦3,750 on each one")).toBeTruthy();
    expect(screen.getByLabelText("Price: ₦16,250")).toBeTruthy();
    expect(screen.getByLabelText("Customer pays: ₦18,250")).toBeTruthy();
    expect(screen.getByText("Your profit, 23.1% margin")).toBeTruthy();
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

    expect(screen.getByLabelText("Caution: ₦700")).toBeTruthy();
    expect(screen.queryByLabelText(/^Which price/)).toBeNull();
    expect(screen.queryByLabelText(/^Logistics/)).toBeNull();
    expect(screen.queryByLabelText(/^Delivery/)).toBeNull();
    expect(screen.queryByLabelText(/^Customer pays/)).toBeNull();
  });

  it("warns when the discount price is below break-even", async () => {
    const { repository } = await seeded({
      ...workedExample,
      discount: { type: "fixed", amountKobo: 500_000 },
    });
    await renderApp(repository, "/product/id-1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "You lose ₦1,250 on each one",
    );
    expect(screen.getByLabelText("Which price: ₦5,000 off")).toBeTruthy();
    expect(screen.getByLabelText("Your loss: -₦1,250")).toBeTruthy();

    await press("Which price: Full price");

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("goes back to the list from a product opened by link", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");

    await press("Back");

    expect(screen).toHavePathname("/");
  });

  it("opens the share panel from Share price and closes it again", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await screen.findByText("Basmati Rice");
    expect(screen.queryByTestId("share-card")).toBeNull();

    await press("Share price");
    expect(screen.getByTestId("share-card")).toBeTruthy();

    await press("Close panel");
    expect(screen.queryByTestId("share-card")).toBeNull();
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

    await press("Delete");
    expect(screen.getByText("Delete Basmati Rice?")).toBeTruthy();
    await press("Keep");

    expect(screen.queryByText("Delete Basmati Rice?")).toBeNull();
    expect(await repository.get("id-1")).not.toBeNull();
    expect(screen.getByText("Basmati Rice")).toBeTruthy();
  });

  it("deletes on confirmation and returns to the list", async () => {
    const { repository } = await seeded();
    await renderApp(repository);
    await fireEvent.press(await screen.findByText("Basmati Rice"));
    await press("Delete");

    await press("Delete product");

    expect(
      await screen.findByText("Price your first product"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
    expect(await repository.get("id-1")).toBeNull();
  });

  it("returns to the list after deleting a product opened by link", async () => {
    const { repository } = await seeded();
    await renderApp(repository, "/product/id-1");
    await press("Delete");

    await press("Delete product");

    expect(
      await screen.findByText("Price your first product"),
    ).toBeTruthy();
    expect(screen).toHavePathname("/");
  });

  it("holds the panel open and deletes once while the delete runs", async () => {
    const store = await seeded();
    const { spy, release } = holdDelete(store);
    await renderApp(store.repository, "/product/id-1");
    await press("Delete");

    await press("Delete product");
    await press("Delete product");
    await press("Close panel");

    expect(spy).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Delete product")).toBeDisabled();
    expect(screen.getByLabelText("Keep")).toBeDisabled();
    expect(screen.getByLabelText("Edit")).toBeDisabled();
    expect(screen.getByLabelText("Delete")).toBeDisabled();
    await release();
    expect(screen).toHavePathname("/");
  });

  it("stays on the next product when a delete finishes after leaving", async () => {
    const store = await seeded();
    await store.repository.create("Brown Beans", workedExample);
    const { release } = holdDelete(store);
    await renderApp(store.repository);
    await fireEvent.press(await screen.findByText("Basmati Rice"));
    await press("Delete");
    await press("Delete product");

    // Back alone lands on the list, where a stray dismiss would not show.
    await goBack();
    await fireEvent.press(await screen.findByText("Brown Beans"));
    await release();

    expect(screen).toHavePathname("/product/id-2");
    expect(await store.repository.get("id-1")).toBeNull();
  });

  it("shows an error in the panel and stays when deleting fails", async () => {
    const { repository } = await seeded();
    jest
      .spyOn(repository, "delete")
      .mockRejectedValueOnce(new Error("disk error"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await renderApp(repository, "/product/id-1");
    await press("Delete");

    await press("Delete product");

    expect(
      await screen.findByText("Could not delete this product. Try again."),
    ).toBeTruthy();
    expect(screen).toHavePathname("/product/id-1");
    expect(screen.getByLabelText("Delete product")).toBeEnabled();
    expect(screen.getByLabelText("Delete")).toBeEnabled();

    await press("Delete product");

    expect(screen).toHavePathname("/");
    expect(await repository.get("id-1")).toBeNull();
    warn.mockRestore();
  });

  it("says when the product does not exist", async () => {
    await renderApp(testRepository().repository, "/product/nope");

    expect(await screen.findByText("Product not found")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Back to products"));
    expect(
      await screen.findByText("Price your first product"),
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
