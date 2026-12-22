import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetTimingConfigs,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, Platform, Text, View, useWindowDimensions } from "react-native";
import { Easing } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { easing, fonts, spacing, useTheme } from "./theme";

const gap = 8;

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  note?: string;
  clearTop?: number;
  children: ReactNode;
};

export function Sheet({ visible, onClose, title, note, clearTop = 0, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const modal = useRef<BottomSheetModal>(null);
  const shown = useRef(false);
  const wanted = useRef(visible);
  const [dismissals, setDismissals] = useState(0);
  const animationConfigs = useBottomSheetTimingConfigs({
    duration: 500,
    easing: Easing.bezier(...easing),
  });
  // Android's navigation bar would cover a panel that sits 8 from the edge.
  const bottomInset = Platform.OS === "android" ? insets.bottom + gap : gap;

  // `dismissals` brings the panel back if the owner refused to close it (a write is running).
  useEffect(() => {
    wanted.current = visible;
    if (visible && !shown.current) {
      shown.current = true;
      modal.current?.present();
    } else if (!visible && shown.current) {
      modal.current?.dismiss();
    }
  }, [visible, dismissals]);

  // Registered once per opening: the newest handler wins, so a lower panel that
  // re-registered on render would take the back press from the panel above it.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!visible) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      close.current();
      return true;
    });
    return () => back.remove();
  }, [visible]);

  function dismissed() {
    shown.current = false;
    if (wanted.current) onClose();
    setDismissals((count) => count + 1);
  }

  const backdrop = (props: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={1}
      accessibilityLabel="Close panel"
      style={[props.style, { backgroundColor: theme.scrim, top: clearTop }]}
    />
  );

  return (
    <BottomSheetModal
      ref={modal}
      onDismiss={dismissed}
      // The default makes the whole panel one element, hiding its controls from screen readers.
      accessible={false}
      // The default minimises a panel when another opens on top, which reads as a
      // dismissal here and closes both.
      stackBehavior="push"
      detached
      bottomInset={bottomInset}
      style={{ marginHorizontal: gap }}
      backgroundStyle={{
        backgroundColor: theme.sheet,
        borderRadius: 34,
        borderWidth: 1,
        borderColor: theme.line,
      }}
      handleComponent={null}
      backdropComponent={backdrop}
      enableDynamicSizing
      maxDynamicContentSize={height - Math.max(insets.top, clearTop) - bottomInset}
      enablePanDownToClose
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      animationConfigs={animationConfigs}
    >
      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: spacing.md, paddingTop: 22 }}
      >
        <View accessibilityViewIsModal onAccessibilityEscape={onClose}>
          {title ? (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "baseline",
                gap: spacing.md,
                paddingHorizontal: 6,
                paddingBottom: 10,
              }}
            >
              <Text
                accessibilityRole="header"
                style={{ flexShrink: 1, color: theme.text, fontFamily: fonts.semibold, fontSize: 18 }}
              >
                {title}
              </Text>
              {note ? (
                <Text style={{ color: theme.muted, fontFamily: fonts.regular, fontSize: 15 }}>
                  {note}
                </Text>
              ) : null}
            </View>
          ) : null}
          {children}
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
