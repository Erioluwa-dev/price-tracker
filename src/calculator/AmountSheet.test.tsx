import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState, type ComponentProps } from "react";

import { AppProviders } from "../ui/AppProviders";
import { AmountSheet } from "./AmountSheet";

jest.mock("../ui/haptics");

type Props = Partial<ComponentProps<typeof AmountSheet>>;

function Harness({ value: initial = "", onChange, ...props }: Props) {
  const [value, setValue] = useState(initial);
  return (
    <AmountSheet
      visible
      onClose={jest.fn()}
      title="Cost price"
      inputLabel="Cost price per item (₦)"
      kind="naira"
      {...props}
      value={value}
      onChange={(text) => {
        setValue(text);
        onChange?.(text);
      }}
    />
  );
}

const open = (props: Props = {}) => render(<Harness {...props} />, { wrapper: AppProviders });
const input = () => screen.getByLabelText("Cost price per item (₦)");
const key = (text: string) => fireEvent.press(screen.getByText(text));

test("keypad presses group digits and delete takes one back", async () => {
  await open();
  await key("1");
  await key("8");
  await key("000");
  expect(input().props.value).toBe("18,000");

  await fireEvent.press(screen.getByLabelText("Delete digit"));
  expect(input().props.value).toBe("1,800");
});

test("typing and pasting reach the same onChange, and the keyboard stays down", async () => {
  const onChange = jest.fn();
  await open({ onChange });
  expect(input().props.showSoftInputOnFocus).toBe(false);

  await fireEvent.changeText(input(), "25000");
  expect(onChange).toHaveBeenLastCalledWith("25,000");
});

test("invalid pasted text is passed on, with the error under it", async () => {
  const onChange = jest.fn();
  await open({ onChange, error: "Enter an amount such as 1,500" });

  await fireEvent.changeText(input(), "12x");

  expect(onChange).toHaveBeenLastCalledWith("12x");
  expect(input().props.value).toBe("12x");
  expect(screen.getByRole("alert")).toHaveTextContent("Enter an amount such as 1,500");
});

test("percentages get a decimal point and a unit switch", async () => {
  const onSelect = jest.fn();
  await open({
    kind: "percent",
    hint: "That is a high markup",
    units: { label: "Discount type", selected: "percent", onSelect },
  });
  await key("7");
  await fireEvent.press(screen.getByLabelText("Decimal point"));
  await key("5");
  expect(input().props.value).toBe("7.5");
  expect(screen.getByText("That is a high markup")).toBeOnTheScreen();

  await fireEvent.press(screen.getByLabelText("Discount type: ₦"));
  expect(onSelect).toHaveBeenCalledWith("fixed");
});

test("Done closes even while there is an error", async () => {
  const onClose = jest.fn();
  await open({ onClose, error: "Enter the cost price" });

  await fireEvent.press(screen.getByLabelText("Done"));

  expect(onClose).toHaveBeenCalledTimes(1);
});
