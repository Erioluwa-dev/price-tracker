/* eslint-env jest */
require("react-native-gesture-handler/jestSetup");

jest.mock("react-native-worklets", () =>
  require("react-native-worklets/src/mock"),
);
require("react-native-reanimated").setUpTests();

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

jest.mock("@gorhom/bottom-sheet", () => require("./jest.bottomSheet"));

// No CSS is compiled in Jest, so HeroUI's theme variables are never found.
const warn = console.warn;
console.warn = (message, ...rest) => {
  if (String(message).startsWith("Uniwind - We couldn't find your variable")) {
    return;
  }
  warn(message, ...rest);
};
