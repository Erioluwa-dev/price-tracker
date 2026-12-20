import type { Product, RepositoryOptions } from "./types";

export function defaultNewId(): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${random}`;
}

export function resolveOptions(options: RepositoryOptions | undefined): {
  now: () => number;
  newId: () => string;
} {
  return {
    now: options?.now ?? Date.now,
    newId: options?.newId ?? defaultNewId,
  };
}

export function sortNewestFirst(products: Product[]): Product[] {
  // Tie-break on createdAt then id so the order is stable across both stores.
  return [...products].sort(
    (a, b) =>
      b.updatedAt - a.updatedAt ||
      b.createdAt - a.createdAt ||
      a.id.localeCompare(b.id),
  );
}

export function matchesName(product: Product, query: string): boolean {
  return product.name.toLowerCase().includes(query.trim().toLowerCase());
}
