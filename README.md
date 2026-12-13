# @dispatchtickets/sdk

[![npm version](https://img.shields.io/npm/v/@dispatchtickets/sdk.svg)](https://www.npmjs.com/package/@dispatchtickets/sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Official TypeScript SDK for the [Dispatch Tickets](https://dispatchtickets.com) API.

## Installation

```bash
npm install @dispatchtickets/sdk
```

## Requirements

- Node.js 18 or later

## Quick Start

```typescript
import { DispatchTickets } from '@dispatchtickets/sdk';

const client = new DispatchTickets({
  apiKey: 'sk_live_...',
});

// List brands
const brands = await client.brands.list();

// Create a ticket
const ticket = await client.tickets.create('ws_abc123', {
  title: 'Help with login',
  body: 'I cannot log in to my account',
});

// Add a comment
await client.comments.create('ws_abc123', ticket.id, {
  body: 'Thanks for reaching out! Let me help you with that.',
  authorType: 'AGENT',
});
```

## Portal API (End-User Access)

For customer-facing integrations, use `DispatchPortal` to let end-users view and manage their own tickets:

```typescript
import { DispatchTickets, DispatchPortal } from '@dispatchtickets/sdk';

// 1. Backend: Generate a portal token for your user
const admin = new DispatchTickets({ apiKey: 'sk_live_xxx' });
const { token } = await admin.brands.generatePortalToken('ws_abc123', {
  email: user.email,
  name: user.name,
});

// 2. Frontend: Use the token to access tickets
const portal = new DispatchPortal({ token });

// List user's tickets
const { data: tickets } = await portal.tickets.list();

// Create a new ticket
const ticket = await portal.tickets.create({
  title: 'Help with my order',
  body: 'Order #12345 has not arrived...',
});

// Add a comment
await portal.tickets.addComment(ticket.id, 'Here is more information...');
```

Portal tokens are scoped to a single customer and expire after 1 hour. See the [Integration Guide](https://dispatchtickets.com/docs/integration) for complete examples.

### Magic links and token refresh

```typescript
// Backend: email the customer a sign-in link to your portal page
await admin.brands.sendPortalMagicLink('ws_abc123', {
  email: 'jane@example.com',
  portalUrl: 'https://yourapp.com/support',
});

// Frontend: the customer lands on ?token=... ; swap it for a portal token
const { token, expiresAt } = await DispatchPortal.verify(urlToken);

// Before it expires, get a fresh one
const { token: newToken } = await portal.refresh();
```

### Portal attachments

```typescript
// Attach files to a NEW ticket: upload first, then pass the ids
const { attachment, uploadUrl } = await portal.tickets.initiatePendingUpload({
  filename: 'screenshot.png',
  contentType: 'image/png',
  size: file.size,
});
await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': 'image/png' } });
await portal.tickets.confirmPendingUpload(attachment.id);
await portal.tickets.create({ title: 'Bug report', attachmentIds: [attachment.id] });

// On an existing ticket: initiateUpload(ticketId, ...) then confirmUpload(ticketId, id)
const files = await portal.tickets.listAttachments('tkt_abc');
const { downloadUrl } = await portal.tickets.getAttachment('tkt_abc', files[0].id);
```

Portal methods take an optional last argument `{ signal }` (an `AbortSignal`) to cancel a request.
The `DispatchTickets` resource methods do not take a signal; use the `timeout` option instead.

## Configuration

```typescript
const client = new DispatchTickets({
  apiKey: 'sk_live_...',        // Required
  baseUrl: 'https://...',        // Optional, default: production API
  timeout: 30000,                // Optional, request timeout in ms
  debug: false,                  // Optional, enable debug logging
  fetch: customFetch,            // Optional, custom fetch for testing
  retry: {                       // Optional, fine-grained retry config
    maxRetries: 3,
    retryableStatuses: [429, 500, 502, 503, 504],
    initialDelayMs: 1000,
    maxDelayMs: 30000,
  },
  hooks: {                       // Optional, observability hooks
    onRequest: (ctx) => console.log(`${ctx.method} ${ctx.url}`),
    onResponse: (ctx) => console.log(`${ctx.status} in ${ctx.durationMs}ms`),
    onError: (error) => Sentry.captureException(error),
    onRetry: (ctx, error, delay) => console.log(`Retrying in ${delay}ms`),
  },
});
```

## Resources

### Accounts

```typescript
// Get current account
const account = await client.accounts.me();

// Get usage: plan, tickets this billing period, and when the period started
const usage = await client.accounts.getUsage();

// List API keys
const apiKeys = await client.accounts.listApiKeys();

// Create a new API key
const newKey = await client.accounts.createApiKey({
  name: 'Production',
  allBrands: true,  // or brandIds: ['ws_abc123']
});
console.log('Save this key:', newKey.key); // Only shown once!

// Update API key scope
await client.accounts.updateApiKeyScope('key_abc', {
  allBrands: false,
  brandIds: ['ws_abc123', 'ws_def456'],
});

// Revoke an API key
await client.accounts.revokeApiKey('key_abc');
```

### Brands

```typescript
// Get inbound email address for a brand
const inboundEmail = client.brands.getInboundEmail('ws_abc123');
// Returns: ws_abc123@inbound.dispatchtickets.com

// Create a brand
const brand = await client.brands.create({
  name: 'Acme Support',
  slug: 'acme',
});

// List all brands
const brands = await client.brands.list();

// Get a brand
const brand = await client.brands.get('ws_abc123');

// Update a brand
await client.brands.update('ws_abc123', { name: 'New Name' });

// Delete a brand (and everything in it)
await client.brands.delete('ws_abc123');

// Preview what a delete would remove, without deleting
const preview = await client.brands.delete('ws_abc123', false);
// { ticketCount, webhookCount, categoryCount, tagCount }

// Ticket schema (JSON) for the brand's custom fields
const schema = await client.brands.getSchema('ws_abc123');
await client.brands.updateSchema('ws_abc123', { ...schema });

// Who is around to take a chat (best status first)
const presence = await client.brands.getPresence('ws_abc123');

// Set a member's status, e.g. from a Slack bridge. It lapses to 'offline'
// after ttlSeconds (default 300) unless you set it again.
await client.brands.setPresence('ws_abc123', {
  memberId: 'usr_abc123',
  status: 'available',
  ttlSeconds: 600,
});

// Presence across every brand this key can see
const members = await client.brands.listPresence();
```

### Tickets

```typescript
// Create a ticket
const ticket = await client.tickets.create('ws_abc123', {
  title: 'Issue with billing',
  body: 'I was charged twice...',
  priority: 'high',
});

// Create with idempotency key (prevents duplicates)
const ticket = await client.tickets.create(
  'ws_abc123',
  { title: 'Issue' },
  { idempotencyKey: 'unique-request-id' }
);

// Copy people on every customer email about the ticket (max 20)
await client.tickets.create('ws_abc123', {
  title: 'Order question',
  cc: ['colleague@example.com'],
});

// List tickets (follows pages for you)
for await (const ticket of client.tickets.list('ws_abc123', { status: 'open' })) {
  console.log(ticket.title);
}

// Filter by date (ISO 8601) and more
for await (const ticket of client.tickets.list('ws_abc123', {
  createdAfter: '2026-11-01T00:00:00Z',
  createdBefore: '2026-12-01T00:00:00Z',
  priority: 'high',
  tagIds: ['tag_abc'],
})) {
  // ...
}

// Gather every result into an array
import { collectAll } from '@dispatchtickets/sdk';
const all = await collectAll(client.tickets.list('ws_abc123', { status: 'open' }));

// One page at a time: follow pagination.nextCursor
const page = await client.tickets.listPage('ws_abc123', { limit: 50 });
if (page.pagination.hasMore) {
  const next = await client.tickets.listPage('ws_abc123', {
    limit: 50,
    cursor: page.pagination.nextCursor ?? undefined,
  });
}

// Or numbered pages (from 1), with a total count. Use page OR cursor, not both.
const page3 = await client.tickets.listPage('ws_abc123', {
  limit: 25,
  page: 3,
  includeTotal: true,
});
console.log(page3.pagination.total);

// Get a ticket
const ticket = await client.tickets.get('ws_abc123', 'tkt_xyz');

// Update a ticket
await client.tickets.update('ws_abc123', 'tkt_xyz', {
  status: 'resolved',
});

// Replace the CC list ([] clears it)
await client.tickets.update('ws_abc123', 'tkt_xyz', { cc: [] });

// Claim a ticket only if nobody holds it
try {
  await client.tickets.update('ws_abc123', 'tkt_xyz', {
    assigneeId: 'usr_abc123',
    ifUnassigned: true,
  });
} catch (error) {
  if (isConflictError(error)) {
    console.log('Already taken by', error.details?.assigneeId);
  }
}

// Delete a ticket
await client.tickets.delete('ws_abc123', 'tkt_xyz');

// Mark as spam
await client.tickets.markAsSpam('ws_abc123', 'tkt_xyz', true);

// Merge tickets
await client.tickets.merge('ws_abc123', 'tkt_target', ['tkt_source1', 'tkt_source2']);

// Bulk actions
await client.tickets.bulk('ws_abc123', 'close', ['tkt_1', 'tkt_2']);
await client.tickets.bulk('ws_abc123', 'assign', ['tkt_1'], { assigneeId: 'usr_abc123' });
```

### Comments

```typescript
// Add a comment
const comment = await client.comments.create('ws_abc123', 'tkt_xyz', {
  body: 'Thanks for your patience!',
  authorType: 'AGENT',
});

// Internal note: visible to your team only, never emailed to the customer
await client.comments.create('ws_abc123', 'tkt_xyz', {
  body: 'Refund approved by finance',
  authorType: 'AGENT',
  metadata: { isInternal: true },
});

// Reply as a specific agent (must be an agent on the brand), copy someone
// on this one email, and resolve the ticket in the same call
await client.comments.create('ws_abc123', 'tkt_xyz', {
  body: 'All sorted, closing this out.',
  authorType: 'AGENT',
  authorId: 'usr_abc123',
  cc: ['manager@example.com'],
  setStatus: 'resolved',
});

// List comments
const comments = await client.comments.list('ws_abc123', 'tkt_xyz');

// Update a comment
await client.comments.update('ws_abc123', 'tkt_xyz', 'cmt_abc', {
  body: 'Updated message',
});

// Delete a comment
await client.comments.delete('ws_abc123', 'tkt_xyz', 'cmt_abc');
```

### Attachments

```typescript
// Simple upload (handles the full flow)
const attachment = await client.attachments.upload(
  'ws_abc123',
  'tkt_xyz',
  fileBuffer,
  'document.pdf',
  'application/pdf'
);

// Manual upload flow
const { uploadUrl, attachment } = await client.attachments.initiateUpload(
  'ws_abc123',
  'tkt_xyz',
  { filename: 'doc.pdf', contentType: 'application/pdf', size: 1024 }
);
// PUT the file to uploadUrl, then:
await client.attachments.confirmUpload('ws_abc123', 'tkt_xyz', attachment.id);

// List attachments
const attachments = await client.attachments.list('ws_abc123', 'tkt_xyz');

// Get download URL
const { downloadUrl } = await client.attachments.get('ws_abc123', 'tkt_xyz', 'att_abc');
```

### Webhooks

```typescript
// Create a webhook. The secret is required: 16-256 characters, e.g.
// crypto.randomBytes(32).toString('hex')
const webhook = await client.webhooks.create('ws_abc123', {
  url: 'https://example.com/webhook',
  secret: process.env.WEBHOOK_SECRET!,
  events: ['ticket.created', 'ticket.updated'],
});

// List webhooks (secrets come back masked as secretPreview)
const webhooks = await client.webhooks.list('ws_abc123');

// Read the full secret again
const { secret } = await client.webhooks.revealSecret('ws_abc123', 'whk_abc');

// Change url/events, or re-enable one that was switched off after failures
// (re-enabling clears its failure count)
await client.webhooks.update('ws_abc123', 'whk_abc', { enabled: true });

// Get delivery history, and send a past delivery again
const deliveries = await client.webhooks.getDeliveries('ws_abc123', 'whk_abc');
await client.webhooks.redeliver('ws_abc123', 'whk_abc', deliveries[0].id);

// Delete
await client.webhooks.delete('ws_abc123', 'whk_abc');

// Verify webhook signature
const isValid = DispatchTickets.webhooks.verifySignature(
  rawBody,
  req.headers['x-dispatch-signature'],
  process.env.WEBHOOK_SECRET!
);
```

### Categories

```typescript
// Create a category
await client.categories.create('ws_abc123', { name: 'Billing', color: '#ef4444' });

// List categories
const categories = await client.categories.list('ws_abc123');

// Get stats
const stats = await client.categories.getStats('ws_abc123');

// Reorder
await client.categories.reorder('ws_abc123', ['cat_1', 'cat_2', 'cat_3']);
```

### Tags

```typescript
// Create a tag
await client.tags.create('ws_abc123', { name: 'urgent', color: '#f59e0b' });

// List tags
const tags = await client.tags.list('ws_abc123');

// Rename or recolor, delete
await client.tags.update('ws_abc123', 'tag_abc', { color: '#ef4444' });
await client.tags.delete('ws_abc123', 'tag_abc');
```

### Statuses

Every brand has the system statuses `open`, `pending`, `resolved` and `closed`, plus any custom ones.

```typescript
// All statuses, system and custom
const statuses = await client.statuses.list('ws_abc123');

// The same list, each with a ticketCount
const stats = await client.statuses.getStats('ws_abc123');
stats.forEach((s) => console.log(s.name, s.ticketCount));
```

### Contacts

The people who open tickets. The SDK resource is still called `client.customers`
(and the type `Customer`); it calls the API's `/contacts` routes.

```typescript
// Create a contact
const contact = await client.customers.create('ws_abc123', {
  email: 'user@example.com',
  name: 'Jane Doe',
});

// List contacts (follows pages for you)
for await (const contact of client.customers.list('ws_abc123', { sort: 'name' })) {
  console.log(contact.email);
}

// Search by name or email
const results = await client.customers.search('ws_abc123', 'jane');

// Get, update, delete
await client.customers.get('ws_abc123', 'cst_abc');
await client.customers.update('ws_abc123', 'cst_abc', { name: 'Jane Smith' });
await client.customers.delete('ws_abc123', 'cst_abc');
```

### Custom Fields

```typescript
// Get all field definitions
const fields = await client.fields.getAll('ws_abc123');

// Get ticket fields
const ticketFields = await client.fields.list('ws_abc123', 'ticket');

// Create a field
await client.fields.create('ws_abc123', 'ticket', {
  key: 'order_id',
  label: 'Order ID',
  type: 'text',
  required: true,
});

// Update a field
await client.fields.update('ws_abc123', 'ticket', 'order_id', {
  required: false,
});

// Delete a field
await client.fields.delete('ws_abc123', 'ticket', 'order_id');
```

### Chat

A chat is a ticket with source `'chat'`, and its messages are comments, so you
list chats with `client.tickets` and reply with `client.comments`.

```typescript
// On your server: vouch for a signed-in user, then pass the token to the widget.
// Their chats are filed under their contact. The token expires after an hour.
const { token } = await client.chat.createIdentityToken('ws_abc123', {
  userId: user.id,
  email: user.email,
  name: user.name,
});

// The visitor behind a chat ticket: still on the page? verified or anonymous?
const visitor = await client.chat.getVisitor('ws_abc123', 'tkt_xyz');
if (visitor.verified) console.log('Signed in as', visitor.verified.email);
else console.log('Anonymous; says they are', visitor.claimedEmail); // never verified

// Live chats only (not yet turned into email tickets)
for await (const chat of client.tickets.list('ws_abc123', { source: 'chat', chatConverted: false })) {
  // ...
}

// Turn a chat into an email ticket (same ticket; replies now go by email)
const result = await client.chat.convert('ws_abc123', 'tkt_xyz', {
  title: 'Refund for order #1234',
  description: 'Customer wants a refund for a damaged item.',
  internalNote: 'Asked for photos in chat',
});
// result.delivery: 'emailed' | 'confirmation_sent' | 'no_email' | 'not_requested'

// A typed (unverified) address gets a confirmation email first; resend it
await client.chat.resendEmailConfirmation('ws_abc123', 'tkt_xyz');
```

#### Chat action buttons

Up to 3 buttons in the widget. When a visitor presses one, Dispatch POSTs a signed
`chat.action` request (`ChatActionPayload`) to your URL. Verify it like a webhook,
with the action's secret.

```typescript
const action = await client.chat.createAction('ws_abc123', {
  label: 'Check order status',
  url: 'https://your-app.com/dispatch/chat-action',
});
console.log('Save this secret:', action.secret); // shown on create and rotate only

await client.chat.listActions('ws_abc123');
await client.chat.updateAction('ws_abc123', action.id, { enabled: false });
await client.chat.rotateActionSecret('ws_abc123', action.id);
await client.chat.deleteAction('ws_abc123', action.id);
```

### Enrichment

Your context endpoint: called when a ticket is created, and what it returns is
shown beside the ticket. Requests are signed like webhooks.

```typescript
// Set it up (a signing secret is generated unless you pass one)
await client.enrichment.upsert('ws_abc123', {
  url: 'https://your-app.com/dispatch/context',
  events: ['ticket.created'],
});
const { secret } = await client.enrichment.revealSecret('ws_abc123');

// Try it without touching any ticket
const result = await client.enrichment.test('ws_abc123');
if (!result.ok) console.error(result.error, result.rawBody);
result.warnings.forEach((w) => console.warn(w)); // what was dropped

// Fetch again for one ticket
await client.enrichment.refresh('ws_abc123', 'tkt_xyz');

// Read, rotate the secret, remove
const config = await client.enrichment.get('ws_abc123'); // null if none
await client.enrichment.rotateSecret('ws_abc123');
await client.enrichment.delete('ws_abc123');
```

### Connect to Dispatch (OAuth for integrations)

For third-party apps: instead of asking a customer to paste an API key, send their
admin to a consent page where they pick which brands your app can reach.

```typescript
import {
  DispatchTickets,
  connectUrl,
  exchangeCode,
  refreshAccessToken,
  IntegrationTokenError,
} from '@dispatchtickets/sdk';

// 1. Send the admin here
const url = connectUrl({
  clientId: process.env.DISPATCH_CLIENT_ID!,
  redirectUri: 'https://your-app.com/dispatch/callback',
  state: csrfToken,
});

// 2. On your callback, swap ?code= for tokens
const tokens = await exchangeCode({
  clientId: process.env.DISPATCH_CLIENT_ID!,
  clientSecret: process.env.DISPATCH_CLIENT_SECRET!,
  code,
  redirectUri: 'https://your-app.com/dispatch/callback',
});
// tokens.access_token (expires_in seconds), tokens.refresh_token, tokens.brand_ids

// 3. Use the access token as the API key
const client = new DispatchTickets({ apiKey: tokens.access_token });
const info = await client.integrations.me(); // { installationId, app, account, brands }

// 4. Rotate before it expires (each refresh token works once)
try {
  const fresh = await refreshAccessToken({
    clientId: process.env.DISPATCH_CLIENT_ID!,
    clientSecret: process.env.DISPATCH_CLIENT_SECRET!,
    refreshToken: tokens.refresh_token,
  });
} catch (error) {
  if (error instanceof IntegrationTokenError) console.log(error.error); // e.g. 'invalid_grant'
}
```

`connectUrl()` also takes `codeChallenge` (PKCE, S256); pass the matching `codeVerifier` to
`exchangeCode()`. An integration token reaches fewer routes than an API key.

## Error Handling

Use type guards for clean error handling:

```typescript
import {
  DispatchTickets,
  isNotFoundError,
  isAuthenticationError,
  isRateLimitError,
  isValidationError,
  isConflictError,
} from '@dispatchtickets/sdk';

try {
  await client.tickets.get('ws_abc123', 'tkt_invalid');
} catch (error) {
  if (isNotFoundError(error)) {
    console.log('Ticket not found');
    console.log('Request ID:', error.requestId); // For debugging with support
  } else if (isAuthenticationError(error)) {
    console.log('Invalid API key');
  } else if (isRateLimitError(error)) {
    console.log(`Rate limited. Retry after ${error.retryAfter} seconds`);
    console.log(`Limit: ${error.limit}, Remaining: ${error.remaining}`);
  } else if (isValidationError(error)) {
    console.log('Validation errors:', error.errors);
  } else if (isConflictError(error)) {
    console.log('Conflict:', error.details); // e.g. a lost ticket claim
  }
}
```

All errors include a `requestId` for debugging with support.

## Webhook Events

Handle webhook events with full type safety:

```typescript
import {
  DispatchTickets,
  parseWebhookEvent,
  isTicketCreatedEvent,
  isTicketUpdatedEvent,
  isCommentCreatedEvent,
  isTicketAwaitingReplyEvent,
  isChatStartedEvent,
  isChatMessageEvent,
  isTicketOverdueEvent,
  isPresenceUpdatedEvent,
} from '@dispatchtickets/sdk';

// Parse and validate webhook payload
const event = parseWebhookEvent(req.body);

// Use type guards for type-safe event handling
if (isTicketCreatedEvent(event)) {
  // event.data is typed as TicketCreatedData
  console.log('New ticket:', event.data.title);
  console.log('Priority:', event.data.priority);
  console.log('Customer:', event.data.customerEmail);
}

if (isTicketUpdatedEvent(event)) {
  // event.data is typed as TicketUpdatedData
  console.log('Ticket updated:', event.data.id);
  console.log('Changed fields:', event.data.changes);
}

if (isCommentCreatedEvent(event)) {
  // event.data is typed as CommentCreatedData
  console.log('New comment on', event.data.ticketNumber);
  console.log('Author:', event.data.comment.authorType);
}

if (isTicketAwaitingReplyEvent(event)) {
  // once at 'warning', once at 'critical'
  console.log(event.data.publicId, 'waiting', event.data.waitingSeconds, 's');
}

if (isChatStartedEvent(event)) {
  // 'verified' only when your server issued an identity token
  console.log('Chat started:', event.data.identity, event.data.body);
}

if (isChatMessageEvent(event)) {
  console.log(`${event.data.from}:`, event.data.message.body);
}

if (isTicketOverdueEvent(event)) {
  console.log(event.data.ticketNumber, 'was due at', event.data.dueAt);
}

// Opt-in: subscribe to 'presence.updated' by name ('*' does not include it)
if (isPresenceUpdatedEvent(event)) {
  console.log(event.data.memberId, 'is now', event.data.status, `(${event.data.reason})`);
}
```

## Webhook Verification

```typescript
import express from 'express';
import { DispatchTickets } from '@dispatchtickets/sdk';

const app = express();

// Use raw body for signature verification
app.use('/webhooks', express.raw({ type: 'application/json' }));

app.post('/webhooks', (req, res) => {
  const signature = req.headers['x-dispatch-signature'] as string;
  const isValid = DispatchTickets.webhooks.verifySignature(
    req.body.toString(),
    signature,
    process.env.WEBHOOK_SECRET!
  );

  if (!isValid) {
    return res.status(401).send('Invalid signature');
  }

  const event = JSON.parse(req.body.toString());
  console.log('Received event:', event.event); // e.g. 'ticket.created'

  res.status(200).send('OK');
});
```

## Testing

Use the custom `fetch` option to mock API responses in tests:

```typescript
import { DispatchTickets } from '@dispatchtickets/sdk';
import { vi } from 'vitest';

const mockFetch = vi.fn().mockResolvedValue({
  ok: true,
  status: 200,
  headers: { get: () => 'application/json' },
  json: () => Promise.resolve([{ id: 'ws_abc123', name: 'Test' }]),
});

const client = new DispatchTickets({
  apiKey: 'sk_test_123',
  fetch: mockFetch,
});

const brands = await client.brands.list();
expect(brands).toHaveLength(1);
expect(mockFetch).toHaveBeenCalled();
```

## Examples

See the `/examples` directory for complete working examples:

- **[express-webhook.ts](./examples/express-webhook.ts)** - Express.js webhook handler with signature verification
- **[nextjs-api-route.ts](./examples/nextjs-api-route.ts)** - Next.js App Router webhook handler
- **[basic-usage.ts](./examples/basic-usage.ts)** - Common SDK operations (tickets, comments, pagination)

## API Documentation

Generate TypeDoc API documentation locally:

```bash
npm run docs
```

This creates a `docs/` folder with HTML documentation for all exported types and methods.

## Links

- [Website](https://dispatchtickets.com)
- [Integration Guide](https://dispatchtickets.com/docs/integration)
- [API Reference (Swagger)](https://api.dispatchtickets.com/docs)
- [GitHub](https://github.com/Epic-Design-Labs/app-dispatchtickets-sdk)
- [Changelog](./CHANGELOG.md)

## License

MIT
