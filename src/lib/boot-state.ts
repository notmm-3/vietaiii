/** Tracks whether the signed-in account data has loaded after a page refresh. */
let ready = false;
const subs = new Set<() => void>();
export const isAccountReady = () => ready;
export function markAccountReady() {
  if (ready) return;
  ready = true;
  subs.forEach((f) => f());
}
export function onAccountReady(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }
