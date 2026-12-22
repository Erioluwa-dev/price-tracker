import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { PriceInput } from "../pricing/types";
import { InMemoryProductRepository } from "./inMemoryProductRepository";
import { openNodeDatabase, type TestDatabase } from "./nodeSqlite.testHelper";
import {
  SqliteProductRepository,
  type SqlDatabase,
} from "./sqliteProductRepository";
import { ProductNotFoundError, type ProductRepository } from "./types";

const input: PriceInput = {
  costPriceKobo: 1_000_000,
  logistics: [
    { label: "Transportation", amountKobo: 50_000 },
    { label: "Loading", amountKobo: 10_000 },
  ],
  batchQuantity: 10,
  otherCosts: [{ label: "Packaging", amountKobo: 5_000 }],
  caution: { type: "percent", percent: 5 },
  markupPercent: 20,
  discount: { type: "fixed", amountKobo: 20_000 },
  deliveryFeeKobo: 150_000,
};

interface Harness {
  repo: ProductRepository;
  setTime(value: number): void;
  cleanup(): void;
}

type Factory = () => Promise<Harness>;

function clockAndIds() {
  let time = 1_000;
  let counter = 0;
  return {
    now: () => time,
    newId: () => `id-${++counter}`,
    setTime: (value: number) => {
      time = value;
    },
  };
}

const factories: [string, Factory][] = [
  [
    "InMemoryProductRepository",
    async () => {
      const c = clockAndIds();
      return {
        repo: new InMemoryProductRepository(c),
        setTime: c.setTime,
        cleanup: () => undefined,
      };
    },
  ],
  [
    "SqliteProductRepository",
    async () => {
      const c = clockAndIds();
      const db = openNodeDatabase(":memory:");
      return {
        repo: await SqliteProductRepository.open(db, c),
        setTime: c.setTime,
        cleanup: () => db.close(),
      };
    },
  ],
];

describe.each(factories)("%s contract", (_name, factory) => {
  let h: Harness;
  beforeEach(async () => {
    h = await factory();
  });
  afterEach(() => h.cleanup());

  it("creates and gets a product with all inputs intact", async () => {
    const created = await h.repo.create("Rice", input);
    expect(created).toEqual({
      id: "id-1",
      name: "Rice",
      input,
      createdAt: 1_000,
      updatedAt: 1_000,
    });
    expect(await h.repo.get("id-1")).toEqual(created);
  });

  it("returns null for a missing id", async () => {
    expect(await h.repo.get("nope")).toBeNull();
  });

  it("lists newest-updated first", async () => {
    await h.repo.create("A", input);
    h.setTime(2_000);
    await h.repo.create("B", input);
    h.setTime(3_000);
    await h.repo.update("id-1", "A2", input);
    const names = (await h.repo.list()).map((p) => p.name);
    expect(names).toEqual(["A2", "B"]);
  });

  it("lists nothing when empty", async () => {
    expect(await h.repo.list()).toEqual([]);
  });

  it("searches names case-insensitively in list order", async () => {
    await h.repo.create("Basmati Rice", input);
    h.setTime(2_000);
    await h.repo.create("Beans", input);
    h.setTime(3_000);
    await h.repo.create("RICE bag", input);
    expect((await h.repo.search("rice")).map((p) => p.name)).toEqual([
      "RICE bag",
      "Basmati Rice",
    ]);
    expect(await h.repo.search("zzz")).toEqual([]);
  });

  it("treats % and _ in a query literally", async () => {
    await h.repo.create("100% cotton", input);
    await h.repo.create("Plain", input);
    expect((await h.repo.search("%")).map((p) => p.name)).toEqual([
      "100% cotton",
    ]);
  });

  it("update keeps createdAt, bumps updatedAt and replaces inputs", async () => {
    await h.repo.create("Rice", input);
    h.setTime(5_000);
    const changed = { ...input, markupPercent: 35, deliveryFeeKobo: null };
    const updated = await h.repo.update("id-1", "Rice 50kg", changed);
    expect(updated).toEqual({
      id: "id-1",
      name: "Rice 50kg",
      input: changed,
      createdAt: 1_000,
      updatedAt: 5_000,
    });
    expect(await h.repo.get("id-1")).toEqual(updated);
  });

  it("update rejects for a missing id", async () => {
    await expect(h.repo.update("nope", "x", input)).rejects.toBeInstanceOf(
      ProductNotFoundError,
    );
  });

  it("deletes a product and ignores a missing id", async () => {
    await h.repo.create("Rice", input);
    await h.repo.delete("id-1");
    expect(await h.repo.get("id-1")).toBeNull();
    expect(await h.repo.list()).toEqual([]);
    await expect(h.repo.delete("id-1")).resolves.toBeUndefined();
  });

  it("does not let callers mutate stored data", async () => {
    const created = await h.repo.create("Rice", input);
    created.input.logistics.push({ label: "Hack", amountKobo: 1 });
    const stored = await h.repo.get("id-1");
    expect(stored?.input.logistics).toHaveLength(2);
  });
});

