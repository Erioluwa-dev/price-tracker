import * as Sharing from "expo-sharing";
import { Typography } from "heroui-native/text";
import { type ComponentRef, useRef, useState } from "react";
import { View } from "react-native";
import { captureRef } from "react-native-view-shot";

import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import { ShareCard } from "./ShareCard";
import type { ShareCardProps } from "./toShareCardProps";

/** The preview of the customer image and the button that sends it. */
export function ShareSheet({
  visible,
  onClose,
  ...card
}: ShareCardProps & { visible: boolean; onClose: () => void }) {
  const captured = useRef<ComponentRef<typeof View>>(null);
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
        const file = await captureRef(captured, {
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
    <Sheet
      visible={visible}
      onClose={() => {
        // An old failure should not greet the next opening.
        setFailure(null);
        onClose();
      }}
    >
      <View className="px-1.5 pt-1 pb-4">
        <Typography
          accessibilityRole="header"
          className="text-lg font-semibold text-foreground"
        >
          Share price
        </Typography>
        <Typography className="pt-[3px] text-[15px] font-normal text-muted">
          Your cost and profit are never shown.
        </Typography>
      </View>
      {/* Corners and border sit outside the captured view, so they stay out of the image. */}
      <View className="overflow-hidden rounded-[22px] border border-line-strong">
        <ShareCard ref={captured} {...card} />
      </View>
      {failure === null ? null : (
        <Typography
          accessibilityRole="alert"
          className="pt-3 text-center text-[15px] font-medium text-danger"
        >
          {failure}
        </Typography>
      )}
      <View className="pt-4">
        <Button
          label="Share image"
          disabled={sharing}
          onPress={() => void share()}
        />
      </View>
    </Sheet>
  );
}
