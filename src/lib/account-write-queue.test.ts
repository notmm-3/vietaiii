import { describe, expect, it } from "vitest";
import { AccountWriteQueue } from "./account-write-queue";

describe("account wallet write ordering", () => {
  it("saves successive admin-created balances in edit order", async () => {
    const queue = new AccountWriteQueue();
    let release = () => {};
    const held = new Promise<void>(resolve => { release = resolve; });
    const saved: number[] = [];
    const first = queue.enqueue(async () => { await held; saved.push(9048.78); });
    const second = queue.enqueue(async () => { saved.push(10048.78); });
    await Promise.resolve();
    expect(saved).toEqual([]);
    release();
    await Promise.all([first, second]);
    expect(saved).toEqual([9048.78, 10048.78]);
    expect(queue.pending).toBe(false);
  });
  it("rejects a stale refresh started before a balance edit", async () => {
    const queue = new AccountWriteQueue();
    const beforeEdit = queue.revision;
    await queue.enqueue(async () => {});
    expect(queue.acceptsRead(beforeEdit)).toBe(false);
    expect(queue.acceptsRead(queue.revision)).toBe(true);
  });
  it("does not block later saves after a failed save", async () => {
    const queue = new AccountWriteQueue();
    await expect(queue.enqueue(async () => { throw new Error("offline"); })).rejects.toThrow("offline");
    await expect(queue.enqueue(async () => 10048.78)).resolves.toBe(10048.78);
    expect(queue.pending).toBe(false);
  });
});