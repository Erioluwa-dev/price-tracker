/// <reference types="node" />
import { DatabaseSync } from "node:sqlite";

import type { SqlDatabase } from "./sqliteProductRepository";

export interface TestDatabase extends SqlDatabase {
  close(): void;
}

/** Test-only adapter from node:sqlite to the expo-sqlite async subset. */
export function openNodeDatabase(path: string): TestDatabase {
  const db = new DatabaseSync(path);
  return {
    async execAsync(source) {
      db.exec(source);
    },
    async runAsync(source, params) {
      return db.prepare(source).run(...params);
    },
    async getFirstAsync<T>(source: string, params: (string | number | null)[]) {
      const row = db.prepare(source).get(...params);
      return row === undefined ? null : (row as T);
    },
    async getAllAsync<T>(source: string, params: (string | number | null)[]) {
      return db.prepare(source).all(...params) as T[];
    },
    close() {
      db.close();
    },
  };
}
