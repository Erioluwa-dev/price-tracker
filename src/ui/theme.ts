import { useColorScheme } from "react-native";

// global.css repeats these values for className; keep the two in step.
const dark = {
  background: "#0B0B0B",
  backgroundClear: "rgba(11, 11, 11, 0)",
  backgroundFade: "rgba(11, 11, 11, 0.82)",
  surface: "#181818",
  surfaceStrong: "#2A2A2A",
  text: "#F7F7F5",
  muted: "#9C9C98",
  faint: "#6A6A66",
  line: "#2A2A2A",
  lineStrong: "#3A3A3A",
  sheet: "#1C1C1C",
  selected: "#F7F7F5",
  onSelected: "#0B0B0B",
  primary: "#CC9933",
  onPrimary: "#0B0B0B",
  gold: "#CC9933",
  profit: "#D6A544",
  track: "#3D3D3B",
  danger: "#FF7A6B",
  dangerFill: "#B3261E",
  onDangerFill: "#FFFFFF",
  scrim: "rgba(0, 0, 0, 0.68)",
};

export type Theme = Readonly<Record<keyof typeof dark, string>>;

const light: Theme = {
  background: "#FFFFFF",
  backgroundClear: "rgba(255, 255, 255, 0)",
  backgroundFade: "rgba(255, 255, 255, 0.86)",
  surface: "#F4F4F2",
  surfaceStrong: "#EAEAE7",
  text: "#0B0B0B",
  muted: "#666662",
  faint: "#A3A39E",
  line: "#E8E8E5",
  lineStrong: "#DADAD6",
  sheet: "#FFFFFF",
  selected: "#0B0B0B",
  onSelected: "#FFFFFF",
  primary: "#0B0B0B",
  onPrimary: "#FFFFFF",
  gold: "#CC9933",
  profit: "#7D5C14",
  track: "#DCDCD8",
  danger: "#B3261E",
  dangerFill: "#B3261E",
  onDangerFill: "#FFFFFF",
  scrim: "rgba(0, 0, 0, 0.42)",
};

/** Raw colours, for props that take no className. Unspecified means dark. */
export function useTheme(): Theme {
  return useColorScheme() === "light" ? light : dark;
}

export const fonts = {
  regular: "InterTight_400Regular",
  medium: "InterTight_500Medium",
  semibold: "InterTight_600SemiBold",
} as const;

/** Control points for `Easing.bezier(...easing)`. */
export const easing = [0.32, 0.72, 0, 1] as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const minTouchTarget = 44;

// The palette of the screens not yet redrawn.
export const colors = {
  background: "#F7F7F5",
  surface: "#FFFFFF",
  text: "#1C1C1A",
  muted: "#5F5F5A",
  border: "#D6D6D0",
  primary: "#0B6B4F",
  onPrimary: "#FFFFFF",
  danger: "#B3261E",
} as const;
