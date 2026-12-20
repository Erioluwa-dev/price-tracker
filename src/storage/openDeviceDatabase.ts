import { openDatabaseAsync } from "expo-sqlite";

import {
  SqliteProductRepository,
  type SqliteRepositoryOptions,
} from "./sqliteProductRepository";

const DATABASE_NAME = "price-tracker.db";

/** Opens the on-device file database; imported by the app only, never by tests. */
export async function openDeviceProductRepository(
  options?: SqliteRepositoryOptions,
): Promise<SqliteProductRepository> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  return SqliteProductRepository.open(db, options);
}
