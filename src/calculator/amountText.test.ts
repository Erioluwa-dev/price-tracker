import { deleteKey, pressKey, typedText, type AmountKind } from "./amountText";

const keys = (kind: AmountKind, ...presses: string[]) =>
  presses.reduce((value, key) => pressKey(value, key, kind), "");

describe("pressKey", () => {
  it("groups naira as digits come in", () => {
    expect(keys("naira", "1", "8", "000")).toBe("18,000");
    expect(keys("naira", "1", "000", "000")).toBe("1,000,000");
  });

  it("does nothing for 000 on an empty or zero amount", () => {
    expect(keys("naira", "000")).toBe("");
    expect(keys("naira", "0", "000")).toBe("0");
  });

  it("replaces a lone zero", () => {
    expect(keys("naira", "0", "5")).toBe("5");
  });

  it("stops at two decimals", () => {
    expect(pressKey("1,500.25", "1", "naira")).toBe("1,500.25");
    expect(pressKey("1.5", "000", "naira")).toBe("1.5");
    expect(keys("percent", "1", "2", ".", "5", "5", "5")).toBe("12.55");
  });

  it("takes one decimal point, on percentages only", () => {
    expect(keys("percent", ".", "5", ".")).toBe("0.5");
    expect(keys("naira", "1", ".")).toBe("1");
    expect(keys("count", "1", ".")).toBe("1");
  });

  it("limits whole digits", () => {
    expect(pressKey("999,999,999,999", "9", "naira")).toBe("999,999,999,999");
    expect(pressKey("9999999", "9", "count")).toBe("9999999");
  });

  it("leaves a count ungrouped", () => {
    expect(keys("count", "1", "000")).toBe("1000");
  });
});

describe("deleteKey", () => {
  it("regroups after removing a digit", () => {
    expect(deleteKey("18,000", "naira")).toBe("1,800");
    expect(deleteKey("", "naira")).toBe("");
    expect(deleteKey("12.5", "percent")).toBe("12.");
  });
});

describe("typedText", () => {
  it("regroups a typed or deleted character", () => {
    expect(typedText("1,500", "1,5000", "naira")).toBe("15,000");
    expect(typedText("15,000", "15,00", "naira")).toBe("1,500");
  });

  it("groups a clean paste", () => {
    expect(typedText("", "₦18000.50", "naira")).toBe("18,000.50");
    expect(typedText("", "1,500", "naira")).toBe("1,500");
  });

  it("passes invalid text on as it is", () => {
    for (const text of ["12x", "1,50", "-200", "1.234,5"]) {
      expect(typedText("", text, "naira")).toBe(text);
    }
    expect(typedText("", "1,500", "percent")).toBe("1,500");
  });
});
