<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep account and admin content in shrinkable full-width shared shells, with matching header/content gutters; this prevents wide child content from expanding the page beyond its header.
- Define sidebar context in a separate non-component module so live component updates cannot split provider and consumer context identities.
- Persist service activations (bots, copy trading, mining) to `public.service_connections` via `cloudSaveServiceConnection` and hydrate them in `cloudBootstrap`; the admin service-connection limit and cross-device activity depend on this table, and store bot/trader ids are text, not UUIDs.
- Keep chat operations behind account ownership or a guest conversation capability, with server-validated admin access; closed conversations remain in admin history.
- Send admin account emails to one expected recipient per triggering event and use managed delivery events for sending outcomes; never treat an in-app log as delivery evidence.
- Keep agent grants separate from profiles, validate enabled permissions plus assigned-member ownership on every action, and record changes in an admin-only audit trail; UI visibility is not authorization.
- Bind signup-link agent assignments only after email confirmation and validate the stored link rather than trusting user metadata; signup must never grant administrative rights.
- Persist transaction client identities across retries and preserve settled deposit/withdrawal records; settlement must be idempotent.
- Settle member-to-member transfers atomically through the authenticated database operation with a stable request ID; retries must not debit either wallet twice.
- Serialize admin wallet snapshots and invalidate earlier refresh results when a write begins; background synchronization must not overwrite newer admin edits.
- Apply configured claim credits atomically before bootstrap reads, retain idempotent claim statements, and version-check member wallet snapshots; stale device writes must not erase credits or direct admin edits.
- Use the shared member transaction presenter for member statement labels while preserving original admin audit details.
- Store silent total edits as wallet adjustments against the underlying ledger so later earnings remain additive, and version-check token snapshots so stale devices cannot erase admin token edits.
- Deliver account changes through private data-free realtime topics and refresh authoritative snapshots after writes settle; never transmit member records in broadcast payloads.
- Serve payment documents only through an enabled unguessable payment-page capability, never expose member profiles on public payment pages, and keep invoice payments independent of withdrawal availability.
- Gate protected pages with a validated current identity and shared browser-session initialization; cached account data is never proof of sign-in.
- Retry unsynced account writes before periodic reads so temporary connection failures cannot silently strand member submissions.
- Isolate explicit funding rejections, retain retryable requests with backoff, and never spam background sync toasts; a refused request must not block valid deposits.
- Resolve actionable crypto conversions through the shared provider/market quotes and refuse missing quotes; sample display prices must never determine funding or swaps.
- Separate legacy address-generation events from submitted funding without deleting records; generating an address is not evidence of a paid deposit.
- Read transaction history in stable ordered pages instead of a fixed row cap; older member deposits must remain visible to administrators.
- Keep email subject visibility separate from the inbox subject; use the same option in preview and managed templates and retain it through existing sent-email kinds.
- Submit pending account funding through the authenticated atomic funding operation; reserve withdrawals with their request and never overwrite that reservation with a pre-submit wallet snapshot.
