import { Button as HeroButton } from "heroui-native/button";
import { Typography } from "heroui-native/text";
import { View } from "react-native";

import { Button } from "../ui/Button";
import { haptics } from "../ui/haptics";
import { Sheet } from "../ui/Sheet";

interface DeleteSheetProps {
  name: string;
  visible: boolean;
  /** The delete is running: the panel stays and nothing in it can be pressed. */
  busy?: boolean;
  failure?: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteSheet({
  name,
  visible,
  busy = false,
  failure = null,
  onClose,
  onConfirm,
}: DeleteSheetProps) {
  return (
    // The panel comes back after a swipe or backdrop press while the owner keeps it open.
    <Sheet visible={visible} onClose={busy ? () => undefined : onClose}>
      <View className="px-1.5 pt-1.5">
        <Typography
          accessibilityRole="header"
          className="text-[22px] leading-[26px] font-semibold text-foreground"
        >
          {`Delete ${name}?`}
        </Typography>
        <Typography className="pt-2 text-[17px] font-normal text-muted">
          You can’t undo this.
        </Typography>
        {failure === null ? null : (
          <Typography
            accessibilityRole="alert"
            className="pt-3 text-[15px] font-medium text-danger"
          >
            {failure}
          </Typography>
        )}
      </View>
      <View className="flex-row gap-2.5 pt-[22px]">
        <Button
          label="Keep"
          variant="secondary"
          className="flex-1"
          disabled={busy}
          onPress={onClose}
        />
        {/* Ours takes one label; this one reads "Delete product" and shows "Delete". */}
        <HeroButton
          variant="danger"
          feedbackVariant="scale"
          animation={{ scale: { value: 0.965 } }}
          className="h-14 flex-1 rounded-full bg-danger-fill px-6"
          isDisabled={busy}
          accessibilityLabel="Delete product"
          accessibilityState={{ disabled: busy }}
          onPress={() => {
            haptics.tap();
            onConfirm();
          }}
        >
          <HeroButton.Label className="text-[17px] font-semibold text-on-danger-fill">
            Delete
          </HeroButton.Label>
        </HeroButton>
      </View>
    </Sheet>
  );
}
