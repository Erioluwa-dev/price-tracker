import { Alert } from "react-native";

export function confirmProductDelete(name: string, onConfirm: () => void) {
  Alert.alert(
    "Delete product?",
    `“${name}” will be removed from this phone. This cannot be undone.`,
    [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onConfirm },
    ],
  );
}
