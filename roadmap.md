# Roadmap

## Current sync and pricing fixes
- [x] Limit further work to essential verification and saving to minimize credit usage
- [x] Add a working admin switch controlling whether the subject is repeated inside sent email content, matching the preview; on/off/on checked without sending emails
- [x] Stop repeated sync popups while preserving retryable submissions and surfacing permanent rejections
- [x] Use shared live quotes for deposits, withdrawals, vault transfers and swaps
- [x] Inspect private admin refresh triggers and confirm a new member deposit appears in admin with its submitted address
- [x] Separate address-generation activity from actual deposits without deleting any real or settled funding; no unproven test-record cleanup
- [x] Run focused regressions (28 tests passed) and signed-in member/admin checks; leave working KYC unchanged
- [ ] Simultaneous two-device live refresh and actual received-email checks paused at the user's request to minimize further credit usage

## Session, submissions and agent access
- [ ] Require a current signed-in session before protected pages and clear stale account state
- [ ] Verify KYC uploads and admin document review/approval
- [ ] Make funding synchronization retryable and verify submitted payment/destination details and settlement
- [ ] Handle unavailable agent access without crashing; verify enabled agent actions
- [ ] Verify active address pool hydration and matching payment methods
- [ ] Run regression and signed-in browser checks

## Claim credits and direct balance editing (current)
- [x] Diagnose missing claim credits and restore reliable one-time sign-in crediting
- [x] Add admin approval of unclaimed funds, including existing signed-in members
- [x] Show member claim entries as Diversified bal and use service names instead of support adjustment notes
- [x] Add direct absolute balance edits without member notices or transaction entries
- [x] Extend silent direct edits to Crypto Vault tokens, total profit, total withdrawal, bonus, and referral balances
- [x] Reconcile Christopher's saved balance and verification with the member view and deliver admin updates across active devices; saved balance is $187,996 and saved account is unverified, with no KYC submission
- [x] Run regression tests and verify signed-in claim/history/edit flows on desktop and phone; verify new profits remain additive and direct edits create no notice or statement

## Funding dashboard refinement (complete)
- [x] Separate admin review, deposit, withdrawal and declined-request tables with search and member filters
- [x] Add polished full-detail views for members and admins, including every declined withdrawal field
- [x] Add switchable Crypto Vault deposit and withdrawal tabs alongside account funding requests
- [x] Verify admin and member account activity is cloud-backed and available across devices
- [x] Verify declined-withdrawal retention, typecheck and the admin/member presentation

## Delegated agents, account setup and administration
- [x] Resume: serialize admin balance saves and reject stale refreshes; regression tests passed and signed-in admin reload retained saved $7,048.78 trading / $500,000 vault values without changing funds
- [x] Keep warav91money@gmail.com as sole admin; remove copied local admin entries without changing real balances (cloud trading balance currently $7,048.78)
- [x] Prevent duplicate registration and guide existing account holders to sign in
- [x] Email-confirmed password setup for eligible Claim Funds recipients, controlled by admin
- [x] Editable automated account notices and compact sent-email list with full-email viewer
- [x] Agent dashboard, invite links, assigned members, granular server-validated permissions and admin audit trail
- [x] Agent actions for assigned members: balance, profit, transactions, services, emails and chat
- [ ] Delegated real-market trade execution: requires an execution provider; manual profit/balance adjustments are not market trades
- [x] Preserve approved/declined transaction history and prevent duplicate submissions; internal transfers use atomic settlement
- [x] Optional cashout/withdrawal restrictions with clear reasons (no pay-to-unlock profit flow)
- [x] Public payment pages with documents and selected active payment method, independent of withdrawal restrictions
- [x] Add informative homepage section after reviews
- [x] Verify affected member/admin/agent flows and regression tests; remove temporary grants, transfer, payment page/documents and email
- [ ] Balance reconciliation: retain current $7,048.78 unless an explicit adjustment to $10,048.78 is confirmed

## Live chat + admin messaging (current)
- [x] Latest: real single-recipient account email sending, reuse sent email in editor and collapse its details
- [x] Latest: replace selected homepage confirmation/reviewed-withdrawal wording without weakening email confirmation
- [x] DB: `support_messages` + `sent_emails` tables with RLS/grants
- [x] `src/lib/chat.functions.ts`: guest/member send, member/guest fetch, admin list/reply/close, email-log list
- [x] Log every website email to `sent_emails` (notify.functions deliver + support receipt)
- [x] LiveChat: self-help option chips, standalone final "received" message ending conversation, minimize + close, cloud sync across devices, emails only on agent reply
- [x] Admin SupportTab: cloud-backed, shows closed chats, reply emails user
- [x] Admin SendEmailTab: real sending via account email + cloud email log + per-user selection
- [x] Activity across devices for admin/users
- [x] Vault deposits labelled "Vault deposit" in admin, credit vault balance; vault history shows Receive/Sent
- [x] Vault USD value follows live coin price (no drifting)
- [x] Vault deposits excluded from Total Deposit
- [x] Smaller dashboard stat amounts
- [ ] Verify: typecheck/build, member+guest chat round-trip, admin reply email hook
- [x] Remove homepage KYC card; reviews as sliding carousel with info below
- [x] Bulk email: not allowed via app emails (marketing) — individual only

## KYC, claim funds and delivery (current)
- [x] Fix admin KYC submission details and readable ID/document/selfie previews
- [x] Verify and fix admin KYC approve/decline actions
- [x] Diagnose account-email failures and verify delivery events
- [x] Allow eligible claim funds on first/second sign-in
- [x] Add confirmed diversification email action to each Claim Funds recipient
- [x] Keep bulk/external promotional campaigns off the transactional email service
- [x] Verify KYC, claims and email flows end to end
- [x] Automatically show admin-approved verification in the signed-in user account
