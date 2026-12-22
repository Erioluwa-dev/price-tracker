import { matchesName, resolveOptions, sortNewestFirst } from "./shared";
import {
  ProductNotFoundError,
  type CorruptRow,
  type Product,
  type ProductRepository,
  type RepositoryOptions,
} from "./types";
import type { PriceInput } from "../pricing/types";

/** The subset of the expo-sqlite async API this repository uses. */
export interface SqlDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SqlValue[]): Promise<unknown>;
  getFirstAsync<T>(source: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SqlValue[]): Promise<T[]>;
}

type SqlValue = string | number | null;

interface ProductRow {
  id: string;
  name: string;
  input_json: string;
  created_at: number;
  updated_at: number;
}

export interface SqliteRepositoryOptions extends RepositoryOptions {
  /** Called for each row whose input_json cannot be parsed. Defaults to console.warn. */
  onCorruptRow?: (row: CorruptRow) => void;
}

const SCHEMA_VERSION = 1;

const MIGRATIONS: Record<number, string> = {
  1: `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    input_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );`,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

const isCostLines = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.every(
    (line) =>
      isRecord(line) &&
      typeof line.label === "string" &&
      isFiniteNumber(line.amountKobo),
  );

const isAmountOrPercent = (value: unknown, allowNone: boolean): boolean => {
  if (!isRecord(value)) return false;
  if (value.type === "percent") return isFiniteNumber(value.percent);
  if (value.type === "fixed") return isFiniteNumber(value.amountKobo);
  return allowNone && value.type === "none";
};

/** Rows are untrusted JSON; a bare cast would let null or {} reach the app. */
export function isPriceInput(value: unknown): value is PriceInput {
  return (
    isRecord(value) &&
    isFiniteNumber(value.costPriceKobo) &&
    isFiniteNumber(value.batchQuantity) &&
    isFiniteNumber(value.markupPercent) &&
    isCostLines(value.logistics) &&
    isCostLines(value.otherCosts) &&
    isAmountOrPercent(value.caution, false) &&
    isAmountOrPercent(value.discount, true) &&
    (value.deliveryFeeKobo === null || isFiniteNumber(value.deliveryFeeKobo))
  );
}

export async function migrate(db: SqlDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
    [],
  );
  let version = row?.user_version ?? 0;
  while (version < SCHEMA_VERSION) {
    const next = version + 1;
    const sql = MIGRATIONS[next];
    if (sql === undefined) {
      throw new Error(`Missing migration for schema version ${next}`);
    }
    // One transaction per step so a failure never leaves a half-applied
    // schema with an unbumped version.
    await db.execAsync("BEGIN");
    try {
      await db.execAsync(`${sql}\nPRAGMA user_version = ${next};`);
      await db.execAsync("COMMIT");
    } catch (error) {
      try {
        await db.execAsync("ROLLBACK");
      } catch (rollbackError) {
        // Only logged, so the migration error stays the one the caller sees.
        console.warn("Rollback failed", rollbackError);
      }
      throw error;
    }
    version = next;
  }
}

export class SqliteProductRepository implements ProductRepository {
  private readonly now: () => number;
  private readonly newId: () => string;
  private readonly onCorruptRow: (row: CorruptRow) => void;

  private constructor(
    private readonly db: SqlDatabase,
    options?: SqliteRepositoryOptions,
  ) {
    const resolved = resolveOptions(options);
    this.now = resolved.now;
    this.newId = resolved.newId;
    this.onCorruptRow =
      options?.onCorruptRow ??
      ((row) => console.warn(`Skipped corrupt product ${row.id}`, row.error));
  }

  /** Runs migrations, then returns a ready repository. */
  static async open(
    db: SqlDatabase,
    options?: SqliteRepositoryOptions,
  ): Promise<SqliteProductRepository> {
    await migrate(db);
    return new SqliteProductRepository(db, options);
  }

  async list(): Promise<Product[]> {
    const rows = await this.db.getAllAsync<ProductRow>(
      "SELECT id, name, input_json, created_at, updated_at FROM products",
      [],
    );
    const products: Product[] = [];
    for (const row of rows) {
      const product = this.toProduct(row);
      if (product) {
        products.push(product);
      }
    }
    return sortNewestFirst(products);
  }

  async search(query: string): Promise<Product[]> {
    // Filtered in JS so case folding matches the in-memory store exactly;
    // SQLite LIKE only folds ASCII.
    const all = await this.list();
    return all.filter((p) => matchesName(p, query));
  }

  async get(id: string): Promise<Product | null> {
    const row = await this.db.getFirstAsync<ProductRow>(
      "SELECT id, name, input_json, created_at, updated_at FROM products WHERE id = ?",
      [id],
    );
    return row ? this.toProduct(row) : null;
  }

  async create(name: string, input: PriceInput): Promise<Product> {
    const timestamp = this.now();
    const product: Product = {
      id: this.newId(),
      name,
      input,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    await this.db.runAsync(
      "INSERT INTO products (id, name, input_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      [
        product.id,
        name,
        JSON.stringify(input),
        product.createdAt,
        product.updatedAt,
      ],
    );
    return product;
  }

  async update(id: string, name: string, input: PriceInput): Promise<Product> {
    const existing = await this.db.getFirstAsync<{ created_at: number }>(
      "SELECT created_at FROM products WHERE id = ?",
      [id],
    );
    if (!existing) {
      throw new ProductNotFoundError(id);
    }
    const updatedAt = this.now();
    await this.db.runAsync(
      "UPDATE products SET name = ?, input_json = ?, updated_at = ? WHERE id = ?",
      [name, JSON.stringify(input), updatedAt, id],
    );
    return { id, name, input, createdAt: existing.created_at, updatedAt };
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync("DELETE FROM products WHERE id = ?", [id]);
  }

  private toProduct(row: ProductRow): Product | null {
    try {
      const input: unknown = JSON.parse(row.input_json);
      if (!isPriceInput(input)) {
        throw new Error("Stored input does not match the PriceInput shape");
      }
      return {
        id: row.id,
        name: row.name,
        input,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    } catch (error) {
      this.onCorruptRow({ id: row.id, error });
      return null;
    }
  }
}
