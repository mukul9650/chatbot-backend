/**
 * Shared email template definitions for seeding.
 * Used by scripts/seed-email-templates.ts and prisma/seed.ts.
 */
export const emailTemplatesData = [
  {
    key: 'tenant_invite',
    name: 'Tenant invite',
    description: 'Sent when a tenant user invites someone to join the organization',
    subject: "You're invited to join {{tenantName}}",
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi,</p>
<p><strong>{{inviterName}}</strong> has invited you to join <strong>{{tenantName}}</strong> as <strong>{{roleName}}</strong>.</p>
<p>Click the link below to set your password and join (link expires in {{expiryDays}} days):</p>
<p><a href="{{inviteLink}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Accept invitation</a></p>
<p>Or copy this URL: {{inviteLink}}</p>
<p>If you didn't expect this email, you can ignore it.</p>
</body></html>`,
    bodyText: `Hi,\n\n{{inviterName}} has invited you to join {{tenantName}} as {{roleName}}.\n\nAccept by visiting: {{inviteLink}}\n\nLink expires in {{expiryDays}} days.`,
    variableNames: ['inviteLink', 'recipientEmail', 'tenantName', 'inviterName', 'roleName', 'expiryDays', 'planStartDate', 'planEndDate', 'daysLeft'],
  },
  {
    key: 'onboarding_client',
    name: 'Onboarding – Welcome new client',
    description: 'Sent when a new tenant/client is created or first activated',
    subject: 'Welcome to {{tenantName}} – Get started',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Welcome to <strong>{{tenantName}}</strong>. Your account is ready.</p>
<p>Your current plan: <strong>{{planName}}</strong></p>
<p>Plan period: {{planStartDate}} to {{planEndDate}}</p>
<p><a href="{{loginUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Log in to your account</a></p>
<p>If you have any questions, contact us at {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nWelcome to {{tenantName}}. Your account is ready.\n\nYour current plan: {{planName}}\nPlan period: {{planStartDate}} to {{planEndDate}}\n\nLog in: {{loginUrl}}\n\nQuestions? Contact {{supportEmail}}.`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'planStartDate', 'planEndDate', 'loginUrl', 'supportEmail'],
  },
  {
    key: 'plan_expiring_soon',
    name: 'Plan expiring soon',
    description: 'Sent when subscription is about to expire (e.g. 7 or 3 days before)',
    subject: 'Your {{tenantName}} plan expires in {{daysLeft}} days',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Your <strong>{{planName}}</strong> plan for <strong>{{tenantName}}</strong> will expire on <strong>{{planEndDate}}</strong> ({{daysLeft}} days from now).</p>
<p>To avoid any interruption, renew or update your subscription:</p>
<p><a href="{{renewalUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Renew or manage subscription</a></p>
<p>Need help? Contact us at {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nYour {{planName}} plan for {{tenantName}} expires on {{planEndDate}} ({{daysLeft}} days left).\n\nRenew here: {{renewalUrl}}\n\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'planEndDate', 'daysLeft', 'renewalUrl', 'supportEmail'],
  },
  {
    key: 'plan_expired',
    name: 'Plan expired',
    description: 'Sent when subscription has expired',
    subject: 'Your {{tenantName}} plan has expired',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Your <strong>{{planName}}</strong> plan for <strong>{{tenantName}}</strong> expired on <strong>{{planEndDate}}</strong>.</p>
<p>To restore access, renew your subscription:</p>
<p><a href="{{renewalUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Renew subscription</a></p>
<p>If you have any questions, contact us at {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nYour {{planName}} plan for {{tenantName}} expired on {{planEndDate}}.\n\nRenew here: {{renewalUrl}}\n\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'planEndDate', 'renewalUrl', 'supportEmail'],
  },
  {
    key: 'plan_renewed',
    name: 'Plan renewed',
    description: 'Sent when subscription is successfully renewed',
    subject: 'Your {{tenantName}} subscription has been renewed',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Your subscription for <strong>{{tenantName}}</strong> has been renewed.</p>
<p>Plan: <strong>{{planName}}</strong><br>New period: {{planStartDate}} to {{planEndDate}}</p>
<p><a href="{{loginUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Log in</a></p>
<p>Questions? Contact {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nYour subscription for {{tenantName}} has been renewed.\n\nPlan: {{planName}}\nPeriod: {{planStartDate}} to {{planEndDate}}\n\nLog in: {{loginUrl}}\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'planStartDate', 'planEndDate', 'loginUrl', 'supportEmail'],
  },
  {
    key: 'password_reset',
    name: 'Password reset',
    description: 'Sent when user requests a password reset',
    subject: 'Reset your password – {{tenantName}}',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>We received a request to reset the password for your {{tenantName}} account.</p>
<p><a href="{{resetLink}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Reset password</a></p>
<p>This link expires in {{expiresAt}}. If you didn't request this, you can ignore this email.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nReset your password for {{tenantName}}: {{resetLink}}\n\nLink expires: {{expiresAt}}\n\nIf you didn't request this, ignore this email.`,
    variableNames: ['tenantName', 'recipientName', 'resetLink', 'expiresAt', 'supportEmail'],
  },
  {
    key: 'subscription_cancelled',
    name: 'Subscription cancelled',
    description: 'Sent when user or admin cancels subscription',
    subject: 'Your {{tenantName}} subscription has been cancelled',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Your <strong>{{planName}}</strong> subscription for <strong>{{tenantName}}</strong> has been cancelled.</p>
<p>Access continues until <strong>{{planEndDate}}</strong>. After that, you can resubscribe anytime.</p>
<p><a href="{{renewalUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">View plans</a></p>
<p>Questions? Contact {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nYour {{planName}} subscription for {{tenantName}} has been cancelled. Access until {{planEndDate}}.\n\nView plans: {{renewalUrl}}\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'planEndDate', 'renewalUrl', 'supportEmail'],
  },
  {
    key: 'payment_failed',
    name: 'Payment failed',
    description: 'Sent when a recurring payment fails (e.g. card declined)',
    subject: 'Payment failed – action needed for {{tenantName}}',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>We couldn't process the payment for your <strong>{{planName}}</strong> subscription for <strong>{{tenantName}}</strong>.</p>
<p>Please update your payment method to avoid service interruption:</p>
<p><a href="{{updatePaymentUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Update payment method</a></p>
<p>If you need help, contact us at {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nPayment for your {{planName}} subscription ({{tenantName}}) could not be processed.\n\nUpdate payment: {{updatePaymentUrl}}\n\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'planName', 'updatePaymentUrl', 'supportEmail'],
  },
  {
    key: 'trial_ending_soon',
    name: 'Trial ending soon',
    description: 'Sent when trial period is about to end',
    subject: 'Your {{tenantName}} trial ends in {{daysLeft}} days',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Your trial for <strong>{{tenantName}}</strong> ends on <strong>{{trialEndDate}}</strong> ({{daysLeft}} days left).</p>
<p>To continue without interruption, choose a plan:</p>
<p><a href="{{upgradeUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Choose a plan</a></p>
<p>Questions? Contact {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nYour trial for {{tenantName}} ends on {{trialEndDate}} ({{daysLeft}} days left).\n\nChoose a plan: {{upgradeUrl}}\n\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'trialEndDate', 'daysLeft', 'upgradeUrl', 'supportEmail'],
  },
  {
    key: 'welcome_after_signup',
    name: 'Welcome after signup',
    description: 'Sent after a new user signs up or verifies email',
    subject: 'Welcome to {{tenantName}}',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>Thanks for joining <strong>{{tenantName}}</strong>. Your account is all set.</p>
<p><a href="{{loginUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">Log in</a></p>
<p>Need help? Contact {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nThanks for joining {{tenantName}}. Log in: {{loginUrl}}\n\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'loginUrl', 'supportEmail'],
  },
  {
    key: 'payment_receipt',
    name: 'Payment receipt',
    description: 'Sent when a payment succeeds (plan change, renewal, etc.)',
    subject: 'Payment receipt – {{tenantName}}',
    bodyHtml: `<!DOCTYPE html><html><body style="font-family:sans-serif;">
<p>Hi {{recipientName}},</p>
<p>We received your payment for <strong>{{tenantName}}</strong>.</p>
<p><strong>Amount:</strong> {{amountFormatted}}<br>
<strong>Plan:</strong> {{planName}}<br>
<strong>Date:</strong> {{paidAt}}</p>
<p>Thank you for your business.</p>
<p><a href="{{billingUrl}}" style="background:#2563eb;color:white;padding:10px 20px;text-decoration:none;border-radius:6px;">View billing</a></p>
<p>Questions? Contact {{supportEmail}}.</p>
<p>Thanks,<br>The Team</p>
</body></html>`,
    bodyText: `Hi {{recipientName}},\n\nPayment received for {{tenantName}}.\nAmount: {{amountFormatted}}\nPlan: {{planName}}\nDate: {{paidAt}}\n\nView billing: {{billingUrl}}\nContact: {{supportEmail}}`,
    variableNames: ['tenantName', 'recipientName', 'amountFormatted', 'planName', 'paidAt', 'billingUrl', 'supportEmail'],
  },
] as const;
