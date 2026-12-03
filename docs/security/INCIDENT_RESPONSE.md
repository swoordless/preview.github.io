# Foldren Incident Response Playbook

**Audited:** 2026-11-24  
**Scope:** Security incidents affecting this repository, its production deployment (`foldren.store`), secrets, accounts, orders, or third-party integrations.

---

## 1. Severity levels

| Severity | Examples | Response target |
|---|---|---|
| Critical | Leaked production secret, admin account takeover, payment fraud, active RCE/backdoor, mass PII exposure | Immediate containment; same-day rotation and notification assessment |
| High | IDOR on orders, forged webhook causing fulfillment abuse, auth bypass, exploitable privilege escalation | Contain within hours; patch and verify before further releases |
| Medium | Discount race, shared rate-limit bypass, CSP gap with no active sink, infrastructure detail disclosure | Patch in next security release |
| Low | Theoretical risk, noisy logging improvement, low-impact CSRF logout | Backlog with owner and due date |

---

## 2. Roles

- **Incident lead** — owns timeline, decisions, and communications.
- **Engineering owner** — contains and patches the technical issue.
- **Secrets owner** — rotates affected credentials and confirms old values are invalid.
- **Comms/legal owner** — assesses customer/regulator notification obligations.
- **Evidence owner** — preserves logs, commits, deployment IDs, and affected records.

If a role is unassigned, the repository owner is the default incident lead.

---

## 3. First 15 minutes

1. Declare severity and assign the incident lead.
2. Preserve evidence:
   - git status, commit SHA, deployment ID (`vercel inspect`), relevant logs, request IDs, affected order/user IDs.
   - Do **not** delete logs or rewrite history while investigating.
3. Contain without destroying evidence:
   - Revoke sessions for affected accounts if account takeover is suspected.
   - Disable a webhook/endpoint or rotate its secret if forged requests are active.
   - Remove public artifacts that contain secrets; keep an internal copy only if needed for evidence.
4. Rotate exposed credentials immediately. Rotation is not optional when a secret may have left its trust boundary.

---

## 4. Secret-leak playbook

Use for API keys, database URIs, OAuth secrets, webhook secrets, OIDC tokens, or private keys.

1. Identify every location: source, git history, deployment env, build artifacts, `.wrangler/`, `.open-next/`, logs, screenshots, chat.
2. Revoke the old credential at the provider first.
3. Issue a new credential with least privilege; store it in Vercel secrets or the approved secret manager.
4. Update all environments that need it; confirm no `NEXT_PUBLIC_*` secret was introduced.
5. Rebuild and redeploy if the value was inlined into a bundle.
6. Purge leaked artifacts from working trees and caches, and add ignore rules to prevent recurrence.
7. Search git history; if the secret was ever committed, treat it as fully compromised and rotate again after history remediation.
8. Document rotation time, provider confirmation, and verification request.

**Known prior incident:** untracked `.wrangler/tmp/dev-*` worker bundles contained plaintext live secrets. The directory was deleted, `/.wrangler/` was added to `.gitignore`, no git history was found, and tracked secret patterns were absent. Any credential present in those bundles must be rotated if the directory was shared, archived, or pushed. Source-map uploads were disabled in `wrangler.toml`.

---

## 5. Compromised account playbook

1. Identify affected user/admin IDs and session creation times.
2. Revoke all sessions for those users (`Session` rows and cookie invalidation).
3. Reset password via the existing authenticated flow or an out-of-band admin-approved process.
4. Audit recent actions: orders, discounts, products, uploads, email changes, OAuth links.
5. If admin was affected, review `ADMIN_EMAILS`, `User.role`, product/discount changes, and public blob uploads.
6. Apply F-01 fix before restoring admin access: require verified email ownership for admin sessions.

---

## 6. Payment and order-integrity playbook

1. Freeze further settlement for affected orders if safe to do so.
2. Compare provider records (Stripe/PayPal) with local `Order` amounts, statuses, and fulfillment state.
3. Check for IDOR exploitation: PayPal capture requests by user/order, success URLs, and repeated capture attempts.
4. Check for forged provider webhooks: Stripe signature verification failures, tracking URLs, and status changes.
5. Reconcile discount use counts against paid orders; investigate cap overruns.
6. Contact provider support for chargeback/reversal options; do not issue refunds from an unverified workflow.
7. Preserve evidence for finance and legal review.

---

## 7. Webhook-forgery playbook

1. Disable or rotate the affected webhook secret/endpoint.
2. Identify all requests in the exposure window and correlate with order IDs.
3. Revert unauthorized status/tracking changes from authoritative provider data.
4. Patch authentication and payload validation; add regression tests.
5. Re-enable only after a signed test event is verified end to end.

---

## 8. PII exposure playbook

1. Identify data classes exposed: email, name, address, phone, payment reference, order content.
2. Identify access path: API response, log, admin page, provider payload, public blob, email.
3. Stop the exposure and enumerate affected records.
4. Assess notification duties with legal/comms; do not guess.
5. Remove exposed data from logs/artifacts where lawful and safe.
6. Add regression tests for the specific exposure path.

---

## 9. Communication

- Internal updates include: severity, scope, containment status, owner, next update time.
- Customer communication is factual, approved by legal/comms, and never includes exploitable detail.
- Do not post raw logs, secrets, tokens, or customer PII in tickets or chat.
- Public status updates should avoid confirming unpatched vulnerabilities.

---

## 10. Post-incident

Within five working days:

1. Write a timeline and root-cause analysis.
2. Record contributing controls that failed and controls that worked.
3. Create patch, test, and monitoring follow-ups with owners and due dates.
4. Update `SECURITY_AUDIT.md`, `SECURITY_TESTS.md`, and this playbook.
5. Run the full verification suite and a targeted review of the changed area.
