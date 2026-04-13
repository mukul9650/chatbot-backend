# Email templates (backend-crm)

Transactional emails use **email templates** stored in the `email_templates` table. Each template has a unique `key`, subject/body with `{{variable}}` placeholders, and an optional allowlist of variable names.

## Seeding templates

**Option 1 – Seed all SaaS email templates (recommended)**  
From `chatbot_backend/backend-crm/server`:

```bash
npm run db:seed-email-templates
```

This creates or updates all templates listed below (tenant invite, onboarding, plan expiry, password reset, etc.).

**Option 2 – Full database seed**  
From `chatbot_backend/backend-crm/server`:

```bash
npm run db:seed
```

This seeds plans, payment gateways, **and** all email templates. Use when setting up the app or when you want all seed data.

**Option 3 – Admin API**  
With an admin user and JWT:

- **List:** `GET /api/v1/email/templates`
- **Get by key:** `GET /api/v1/email/templates/:key`
- **Create:** `POST /api/v1/email/templates`
- **Update:** `PATCH /api/v1/email/templates/:id`

Routes require `authenticate` + `requireAdmin`.

---

## Template keys and usage

| Key | Name | When to use |
|-----|------|-------------|
| `tenant_invite` | Tenant invite | Invite a user to join a tenant (used by send-invite-email API) |
| `onboarding_client` | Onboarding – Welcome new client | New tenant/client created or first activated |
| `plan_expiring_soon` | Plan expiring soon | Subscription about to expire (e.g. 7 or 3 days before) |
| `plan_expired` | Plan expired | Subscription has expired |
| `plan_renewed` | Plan renewed | Subscription successfully renewed |
| `password_reset` | Password reset | User requested a password reset |
| `subscription_cancelled` | Subscription cancelled | User or admin cancelled subscription |
| `payment_failed` | Payment failed | Recurring payment failed (e.g. card declined) |
| `trial_ending_soon` | Trial ending soon | Trial period about to end |
| `welcome_after_signup` | Welcome after signup | After new user signs up or verifies email |
| `payment_receipt` | Payment receipt | After successful payment (amount, plan, date); used by tenant portal webhook |

---

## Required for invite flow: `tenant_invite`

The **send-invite-email** API uses the template with key **`tenant_invite`**. If this template is missing, you get: `Email template not found: tenant_invite`.

### Variables for `tenant_invite`

| Variable       | Description                          |
|----------------|--------------------------------------|
| `inviteLink`   | Full URL to accept the invitation    |
| `recipientEmail` | Invitee email                      |
| `tenantName`   | Organization name                    |
| `inviterName`  | Name (or email) of inviter          |
| `roleName`     | Role they're invited as              |
| `expiryDays`   | Days until the invite link expires   |
| `planStartDate` | Plan period start (optional)        |
| `planEndDate`  | Plan period end (optional)           |
| `daysLeft`     | Days left in plan (optional)        |

---

## Common variables across templates

Use in subject/body as `{{variableName}}`. **Only variables that appear in the template (subject/body) are replaced**; pass only the variables you use when calling the send API.

| Variable | Typical use |
|----------|-------------|
| `tenantName` | Organization/tenant name |
| `recipientName` | Recipient display name |
| `planName` | Subscription plan name |
| `planStartDate`, `planEndDate` | Billing period dates |
| `daysLeft` | Days until expiry / trial end |
| `loginUrl`, `renewalUrl`, `upgradeUrl`, `updatePaymentUrl`, `resetLink` | Action URLs |
| `supportEmail` | Support contact |
| `expiresAt` | e.g. password reset link expiry |

Template definitions and variable allowlists are in `scripts/email-templates-data.ts`.

---

## Email send logs

Every send attempt (success or failure) is logged to the **`email_send_logs`** table:

- `templateKey`, `to`, `subject`, `status` (SENT | FAILED), `errorMessage` (if failed)
- Optional: `tenantId`, `companyId`, `metadata` (JSON)
- `createdAt`

**List logs (admin):** `GET /api/v1/email/logs?page=1&limit=20&status=FAILED&templateKey=tenant_invite`  
Requires admin auth. Query params: `page`, `limit`, `templateKey`, `to`, `status`, `tenantId`, `companyId`.

---

## Sending emails from code

Use **`@/services/email.service`** so all sends are logged:

- `sendInviteEmail(to, variables, options?)`
- `sendOnboardingEmail(to, variables, options?)`
- `sendPlanExpiringSoonEmail(to, variables, options?)`
- `sendPlanExpiredEmail(to, variables, options?)`
- `sendPlanRenewedEmail(to, variables, options?)`
- `sendPasswordResetEmail(to, variables, options?)`
- `sendSubscriptionCancelledEmail(to, variables, options?)`
- `sendPaymentFailedEmail(to, variables, options?)`
- `sendTrialEndingSoonEmail(to, variables, options?)`
- `sendWelcomeAfterSignupEmail(to, variables, options?)`

Or use **`sendTemplateEmail({ to, templateKey, variables, companyId?, tenantId?, metadata? })`** for any template.  
Options: `companyId`, `tenantId`, `metadata` are optional and stored in the log.
