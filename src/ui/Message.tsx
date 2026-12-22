import { Typography } from "heroui-native/text";
import type { ReactNode } from "react";
import { View } from "react-native";

/** A centred notice with an optional action, for empty and failed screens. */
export function Message({
  title,
  text,
  children,
}: {
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-2.5 px-7">
      <Typography
        accessibilityRole="header"
        className="text-center text-2xl font-semibold text-foreground"
      >
        {title}
      </Typography>
      {text === undefined ? null : (
        <Typography className="text-center text-[17px] text-muted">
          {text}
        </Typography>
      )}
      {children === undefined ? null : <View className="pt-3">{children}</View>}
    </View>
  );
}
