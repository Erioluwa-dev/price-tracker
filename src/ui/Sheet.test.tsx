import { fireEvent, render, screen } from "@testing-library/react-native";
import { BackHandler, Text } from "react-native";

import { AppProviders } from "./AppProviders";
import { Sheet } from "./Sheet";

const sheet = (visible: boolean, onClose: () => void) => (
  <Sheet visible={visible} onClose={onClose} title="Logistics" note="shared by 10">
    <Text>Body</Text>
  </Sheet>
);

test("shows its content only while open", async () => {
  await render(sheet(false, jest.fn()), { wrapper: AppProviders });
  expect(screen.queryByText("Body")).not.toBeOnTheScreen();

  await screen.rerender(sheet(true, jest.fn()));
  expect(screen.getByText("Body")).toBeOnTheScreen();
  expect(screen.getByText("Logistics")).toBeOnTheScreen();
  expect(screen.getByText("shared by 10")).toBeOnTheScreen();

  await screen.rerender(sheet(false, jest.fn()));
  expect(screen.queryByText("Body")).not.toBeOnTheScreen();
});

test("asks to close on a backdrop press, and stays while its owner keeps it open", async () => {
  const onClose = jest.fn();
  await render(sheet(true, onClose), { wrapper: AppProviders });

  await fireEvent.press(screen.getByLabelText("Close panel"));

  expect(onClose).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Body")).toBeOnTheScreen();
});

test("Android back closes the top panel, even after the lower one re-renders", async () => {
  const handlers: (() => unknown)[] = [];
  const listen = jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, handler) => {
    const press = handler as () => unknown;
    handlers.push(press);
    return { remove: () => void handlers.splice(handlers.indexOf(press), 1) };
  });
  const closeLower = jest.fn();
  const closeTop = jest.fn();
  const stack = () => (
    <>
      {sheet(true, () => closeLower())}
      <Sheet visible onClose={closeTop}>
        <Text>Top</Text>
      </Sheet>
    </>
  );
  await render(stack(), { wrapper: AppProviders });
  await screen.rerender(stack());

  expect(handlers.at(-1)?.()).toBe(true);

  expect(closeTop).toHaveBeenCalledTimes(1);
  expect(closeLower).not.toHaveBeenCalled();
  listen.mockRestore();
});
