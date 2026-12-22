import { fireEvent, render, screen } from "@testing-library/react-native";

import { AppProviders } from "../ui/AppProviders";
import { DeleteSheet } from "./DeleteSheet";

async function show(props: { busy?: boolean; failure?: string } = {}) {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  await render(
    <DeleteSheet
      name="Basmati Rice"
      visible
      onClose={onClose}
      onConfirm={onConfirm}
      {...props}
    />,
    { wrapper: AppProviders },
  );
  return { onClose, onConfirm };
}

describe("Delete panel", () => {
  it("names the product and warns that it cannot be undone", async () => {
    await show();

    expect(screen.getByText("Delete Basmati Rice?")).toBeTruthy();
    expect(screen.getByText("You can’t undo this.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows nothing while closed", async () => {
    await render(
      <DeleteSheet
        name="Basmati Rice"
        visible={false}
        onClose={jest.fn()}
        onConfirm={jest.fn()}
      />,
      { wrapper: AppProviders },
    );

    expect(screen.queryByLabelText("Delete product")).toBeNull();
  });

  it("closes from Keep and from the backdrop without deleting", async () => {
    const { onClose, onConfirm } = await show();

    await fireEvent.press(screen.getByLabelText("Keep"));
    await fireEvent.press(screen.getByLabelText("Close panel"));

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms from Delete", async () => {
    const { onConfirm } = await show();

    await fireEvent.press(screen.getByLabelText("Delete product"));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("cannot be closed or pressed while busy", async () => {
    const { onClose, onConfirm } = await show({ busy: true });

    expect(screen.getByLabelText("Keep")).toBeDisabled();
    expect(screen.getByLabelText("Delete product")).toBeDisabled();
    await fireEvent.press(screen.getByLabelText("Keep"));
    await fireEvent.press(screen.getByLabelText("Delete product"));
    await fireEvent.press(screen.getByLabelText("Close panel"));

    expect(onClose).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Delete product")).toBeTruthy();
  });

  it("shows a failure inside the panel", async () => {
    await show({ failure: "Could not delete this product. Try again." });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not delete this product. Try again.",
    );
  });
});
