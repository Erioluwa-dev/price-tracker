import { fireEvent, render, screen } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { Text } from "react-native";

import RootLayout from "../app/_layout";
import ProductDetailScreen from "../app/product/[id]";

import { openDeviceProductRepository } from "../src/storage/openDeviceDatabase";
import {
  RepositoryProvider,
  useProductRepository,
} from "../src/storage/RepositoryProvider";
import { AppProviders } from "../src/ui/AppProviders";
import { testRepository, workedExample } from "../src/products/fixtures.testHelper";

jest.mock("../src/storage/openDeviceDatabase", () => ({
  openDeviceProductRepository: jest.fn(),
}));

const open = jest.mocked(openDeviceProductRepository);

function Names() {
  const repository = useProductRepository();
  return <Text>{repository ? "repository ready" : "missing"}</Text>;
}

type DeviceRepository = Awaited<ReturnType<typeof openDeviceProductRepository>>;

async function deviceRepository() {
  const { repository } = testRepository();
  await repository.create("Rice", workedExample);
  return repository as unknown as DeviceRepository;
}

describe("RepositoryProvider", () => {
  beforeEach(() => open.mockReset());

  it("uses a given repository without opening the device one", async () => {
    await render(
      <RepositoryProvider repository={testRepository().repository}>
        <Names />
      </RepositoryProvider>,
    );

    expect(screen.getByText("repository ready")).toBeTruthy();
    expect(open).not.toHaveBeenCalled();
  });

  it("shows loading while the device repository opens", async () => {
    open.mockReturnValue(new Promise(() => undefined));

    await render(
      <AppProviders>
        <RepositoryProvider>
          <Names />
        </RepositoryProvider>
      </AppProviders>,
    );

    expect(screen.getByLabelText("Loading")).toBeTruthy();
    expect(screen.queryByText("repository ready")).toBeNull();
  });

  it("shows an error and opens again on Retry", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    open
      .mockRejectedValueOnce(new Error("locked"))
      .mockResolvedValueOnce(await deviceRepository());
    await render(
      <AppProviders>
        <RepositoryProvider>
          <Names />
        </RepositoryProvider>
      </AppProviders>,
    );
    expect(
      await screen.findByText("Could not open your saved products"),
    ).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Retry"));

    expect(await screen.findByText("repository ready")).toBeTruthy();
    expect(open).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it("is mounted by the root layout, and a link survives the wait", async () => {
    open.mockResolvedValue(await deviceRepository());

    await renderRouter(
      { _layout: RootLayout, "product/[id]": ProductDetailScreen },
      { initialUrl: "/product/id-1" },
    );

    expect(await screen.findByText("Rice")).toBeTruthy();
    expect(screen).toHavePathname("/product/id-1");
  });

  it("refuses to be used outside the provider", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(render(<Names />)).rejects.toThrow("RepositoryProvider");
    error.mockRestore();
  });
});
