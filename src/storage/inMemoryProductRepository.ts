import { matchesName, resolveOptions, sortNewestFirst } from "./shared";
import {
  ProductNotFoundError,
  type Product,
  type ProductRepository,
  type RepositoryOptions,
} from "./types";
import type { PriceInput } from "../pricing/types";

// Copies on the way in and out so callers cannot mutate stored data.
function copy(product: Product): Product {
  return structuredClone(product);
}

export class InMemoryProductRepository implements ProductRepository {
  private readonly products = new Map<string, Product>();
  private readonly now: () => number;
  private readonly newId: () => string;

  constructor(options?: RepositoryOptions) {
    const resolved = resolveOptions(options);
    this.now = resolved.now;
    this.newId = resolved.newId;
  }

  async list(): Promise<Product[]> {
    return sortNewestFirst([...this.products.values()]).map(copy);
  }

  async search(query: string): Promise<Product[]> {
    const all = await this.list();
    return all.filter((p) => matchesName(p, query));
  }

  async get(id: string): Promise<Product | null> {
    const found = this.products.get(id);
    return found ? copy(found) : null;
  }

  async create(name: string, input: PriceInput): Promise<Product> {
    const timestamp = this.now();
    const product: Product = {
      id: this.newId(),
      name,
      input: structuredClone(input),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    this.products.set(product.id, product);
    return copy(product);
  }

  async update(id: string, name: string, input: PriceInput): Promise<Product> {
    const existing = this.products.get(id);
    if (!existing) {
      throw new ProductNotFoundError(id);
    }
    const updated: Product = {
      ...existing,
      name,
      input: structuredClone(input),
      updatedAt: this.now(),
    };
    this.products.set(id, updated);
    return copy(updated);
  }

  async delete(id: string): Promise<void> {
    this.products.delete(id);
  }
}
