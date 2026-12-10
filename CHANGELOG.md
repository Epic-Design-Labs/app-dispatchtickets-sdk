# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.18.0] - 2026-12-10

### Fixed

- `TicketStatus` now accepts a custom status key as well as `open`/`pending`/`resolved`/`closed`, so `tickets.create/update({ status: 'awaiting_parts' })` and ticket objects carrying a custom status type-check. The API has accepted custom keys active on the brand (and rejects unknown ones with a 400). The system keys are still offered by autocomplete and exported as `SystemTicketStatus`.
- `CreateCommentInput.setStatus` is typed `'open' | 'pending' | 'resolved'`, the values the API accepts.

## [0.17.0] - 2026-12-10

### Fixed

- `tags.merge()` called `/brands/:b/tags/:targetTagId/merge`, which does not exist, so every call failed with 404. It now calls `POST /brands/:b/tags/merge` with `{ sourceTagIds, targetTagId }`. The method's arguments are unchanged.
- `AccountUsage` now matches what `GET /accounts/me/usage` returns: `plan`, `ticketCountThisMonth`, `billingPeriodStartedAt`. The old fields (`ticketsThisMonth`, `ticketsTotal`, `brandsCount`, `plan.ticketLimit`) were never sent and always read as `undefined`.
- `Account` drops `stackbeCustomerId` / `stackbeOrganizationId` (never sent) and adds `name`, `email` and `plan`.
- Custom fields: `EntityType` accepts `'contact'`, the name the API uses. The old `'customer'` is still accepted and is sent as `'contact'`, so calls that used it now work instead of failing. `FieldDefinitions` has `contact` instead of `customer`, matching the response.

- `examples/basic-usage.ts` set the requester through fields the API rejects and updated tags by id; it now uses `customFields.requesterEmail` / `requesterName` and tag names.

### Added

- LICENSE file (MIT, as `package.json` already declared).

## [0.16.0] - 2026-12-08

### Added

- `tickets.listPage()` takes `page` (numbered pages, starting at 1; use instead of `cursor`)
  and `includeTotal` (adds `pagination.total`, the number of matching tickets).
- `pagination.nextCursor` and `pagination.total` on list responses.

### Fixed

- `tickets.list()`, `customers.list()` and `collectAll()` read `pagination.cursor`, which the API
  never sends, so any list longer than one page fetched page 1 again and again. They now follow
  `nextCursor`, and stop if a page claims more but gives no cursor.
- `customers.*` called `/customers`, which the API no longer serves (it is `/contacts`), so
  every call failed with 404. They now call `/contacts`.
- `attachments.upload()` read an `attachmentId` the API never returns, so it confirmed
  `undefined`. `InitiateUploadResponse` now matches the API: `{ attachment, uploadUrl, expiresAt }`;
  the attachment id is `attachment.id`.

### Changed

- The default `baseUrl` for `DispatchTickets` and `DispatchPortal` is now
  `https://api.dispatchtickets.com/v1` (was the `onrender.com` host, which still works).
- `InitiateUploadResponse` fields changed as above. Code reading `attachmentId` or `expiresIn`
  from `attachments.initiateUpload()` must read `attachment.id` and `expiresAt` instead; it never
  received a value before.

### Deprecated

- `pagination.cursor`: read `nextCursor`.

## [0.15.0] - 2026-11-12

### Added

- Connect to Dispatch, for third-party integrations: `connectUrl()` builds the consent link a
  customer's admin approves (they pick the brands), `exchangeCode()` swaps the returned code
  for tokens, and `refreshAccessToken()` rotates them. Use the access token as the client's
  `apiKey`. Errors from the token endpoint throw `IntegrationTokenError` with the OAuth
  `error` code.
- `client.integrations.me()`: which account and brands an integration's token reaches.

## [0.14.0] - 2026-11-12

### Added

- `presence.updated` webhook event: `PresenceUpdatedData`, `PresenceUpdatedEvent`,
  `isPresenceUpdatedEvent()`, and `parseWebhookEvent()` accepts it. It fires when a member's
  effective status on a brand changes, including when their heartbeat lapses (`reason:
  'expired'`) and when they come back (`'heartbeat'`). It is opt-in: a webhook subscribed to
  `'*'` does not receive it.
- `client.webhooks.redeliver(brandId, webhookId, deliveryId)`: send a past delivery again.
- `client.webhooks.update(brandId, webhookId, { url?, events?, enabled? })`: re-enabling an
  auto-disabled webhook clears its failure count.
- Chat widget buttons configured per brand: `client.chat.listActions()`, `createAction()`,
  `updateAction()`, `deleteAction()`, `rotateActionSecret()`, and the `ChatActionPayload` type
  for the signed `chat.action` call Dispatch makes when a visitor presses one.

### Changed

- `activeCount` on presence is now counted by Dispatch (live chats assigned to the member on
  that brand). `SetPresenceInput.activeCount` is deprecated and ignored.

## [0.13.0] - 2026-11-12

### Fixed

- Every call failed on Cloudflare Workers (and some other edge runtimes) with
  `TypeError: Illegal invocation`: the client stored the global `fetch` and called it as its
  own method. The default fetch is now called unbound. Passing `fetch` yourself still works.