describe("SqliteProductRepository specifics", () => {
  it("skips a corrupt row, reports it, and still lists the rest", async () => {
    const db = openNodeDatabase(":memory:");
    const corrupt: { id: string }[] = [];
    const repo = await SqliteProductRepository.open(db, {
      onCorruptRow: (row) => corrupt.push(row),
    });
    const good = await repo.create("Good", input);
    await db.runAsync(
      "INSERT INTO products (id, name, input_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      ["bad", "Bad", "{not json", 1, 1],
    );
    const listed = await repo.list();
    expect(listed.map((p) => p.id)).toEqual([good.id]);
    expect(corrupt.map((r) => r.id)).toEqual(["bad"]);
    db.close();
  });

  it.each([
    ["null", "null"],
    ["empty object", "{}"],
    ["string", '"x"'],
    [
      "wrong discount tag",
      JSON.stringify({ ...input, discount: { type: "bogus" } }),
    ],
    [
      "cost stored as a string",
      JSON.stringify({ ...input, costPriceKobo: "100" }),
    ],
    [
      "wrong caution tag",
      JSON.stringify({ ...input, caution: { type: "bogus", percent: 5 } }),
    ],
    [
      "bad cost line",
      JSON.stringify({ ...input, logistics: [{ label: "Transportation" }] }),
    ],
    ["bad delivery fee", JSON.stringify({ ...input, deliveryFeeKobo: "1500" })],
  ])("treats a shape-corrupt row (%s) as corrupt", async (_name, json) => {
    const db = openNodeDatabase(":memory:");
    const corrupt: { id: string }[] = [];
    const repo = await SqliteProductRepository.open(db, {
      onCorruptRow: (row) => corrupt.push(row),
    });
    const good = await repo.create("Good", input);
    await db.runAsync(
      "INSERT INTO products (id, name, input_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      ["bad", "Bad", json, 1, 1],
    );
    expect((await repo.list()).map((p) => p.id)).toEqual([good.id]);
    expect(corrupt.map((r) => r.id)).toEqual(["bad"]);
    expect(await repo.get("bad")).toBeNull();
    db.close();
  });

  it("rolls back a failed migration", async () => {
    const db = openNodeDatabase(":memory:");
    // The real migration runs first, so there is something to undo.
    const failing: SqlDatabase = {
      ...db,
      execAsync: (source) =>
        db.execAsync(
          source.includes("CREATE TABLE")
            ? `${source}\nNOT VALID SQL;`
            : source,
        ),
    };

    await expect(SqliteProductRepository.open(failing)).rejects.toThrow(
      "syntax error",
    );

    expect(
      await db.getFirstAsync(
        "SELECT name FROM sqlite_master WHERE name = 'products'",
        [],
      ),
    ).toBeNull();
    expect(await db.getFirstAsync("PRAGMA user_version", [])).toEqual({
      user_version: 0,
    });
    db.close();
  });

  it("reports the migration error when ROLLBACK also fails", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const db = openNodeDatabase(":memory:");
    const failing: SqlDatabase = {
      ...db,
      async execAsync(source) {
        if (source.includes("CREATE TABLE")) throw new Error("disk is full");
        if (source === "ROLLBACK") throw new Error("no transaction is active");
        await db.execAsync(source);
      },
    };

    await expect(SqliteProductRepository.open(failing)).rejects.toThrow(
      "disk is full",
    );
    expect(warn).toHaveBeenCalledWith(
      "Rollback failed",
      expect.objectContaining({ message: "no transaction is active" }),
    );
    warn.mockRestore();
    db.close();
  });

  it("sets the schema version and tolerates reopening", async () => {
    const db = openNodeDatabase(":memory:");
    await SqliteProductRepository.open(db);
    await SqliteProductRepository.open(db);
    const row = await db.getFirstAsync<{ user_version: number }>(
      "PRAGMA user_version",
      [],
    );
    expect(row?.user_version).toBe(1);
    db.close();
  });

  describe("restart", () => {
    let dir: string;
    let first: TestDatabase | null = null;
    let second: TestDatabase | null = null;
    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), "price-tracker-"));
    });
    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it("reads back data written by a previous connection", async () => {
      const file = join(dir, "test.db");
      first = openNodeDatabase(file);
      const repo1 = await SqliteProductRepository.open(first, {
        now: () => 42,
        newId: () => "p1",
      });
      await repo1.create("Rice", input);
      first.close();

      second = openNodeDatabase(file);
      const repo2 = await SqliteProductRepository.open(second);
      expect(await repo2.get("p1")).toEqual({
        id: "p1",
        name: "Rice",
        input,
        createdAt: 42,
        updatedAt: 42,
      });
      second.close();
    });
  });
});
