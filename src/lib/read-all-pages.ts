/** Stable ordered pages prevent a dashboard from silently truncating account history. */
export async function readAllPages<T>(load: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, size = 500): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const page = await load(from, from + size - 1);
    if (page.error) throw new Error("Account transactions could not be loaded. Please retry.");
    const batch = page.data ?? [];
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}