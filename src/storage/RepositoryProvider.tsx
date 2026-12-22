import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, minTouchTarget, spacing } from "../ui/theme";
import { openDeviceProductRepository } from "./openDeviceDatabase";
import type { ProductRepository } from "./types";

const RepositoryContext = createContext<ProductRepository | null>(null);

export function useProductRepository(): ProductRepository {
  const repository = useContext(RepositoryContext);
  if (!repository) {
    throw new Error("useProductRepository needs a RepositoryProvider above it");
  }
  return repository;
}

interface RepositoryProviderProps {
  /** Tests pass an in-memory store; the app leaves this out. */
  repository?: ProductRepository;
  children: ReactNode;
}

export function RepositoryProvider({
  repository,
  children,
}: RepositoryProviderProps) {
  const [opened, setOpened] = useState<ProductRepository | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (repository) return;
    let current = true;
    openDeviceProductRepository().then(
      (device) => {
        if (current) setOpened(device);
      },
      (error: unknown) => {
        console.warn("Could not open the product database", error);
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [repository, attempt]);

  const value = repository ?? opened;
  if (value) {
    return (
      <RepositoryContext.Provider value={value}>
        {children}
      </RepositoryContext.Provider>
    );
  }

  return (
    <View style={styles.screen}>
      {failed ? (
        <>
          <Text accessibilityRole="alert" style={styles.message}>
            Could not open your saved products
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry"
            style={styles.button}
            onPress={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator
          accessible
          accessibilityLabel="Loading"
          color={colors.primary}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  message: { color: colors.text, textAlign: "center" },
  button: {
    minHeight: minTouchTarget,
    minWidth: minTouchTarget,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: spacing.sm,
    backgroundColor: colors.primary,
  },
  buttonText: { color: colors.onPrimary, fontWeight: "600" },
});
