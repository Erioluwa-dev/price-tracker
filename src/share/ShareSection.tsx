import * as Sharing from "expo-sharing";
import { type ComponentRef, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { Button } from "../products/Button";
import { colors, spacing } from "../ui/theme";
import { ShareCard } from "./ShareCard";
import type { ShareCardProps } from "./toShareCardProps";

/** The preview of the customer image and the button that sends it. */
export function ShareSection(props: ShareCardProps) {
  const card = useRef<ComponentRef<typeof View>>(null);
  // A ref, because a second tap can land before the disabled state renders.
  const busy = useRef(false);
  const [sharing, setSharing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const share = async () => {
    if (busy.current) return;
    busy.current = true;
    setSharing(true);
    setFailure(null);
    try {
      if (await Sharing.isAvailableAsync()) {
        const file = await captureRef(card, {
          format: "png",
          result: "tmpfile",
        });
        // Resolves when the sheet closes, whether or not anything was sent.
        await Sharing.shareAsync(file, {
          mimeType: "image/png",
          UTI: "public.png",
        });
      } else {
        setFailure("Sharing is not available on this phone.");
      }
    } catch (error) {
      console.warn("Could not share the image", error);
      setFailure("Could not share the image. Try again.");
    } finally {
      busy.current = false;
      setSharing(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.caption}>Customers will see this image</Text>
      <View style={styles.frame}>
        <ShareCard ref={card} {...props} />
      </View>
      {failure !== null && (
        <Text accessibilityRole="alert" style={styles.failure}>
          {failure}
        </Text>
      )}
      <Button
        label="Share as image"
        disabled={sharing}
        onPress={() => void share()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  caption: { color: colors.muted },
  // The border sits outside the captured view, so it stays out of the image.
  frame: { borderWidth: 1, borderColor: colors.border },
  failure: { color: colors.danger, fontSize: 16 },
});
