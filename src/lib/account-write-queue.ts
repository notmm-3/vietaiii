/** Orders wallet writes and invalidates reads started before a local edit. */
export class AccountWriteQueue {
  private tail: Promise<void> = Promise.resolve();
  private count = 0;
  private version = 0;
  get pending() { return this.count > 0; }
  get revision() { return this.version; }
  acceptsRead(revision: number) { return !this.pending && revision === this.version; }
  enqueue<T>(operation: () => Promise<T>): Promise<T> {
    this.count += 1;
    this.version += 1;
    const result = this.tail.then(operation);
    this.tail = result.then(() => {}, () => {});
    return result.finally(() => { this.count -= 1; });
  }
}