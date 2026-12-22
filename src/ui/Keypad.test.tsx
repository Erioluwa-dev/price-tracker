import { fireEvent, render, screen } from "@testing-library/react-native";

import { haptics } from "./haptics";
import { Keypad } from "./Keypad";

jest.mock("./haptics");

async function setup(leftKey: "000" | ".") {
  const onKey = jest.fn();
  const onDelete = jest.fn();
  await render(<Keypad leftKey={leftKey} onKey={onKey} onDelete={onDelete} />);
  return { onKey, onDelete };
}

test("reports each digit and the extra key as text", async () => {
  const { onKey, onDelete } = await setup("000");

  for (const digit of "1234567890") await fireEvent.press(screen.getByText(digit));
  await fireEvent.press(screen.getByText("000"));

  expect(onKey.mock.calls.flat()).toEqual([..."1234567890", "000"]);
  expect(onDelete).not.toHaveBeenCalled();
  expect(haptics.tap).toHaveBeenCalledTimes(11);
});

test("offers a decimal point for percentages", async () => {
  const { onKey } = await setup(".");

  await fireEvent.press(screen.getByLabelText("Decimal point"));

  expect(onKey).toHaveBeenCalledWith(".");
});

test("names the delete key", async () => {
  const { onKey, onDelete } = await setup("000");

  await fireEvent.press(screen.getByLabelText("Delete digit"));

  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(onKey).not.toHaveBeenCalled();
});
