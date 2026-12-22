import * as Haptics from "expo-haptics";

import { haptics } from "./haptics";

test.each([
  ["tap", "impactAsync"],
  ["select", "selectionAsync"],
  ["success", "notificationAsync"],
  ["warn", "notificationAsync"],
] as const)("%s warns and never throws when the phone refuses", async (name, method) => {
  const failure = new Error("no vibrator");
  const effect = jest.spyOn(Haptics, method).mockRejectedValue(failure);
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

  expect(() => haptics[name]()).not.toThrow();
  await new Promise(process.nextTick);

  expect(warn).toHaveBeenCalledWith("Haptic feedback failed", failure);
  effect.mockRestore();
  warn.mockRestore();
});
