import { describe, expect, it } from "vitest";
import { readAllPages } from "./read-all-pages";

describe("complete transaction history", () => {
  it("keeps deposits older than the first 500 rows", async () => {
    const rows = Array.from({ length: 501 }, (_, id) => ({ id, amount: id === 500 ? 47 : 100 }));
    const result = await readAllPages((from, to) => Promise.resolve({ data: rows.slice(from, to + 1), error: null }));
    expect(result).toHaveLength(501);
    expect(result[500]?.amount).toBe(47);
  });
  it("fails rather than presenting incomplete account history", async () => {
    await expect(readAllPages(() => Promise.resolve({ data: null, error: "offline" }))).rejects.toThrow();
  });
});