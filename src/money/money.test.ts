import { formatNaira, parseNaira } from "./index";

describe("parseNaira", () => {
  it.each([
    ["16250", 1625000],
    ["16,250", 1625000],
    ["₦16,250", 1625000],
    [" 16,250.50 ", 1625050],
    ["₦ 16,250", 1625000],
    ["0", 0],
    ["0.05", 5],
    ["10.5", 1050],
    ["1,000,000", 100000000],
    ["19.99", 1999],
  ])("parses %j as %d kobo", (text, kobo) => {
    expect(parseNaira(text)).toBe(kobo);
  });

  it.each([
    [""],
    ["   "],
    ["abc"],
    ["₦"],
    ["-5"],
    ["-₦5"],
    ["1.234"],
    ["12.5.1"],
    ["1,2,3"],
    ["12abc"],
    ["1e5"],
    ["."],
    ["5."],
  ])("returns null for %j", (text) => {
    expect(parseNaira(text)).toBeNull();
  });
});

describe("formatNaira", () => {
  it.each([
    [0, "₦0"],
    [1625000, "₦16,250"],
    [1625050, "₦16,250.50"],
    [5, "₦0.05"],
    [1050, "₦10.50"],
    [100000000, "₦1,000,000"],
    [99, "₦0.99"],
    [100, "₦1"],
    [1999, "₦19.99"],
    [-1625000, "-₦16,250"],
  ])("formats %d kobo as %s", (kobo, text) => {
    expect(formatNaira(kobo)).toBe(text);
  });

  it("round-trips parsed amounts without drift", () => {
    for (const text of ["0.1", "0.2", "1.15", "4.35", "16,250.50"]) {
      const kobo = parseNaira(text);
      expect(kobo).not.toBeNull();
      expect(parseNaira(formatNaira(kobo as number))).toBe(kobo);
    }
  });
});
