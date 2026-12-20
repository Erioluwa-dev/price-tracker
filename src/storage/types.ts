import type { PriceInput } from "../pricing/types";

export interface Product {
  id: string;
  name: string;
  input: PriceInput;
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds. */
  updatedAt: number;
}

export interface ProductRepository {
  /** Newest-updated first. */
  list(): Promise<Product[]>;
  /** Case-insensitive name contains, same order as list(). */
  search(query: string): Promise<Product[]>;
  get(id: string): Promise<Product | null>;
  create(name: string, input: PriceInput): Promise<Product>;
  /** Rejects with ProductNotFoundError when the id does not exist. */
  update(id: string, name: string, input: PriceInput): Promise<Product>;
  delete(id: string): Promise<void>;
}

export interface RepositoryOptions {
  now?: () => number;
  newId?: () => string;
}

export class ProductNotFoundError extends Error {
  constructor(id: string) {
    super(`Product not found: ${id}`);
    this.name = "ProductNotFoundError";
  }
}

export interface CorruptRow {
  id: string;
  error: unknown;
}
