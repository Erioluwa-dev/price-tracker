import { fireEvent, render, screen } from "@testing-library/react-native";

import { haptics } from "./haptics";
import { AppProviders } from "./AppProviders";
import { PercentSlider } from "./PercentSlider";

jest.mock("./haptics");

async function setup(value: number, mark?: number) {
  const onChange = jest.fn();
  await render(
    <PercentSlider
      label="Discount"
      value={value}
      min={0}
      max={50}
      step={1}
      mark={mark}
      valueText={`${value}%`}
      onChange={onChange}
    />,
    { wrapper: AppProviders },
  );
  return onChange;
}

const act = (actionName: string) =>
  fireEvent(screen.getByLabelText("Discount"), "accessibilityAction", {
    nativeEvent: { actionName },
  });

beforeEach(() => jest.clearAllMocks());

test("is adjustable by a screen reader in steps, with a haptic", async () => {
  const onChange = await setup(10);

  expect(screen.getByLabelText("Discount")).toHaveAccessibilityValue({ now: 10, text: "10%" });
  await act("increment");
  await act("decrement");

  expect(onChange.mock.calls).toEqual([[11], [9]]);
  expect(haptics.select).toHaveBeenCalledTimes(2);
});

test("does not move past its ends", async () => {
  const onChange = await setup(50);

  await act("increment");

  expect(onChange).not.toHaveBeenCalled();
  expect(haptics.select).not.toHaveBeenCalled();
});

test("marks break-even only when it is on the track", async () => {
  await setup(10, 20);
  expect(screen.getByTestId("break-even-mark")).toHaveStyle({ start: "40%" });

  await screen.unmount();
  await setup(10, -1);
  expect(screen.queryByTestId("break-even-mark")).not.toBeOnTheScreen();
});
