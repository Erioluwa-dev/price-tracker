import { fireEvent, render, screen } from "@testing-library/react-native";

import { AppProviders } from "./AppProviders";
import { Button } from "./Button";

const renderButton = (props: { disabled?: boolean; done?: boolean }) => {
  const onPress = jest.fn();
  return render(
    <AppProviders>
      <Button label="Save product" onPress={onPress} {...props} />
    </AppProviders>,
  ).then(() => onPress);
};

const button = () => screen.getByRole("button", { name: "Save product" });

test("presses once per tap", async () => {
  const onPress = await renderButton({});
  await fireEvent.press(button());
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a disabled button ignores presses and says so", async () => {
  const onPress = await renderButton({ disabled: true });
  await fireEvent.press(button());
  expect(onPress).not.toHaveBeenCalled();
  expect(button()).toBeDisabled();
});

test("a done button drops the words, keeps its name and ignores presses", async () => {
  const onPress = await renderButton({ done: true });
  await fireEvent.press(button());
  expect(onPress).not.toHaveBeenCalled();
  expect(screen.queryByText("Save product")).toBeNull();
  expect(button()).toBeDisabled();
});
