import { render, screen } from "@testing-library/react-native";

import { RollingAmount } from "./RollingAmount";

const amount = (text: string) => screen.getByText(text, { includeHiddenElements: true });

test("reads as one element labelled with the naira amount", async () => {
  await render(<RollingAmount kobo={2530000} size={66} />);

  expect(screen.getByLabelText("₦25,300")).toBeOnTheScreen();
  expect(screen.getAllByLabelText(/₦/)).toHaveLength(1);
  expect(amount("₦25,300")).toBeOnTheScreen();
});

test("shows kobo only when there is some", async () => {
  await render(<RollingAmount kobo={125050} size={60} />);

  expect(amount("₦1,250.50")).toBeOnTheScreen();
});

test("keeps the sign of a negative amount", async () => {
  await render(<RollingAmount kobo={-50000} size={60} />);

  expect(screen.getByLabelText("-₦500")).toBeOnTheScreen();
  expect(amount("-₦500")).toBeOnTheScreen();
});

test("shrinks an amount too long for the screen", async () => {
  await render(<RollingAmount kobo={12345678900} size={200} />);

  const [style] = [amount("₦123,456,789").props.style].flat();
  expect(style.fontSize).toBeLessThan(200);
});
