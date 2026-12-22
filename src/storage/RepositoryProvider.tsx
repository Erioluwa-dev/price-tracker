import { Spinner } from "heroui-native/spinner";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";

import { Button } from "../ui/Button";
import { Message } from "../ui/Message";
import { useTheme } from "../ui/theme";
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
  const theme = useTheme();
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

  if (failed) {
    return (
      <View accessibilityRole="alert" className="flex-1 bg-background">
        <Message title="Could not open your saved products">
          <Button
            label="Retry"
            onPress={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          />
        </Message>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center bg-background">
      <View accessible accessibilityLabel="Loading">
        <Spinner color={theme.primary} />
      </View>
    </View>
  );
}