### Added

- The brand chat settings on `UpdateBrandInput`: `chatEnabled`, `chatAllowedOrigins`,
  `chatGreeting`, `chatOfflineMessage`, `chatEmailFollowUp`, `chatAutoConvert`,
  `chatHoursEnabled`, `chatHours`, `chatAlertWarningSeconds`, `chatAlertCriticalSeconds`,
  plus the `ChatEmailFollowUp` and `ChatHours` types.
- `ifUnassigned` on `UpdateTicketInput`: claim a ticket only if nobody holds it. A lost
  claim throws `ConflictError`, which now carries the response body on `details`
  (`details.assigneeId` is the current assignee).

### Changed

- `WebhookEventName` now lists the events the API actually sends (the same set as
  `WebhookEventType`), plus the `comment.created` alias and `'*'`. It used to offer
  `ticket.deleted`, `comment.updated`, `comment.deleted`, `attachment.created` and
  `attachment.deleted`, which never fired; the API now rejects unknown names when a webhook
  is created, so code that passed one gets a type error instead of a silent subscription.

## [0.12.0] - 2026-10-30

### Added

- `cc` on `Ticket`, `CreateTicketInput` and `UpdateTicketInput`: people copied on every
  customer email about the ticket (max 20). On update the list replaces the old one.

## [0.11.0] - 2026-10-28

### Added

- `client.chat.convert()`: turn a chat into an email ticket (same ticket), and
  `client.chat.resendEmailConfirmation()`
- `emailConfirmation` on `ChatVisitor`
- `chatConvertedAt` on `Ticket` and on `ticket.updated` event data, and the `chatConverted`
  filter on `tickets.list()` (`false` = live chats only)
- `client.webhooks.revealSecret()`; `secretPreview` and `hasSecret` on `Webhook`

### Changed

- `client.webhooks.create()` returns `CreatedWebhook`, which carries `secret`. `list()` and
  `get()` never did return a usable secret from the API: it comes back masked as
  `secretPreview`. A secret must be 16-256 characters.

## [0.10.0] - 2026-10-28

### Added

- `'live'` in `TicketSource`
- `sourceId` filter on `tickets.list()`. A chat ticket's `sourceId` is its chat session id,
  so a widget action that only has the session can find the ticket.
- `sourceId` and `customFields` on `ticket.created` and `ticket.updated` event data, and
  `source` on `ticket.updated`

## [0.9.0] - 2026-10-20

### Added

