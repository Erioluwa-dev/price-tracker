import * as Haptics from "expo-haptics";

// Feedback is decoration: a phone that cannot give it must not break the tap.
async function run(effect: () => Promise<void>): Promise<void> {
  try {
    await effect();
  } catch (error) {
    console.warn("Haptic feedback failed", error);
  }
}

export const haptics = {
  tap: () => void run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => void run(() => Haptics.selectionAsync()),
  success: () =>
    void run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    ),
  warn: () =>
    void run(() =>
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
    ),
};
