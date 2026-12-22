import { render, screen } from "@testing-library/react-native";

import { testRepository, workedExample } from "../products/fixtures.testHelper";
import type { PriceInput } from "../pricing";
import { ShareCard } from "./ShareCard";
import { toShareCardProps } from "./toShareCardProps";

async function productWith(input: PriceInput) {
  return testRepository().repository.create("Basmati Rice", input);
}

async function renderCard(input: PriceInput) {
  await render(<ShareCard {...toShareCardProps(await productWith(input))} />);
}

// Every text and prop, accessibility labels included. Styles are left out
// because their keys (marginTop) are not something a customer can read.
const renderedOutput = () =>
  JSON.stringify(screen.toJSON(), (key, value: unknown) =>
    key === "style" ? undefined : value,
  );

describe("Share card", () => {
  it("shows the customer prices and nothing about cost or profit", async () => {
    await renderCard(workedExample);
    const output = renderedOutput();

    for (const shown of ["Basmati Rice", "₦16,250", "₦14,650", "₦2,000"]) {
      expect(output).toContain(shown);
    }
    for (const secret of ["₦10,000", "₦12,500", "₦3,750", "₦2,150"]) {
      expect(output).not.toContain(secret);
    }
    for (const word of ["cost", "profit", "margin", "markup"]) {
      expect(output.toLowerCase()).not.toContain(word);
    }
  });

  it("says which price the customer pays when discounted", async () => {
    await renderCard(workedExample);

    expect(screen.getByLabelText("Usual price: ₦16,250")).toBeTruthy();
    expect(screen.getByLabelText("Discount price: ₦14,650")).toBeTruthy();
  });

  it("shows no loss warning below break-even", async () => {
    await renderCard({
      ...workedExample,
      discount: { type: "fixed", amountKobo: 500_000 },
    });

    expect(screen.getByLabelText("Discount price: ₦11,250")).toBeTruthy();
    expect(renderedOutput().toLowerCase()).not.toMatch(/lose|loss|break-even/);
  });

  it("shows one price when there is no discount", async () => {
    await renderCard({ ...workedExample, discount: { type: "none" } });

    expect(screen.getByLabelText("Price: ₦16,250")).toBeTruthy();
    expect(screen.queryByText(/Usual price/)).toBeNull();
    expect(screen.queryByLabelText(/^Discount price/)).toBeNull();
    expect(screen.queryByText("₦14,650")).toBeNull();
  });

  it("leaves out a discount that does not lower the price", async () => {
    // ₦10 off ₦16,250 rounds back up to ₦16,250.
    await renderCard({
      ...workedExample,
      discount: { type: "fixed", amountKobo: 1_000 },
    });

    expect(screen.getByLabelText("Price: ₦16,250")).toBeTruthy();
    expect(screen.queryByLabelText(/^Discount price/)).toBeNull();
    expect(screen.queryByText(/Usual price/)).toBeNull();
  });

  it("shows nothing about delivery when delivery is off", async () => {
    await renderCard({ ...workedExample, deliveryFeeKobo: null });

    expect(screen.queryByText(/Delivery/)).toBeNull();
    expect(screen.queryByText("₦2,000")).toBeNull();
  });

  it("builds props from customer-facing values only", async () => {
    expect(toShareCardProps(await productWith(workedExample))).toStrictEqual({
      name: "Basmati Rice",
      sellingPriceKobo: 1_625_000,
      discountPriceKobo: 1_465_000,
      deliveryFeeKobo: 200_000,
    });
  });
});