- `client.chat`: `getVisitor()` (presence and identity of a chat ticket's visitor) and
  `createIdentityToken()` (verify a signed-in user for the chat widget)
- `client.enrichment`: `get`, `upsert`, `delete`, `rotateSecret`, `revealSecret`, `test`, `refresh`
- Presence on `client.brands`: `getPresence()`, `setPresence()`, `listPresence()`
- Webhook events `chat.started` and `chat.message`, with `isChatStartedEvent` and
  `isChatMessageEvent`. `parseWebhookEvent` used to reject them as unknown.
- Webhook events `ticket.overdue` and `ticket.awaiting_reply`, with `isTicketOverdueEvent` and
  `isTicketAwaitingReplyEvent` (also rejected as unknown before)
- `'chat'` in `TicketSource`

## [0.5.0] - 2026-01-10

### Added

- **Request/Response Hooks** - Callbacks for observability, logging, and custom behavior
  ```typescript
  const client = new DispatchTickets({
    apiKey: 'sk_live_...',
    hooks: {
      onRequest: (ctx) => console.log(`→ ${ctx.method} ${ctx.url}`),
      onResponse: (ctx) => console.log(`← ${ctx.status} (${ctx.durationMs}ms)`),
      onError: (error, ctx) => Sentry.captureException(error),
      onRetry: (ctx, error, delayMs) => console.log(`Retrying in ${delayMs}ms`),
    },
  });
  ```

- **AbortController Support** - Cancel requests with an abort signal
  ```typescript
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 5000);

  try {
    await client.tickets.listPage('ws_abc', {}, { signal: controller.signal });
  } catch (error) {
    if (error.message.includes('aborted')) {
      console.log('Request cancelled');
    }
  }
  ```

- **Fine-grained Retry Configuration** - Customize retry behavior per client
  ```typescript
  const client = new DispatchTickets({
    apiKey: 'sk_live_...',
    retry: {
      maxRetries: 5,
      retryableStatuses: [429, 500, 502, 503, 504],
      retryOnNetworkError: true,
      retryOnTimeout: true,
      initialDelayMs: 500,
      maxDelayMs: 60000,
      backoffMultiplier: 2,
      jitter: 0.25,
    },
  });
  ```

- **TypeDoc API Documentation** - Generate API docs with `npm run docs`
  - All public methods now have comprehensive JSDoc comments
  - Includes examples, parameter descriptions, and return types
  - Run `npm run docs` to generate HTML documentation

- **Enhanced JSDoc Comments** - Rich IDE tooltips and autocomplete
  - All resources, methods, and types are fully documented
  - Examples included in documentation

### Changed

- `maxRetries` option is now deprecated in favor of `retry.maxRetries` for fine-grained control

## [0.4.0] - 2026-01-10

### Added

- **Request ID in errors** - All API errors now include `requestId` for debugging with support
  ```typescript
  try {
    await client.tickets.get(brandId, 'invalid');
  } catch (error) {
    if (isNotFoundError(error)) {
      console.log('Request ID:', error.requestId);
    }
  }
  ```

- **Rate limit info** - Full rate limit details in `RateLimitError` and accessible via `client` after requests
  - `error.limit` - Maximum requests allowed
  - `error.remaining` - Remaining requests in window
  - `error.reset` - Unix timestamp when limit resets

- **Error type guards** - Runtime type checking for all error classes
  - `isDispatchTicketsError()`, `isAuthenticationError()`, `isRateLimitError()`
  - `isValidationError()`, `isNotFoundError()`, `isConflictError()`
  - `isServerError()`, `isTimeoutError()`, `isNetworkError()`
  ```typescript
  import { isNotFoundError, isValidationError } from '@dispatchtickets/sdk';

  try {
    await client.tickets.get(brandId, ticketId);
  } catch (error) {
    if (isNotFoundError(error)) {
      console.log('Ticket not found');
    } else if (isValidationError(error)) {
      console.log('Validation errors:', error.errors);
    }
  }
  ```

## [0.3.0] - 2026-01-10

### Added

- **Typed webhook events** - Full TypeScript types for webhook payloads
  - `TicketCreatedEvent`, `TicketUpdatedEvent`, `CommentCreatedEvent`
  - Type guards: `isTicketCreatedEvent()`, `isTicketUpdatedEvent()`, `isCommentCreatedEvent()`
  - `parseWebhookEvent()` - Parse and validate webhook payloads with full type inference
  ```typescript
  const event = parseWebhookEvent(req.body);
  if (isTicketCreatedEvent(event)) {
    console.log(event.data.title); // Fully typed!
  }
  ```

- **Examples** - Real-world usage examples in `/examples`
  - `express-webhook.ts` - Express.js webhook handler with signature verification
  - `nextjs-api-route.ts` - Next.js App Router webhook handler
  - `basic-usage.ts` - Common SDK operations (tickets, comments, pagination)

- **Inbound email helper** - Get inbound email addresses for brands
  ```typescript
  const email = client.brands.getInboundEmail('br_123');
  // Returns: br_123@inbound.dispatchtickets.com
  ```

## [0.2.0] - 2026-01-10

### Added

- **Accounts resource** - Manage current account, usage stats, and API keys
  - `client.accounts.me()` - Get current account
  - `client.accounts.getUsage()` - Get usage statistics
  - `client.accounts.listApiKeys()` - List API keys
  - `client.accounts.createApiKey()` - Create new API key
  - `client.accounts.updateApiKeyScope()` - Update API key brand scope
  - `client.accounts.revokeApiKey()` - Revoke an API key

- **Custom fetch support** - Inject custom fetch implementation for testing/mocking
  ```typescript
  const client = new DispatchTickets({
    apiKey: 'sk_...',
    fetch: myCustomFetch,
  });
  ```

- **Test suite** - Comprehensive tests using Vitest
  - Error classes tests
  - HTTP client tests (retry logic, error handling)
  - Webhook signature verification tests
  - Pagination iterator tests
  - Client initialization tests

- **CI/CD workflows**
  - Automated testing on push/PR (Node 18, 20, 22)
  - Automated npm publishing on version tags

## [0.1.0] - 2026-01-10

### Added

- Initial release
- **Client** - Main `DispatchTickets` class with configurable options
  - `apiKey` - Required API key
  - `baseUrl` - Custom API base URL
  - `timeout` - Request timeout (default 30s)
  - `maxRetries` - Retry count (default 3)
  - `debug` - Enable request logging

- **Resources**
  - `brands` - Brand/workspace management (list, get, create, update, delete)
  - `tickets` - Ticket operations with async pagination
  - `comments` - Comment CRUD
  - `attachments` - File upload with presigned URLs
  - `webhooks` - Webhook subscription management
  - `categories` - Category management
  - `tags` - Tag management
  - `customers` - Customer management
  - `fields` - Custom field definitions

- **Error classes**
  - `DispatchTicketsError` - Base error class
  - `AuthenticationError` - 401 errors
  - `RateLimitError` - 429 errors with retry-after
  - `ValidationError` - 400/422 errors with field details
  - `NotFoundError` - 404 errors
  - `ConflictError` - 409 errors
  - `ServerError` - 5xx errors
  - `TimeoutError` - Request timeout
  - `NetworkError` - Network failures

- **Utilities**
  - `DispatchTickets.webhooks.verifySignature()` - HMAC-SHA256 webhook verification
  - `DispatchTickets.webhooks.generateSignature()` - Generate signatures for testing
  - Async pagination iterator for ticket listing
  - Automatic retry with exponential backoff

- **Build**
  - Dual ESM/CJS output
  - TypeScript declarations
  - Zero runtime dependencies
