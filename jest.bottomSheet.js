// Stands in for @gorhom/bottom-sheet, whose own mock always shows its content.
// Content exists only while open; closing calls onDismiss as the library does.
const React = require("react");
const { Pressable, ScrollView, TextInput, View, FlatList } =
  require("react-native");

const Dismiss = React.createContext(() => {});

// Open panels, lowest first. As in the library, one that opens without
// stackBehavior="push" takes the place of the panel under it.
const stack = [];

function BottomSheetModal({
  ref,
  children,
  backdropComponent,
  onDismiss,
  stackBehavior = "switch",
}) {
  const [open, setOpen] = React.useState(false);
  const isOpen = React.useRef(false);
  const onDismissRef = React.useRef(onDismiss);
  React.useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  const dismiss = React.useCallback(() => {
    if (!isOpen.current) return;
    isOpen.current = false;
    stack.splice(stack.indexOf(dismissRef.current), 1);
    setOpen(false);
    onDismissRef.current?.();
  }, []);
  const dismissRef = React.useRef(dismiss);
  // Unmounting closes without onDismiss.
  React.useEffect(
    () => () => {
      const at = stack.indexOf(dismissRef.current);
      if (at !== -1) stack.splice(at, 1);
    },
    [],
  );

  React.useImperativeHandle(
    ref,
    () => ({
      present() {
        if (isOpen.current) return;
        if (stackBehavior !== "push") stack.at(-1)?.();
        stack.push(dismiss);
        isOpen.current = true;
        setOpen(true);
      },
      dismiss,
      close: dismiss,
      forceClose: dismiss,
      expand() {},
      collapse() {},
      snapToIndex() {},
      snapToPosition() {},
    }),
    [dismiss, stackBehavior],
  );

  if (!open) return null;
  return React.createElement(
    Dismiss.Provider,
    { value: dismiss },
    backdropComponent
      ? React.createElement(backdropComponent, {
          animatedIndex: { value: 0 },
          animatedPosition: { value: 0 },
        })
      : null,
    typeof children === "function" ? children({}) : children,
  );
}

function BottomSheetBackdrop({ pressBehavior = "close", onPress }) {
  const dismiss = React.useContext(Dismiss);
  return React.createElement(Pressable, {
    accessibilityRole: "button",
    accessibilityLabel: "Close panel",
    onPress() {
      onPress?.();
      if (pressBehavior !== "none") dismiss();
    },
  });
}

function useBottomSheetModal() {
  const dismiss = React.useContext(Dismiss);
  return { dismiss, dismissAll: dismiss };
}

function useBottomSheet() {
  const close = React.useContext(Dismiss);
  return { close, forceClose: close, expand() {}, collapse() {} };
}

module.exports = {
  __esModule: true,
  default: View,
  BottomSheetModal,
  BottomSheetModalProvider: ({ children }) => children,
  BottomSheetBackdrop,
  BottomSheetView: View,
  BottomSheetScrollView: ScrollView,
  BottomSheetFlatList: FlatList,
  BottomSheetTextInput: TextInput,
  BottomSheetFooter: View,
  BottomSheetHandle: View,
  useBottomSheet,
  useBottomSheetModal,
  useBottomSheetSpringConfigs: (config) => config,
  useBottomSheetTimingConfigs: (config) => config,
};
