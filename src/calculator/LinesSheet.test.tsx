import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState, type ComponentProps } from "react";

import { AppProviders } from "../ui/AppProviders";
import type { DraftLine } from "./draft";
import { LinesSheet } from "./LinesSheet";

jest.mock("../ui/haptics");

type Props = Partial<ComponentProps<typeof LinesSheet>>;

function Harness({ lines: initial, batch, onClose = jest.fn(), ...props }: Props) {
  const [lines, setLines] = useState<DraftLine[]>(
    initial ?? [{ id: "a", label: "Transportation", amount: "6,000" }],
  );
  const [count, setCount] = useState(batch?.value ?? "1");
  return (
    <LinesSheet
      visible
      onClose={onClose}
      list="logistics"
      errors={{}}
      eachKobo={null}
      {...props}
      lines={lines}
      onChange={setLines}
      onAdd={(label) =>
        setLines((current) => [...current, { id: `new-${current.length}`, label, amount: "" }])
      }
      batch={props.list === "otherCosts" ? undefined : { ...batch, value: count, onChange: setCount }}
    />
  );
}

const open = (props: Props = {}) => render(<Harness {...props} />, { wrapper: AppProviders });
const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
// The amount panel is on top, so its Done comes last.
const done = () => {
  const buttons = screen.getAllByLabelText("Done");
  return fireEvent.press(buttons[buttons.length - 1]);
};
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

test("adds, renames and removes lines, keeping the total", async () => {
  await open();
  await press("Add custom logistics line");
  await type("Logistics line 2 name", "Porter");
  await press("Logistics line 2 amount: ₦0");
  await type("Logistics line 2 amount", "700");
  expect(screen.getByLabelText("Logistics total: ₦6,700")).toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics line 2 name").props.value).toBe("Porter");

  await press("Remove logistics line 2");
  expect(screen.queryByLabelText("Logistics line 2 name")).not.toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics total: ₦6,000")).toBeOnTheScreen();
});

test("a suggestion is offered until it is used", async () => {
  await open();
  await press("Add Storage");
  expect(screen.queryByLabelText("Add Storage")).not.toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics line 2 name").props.value).toBe("Storage");

  await press("Remove logistics line 2");
  expect(screen.getByLabelText("Add Storage")).toBeOnTheScreen();
});

test("closing the amount panel returns to the lines, without closing them", async () => {
  const onClose = jest.fn();
  await open({ onClose });
  await press("Logistics line 1 amount: ₦6,000");
  expect(screen.getByLabelText("Logistics line 1 amount")).toBeOnTheScreen();

  const backdrops = screen.getAllByLabelText("Close panel");
  await fireEvent.press(backdrops[backdrops.length - 1]);
  expect(screen.queryByLabelText("Logistics line 1 amount")).not.toBeOnTheScreen();

  await press("Logistics line 1 amount: ₦6,000");
  await done();
  expect(screen.queryByLabelText("Logistics line 1 amount")).not.toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics line 1 name")).toBeOnTheScreen();
  expect(onClose).not.toHaveBeenCalled();
});

test("steps the batch, never below one, and takes a typed count", async () => {
  await open();
  expect(screen.getByLabelText("Fewer items in batch")).toBeDisabled();
  await press("More items in batch");
  expect(screen.getByLabelText("Items in batch: 2")).toBeOnTheScreen();
  await press("Fewer items in batch");
  expect(screen.getByLabelText("Items in batch: 1")).toBeOnTheScreen();

  await press("Items in batch: 1");
  await type("Items in batch", "25");
  await done();
  expect(screen.getByLabelText("Items in batch: 25")).toBeOnTheScreen();
});

test("shows line and batch errors where they belong", async () => {
  await open({
    lines: [{ id: "a", label: "", amount: "12x" }],
    errors: { a: { label: "Give this line a name", amount: "Enter an amount such as 1,500" } },
    batch: { value: "0", error: "At least 1", onChange: jest.fn() },
  });

  expect(screen.getByText("Give this line a name")).toBeOnTheScreen();
  expect(screen.getByText("Enter an amount such as 1,500")).toBeOnTheScreen();
  expect(screen.getByText("At least 1")).toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics line 1 amount: 12x")).toBeOnTheScreen();
  expect(screen.getByLabelText("Logistics total: ₦0")).toBeOnTheScreen();
});

test("the closing button says the cost per item when it is known", async () => {
  const onClose = jest.fn();
  await open({ eachKobo: 150000, onClose });
  await press("Done, ₦1,500 each");
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("other costs have their own labels and no batch", async () => {
  await open({ list: "otherCosts", lines: [] });
  await press("Add cost line");
  expect(screen.getByLabelText("Other cost line 1 name")).toBeOnTheScreen();
  expect(screen.getByLabelText("Other costs total: ₦0")).toBeOnTheScreen();
  expect(screen.queryByLabelText("More items in batch")).not.toBeOnTheScreen();
  expect(screen.getByLabelText("Done")).toBeOnTheScreen();
});
