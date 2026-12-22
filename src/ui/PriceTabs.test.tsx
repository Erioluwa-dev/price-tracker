import { fireEvent, render, screen } from "@testing-library/react-native";

import { AppProviders } from "./AppProviders";
import { PriceTabs } from "./PriceTabs";

const options = [
  { value: "discount", text: "10% off" },
  { value: "full", text: "Full price" },
] as const;

async function setup(compact?: boolean) {
  const onSelect = jest.fn();
  await render(
    <PriceTabs
      label="Which price"
      options={options}
      selected="discount"
      onSelect={onSelect}
      compact={compact}
    />,
    { wrapper: AppProviders },
  );
  return onSelect;
}

test("names every option after the group and marks the selected one", async () => {
  await setup();

  expect(screen.getByLabelText("Which price: 10% off")).toBeSelected();
  expect(screen.getByLabelText("Which price: Full price")).not.toBeSelected();
});

test("reports a new choice, and nothing when the choice is already made", async () => {
  const onSelect = await setup(true);

  await fireEvent.press(screen.getByLabelText("Which price: 10% off"));
  expect(onSelect).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByLabelText("Which price: Full price"));
  expect(onSelect).toHaveBeenCalledWith("full");
});
