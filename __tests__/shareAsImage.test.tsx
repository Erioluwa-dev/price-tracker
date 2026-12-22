import { act, fireEvent, screen, within } from "expo-router/testing-library";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";

import { testRepository, workedExample } from "../src/products/fixtures.testHelper";
import { renderApp } from "../src/products/renderApp.testHelper";

jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));
jest.mock("react-native-view-shot", () => ({ captureRef: jest.fn() }));

const available = jest.mocked(Sharing.isAvailableAsync);
const share = jest.mocked(Sharing.shareAsync);
const capture = jest.mocked(captureRef);

const FILE = "file:///tmp/card.png";
const FAILED = "Could not share the image. Try again.";

beforeEach(() => {
  available.mockReset().mockResolvedValue(true);
  share.mockReset().mockResolvedValue(undefined);
  capture.mockReset().mockResolvedValue(FILE);
});

afterEach(() => jest.restoreAllMocks());

async function openProduct() {
  const { repository } = testRepository();
  await repository.create("Basmati Rice", workedExample);
  await renderApp(repository, "/product/id-1");
  await fireEvent.press(await screen.findByLabelText("Share price"));
  return screen.getByLabelText("Share image");
}

describe("Share as image", () => {
  it("previews the card in the share panel", async () => {
    await openProduct();

    const card = screen.getByTestId("share-card");
    expect(within(card).getByLabelText("Discount price: ₦14,650")).toBeTruthy();
    expect(card.props.collapsable).toBe(false);
  });

  it("forgets a failure when the panel is closed", async () => {
    available.mockResolvedValue(false);
    await fireEvent.press(await openProduct());
    await screen.findByRole("alert");

    await fireEvent.press(screen.getByLabelText("Close panel"));
    await fireEvent.press(screen.getByLabelText("Share price"));

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shares the captured PNG", async () => {
    await fireEvent.press(await openProduct());

    expect(capture).toHaveBeenCalledWith(expect.anything(), {
      format: "png",
      result: "tmpfile",
    });
    expect(share).toHaveBeenCalledWith(FILE, {
      mimeType: "image/png",
      UTI: "public.png",
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("Share image")).toBeEnabled();
  });

  it("says when sharing is not available", async () => {
    available.mockResolvedValue(false);

    await fireEvent.press(await openProduct());

    expect(
      await screen.findByText("Sharing is not available on this phone."),
    ).toBeTruthy();
    expect(capture).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Share image")).toBeEnabled();
  });

  it("recovers from a failed capture on the next try", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    capture.mockRejectedValueOnce(new Error("no view"));
    const button = await openProduct();

    await fireEvent.press(button);
    expect(await screen.findByText(FAILED)).toBeTruthy();
    expect(share).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText("Share image"));
    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it("is disabled while sharing and shares once on a double tap", async () => {
    let close = () => {};
    share.mockReturnValue(
      new Promise<void>((resolve) => {
        close = resolve;
      }),
    );
    const button = await openProduct();

    await fireEvent.press(button);
    await fireEvent.press(button);

    expect(share).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Share image")).toBeDisabled();

    await act(async () => close());
    expect(screen.getByLabelText("Share image")).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
