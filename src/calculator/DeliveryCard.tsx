import { Switch } from "heroui-native/switch";
import { Typography } from "heroui-native/text";
import { View } from "react-native";

import { haptics } from "../ui/haptics";
import { Card, Row } from "./Row";

interface DeliveryCardProps {
  enabled: boolean;
  fee: string;
  error?: string;
  onToggle: (enabled: boolean) => void;
  onOpen: () => void;
}

export function DeliveryCard({ enabled, fee, error, onToggle, onOpen }: DeliveryCardProps) {
  return (
    <Card>
      <View className="min-h-[54px] flex-row items-center justify-between gap-3">
        <Typography className="shrink text-[17px] font-normal text-foreground">
          Charge for delivery
        </Typography>
        <Switch
          accessibilityLabel="Charge for delivery"
          // Drawn shorter than a 44pt target.
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          isSelected={enabled}
          onSelectedChange={(next) => {
            haptics.select();
            onToggle(next);
          }}
        />
      </View>
      {enabled ? <Row label="Delivery fee" value={fee} error={error} onPress={onOpen} /> : null}
    </Card>
  );
}
