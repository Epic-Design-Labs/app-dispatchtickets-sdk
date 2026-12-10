import type { WebhookEventType } from './events.js';

/**
 * Pagination response wrapper
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    hasMore: boolean;
    /** Pass as `cursor` to get the next page. Null on the last page. */
    nextCursor?: string | null;
    /** Matching items in total. Only when the request asked for it (`includeTotal`). */
    total?: number;
    /** @deprecated The API never sends this; read `nextCursor`. */
    cursor?: string;
  };
}

/**
 * Link object for ticket/comment links
 */
export interface Link {
  url: string;
  title?: string;
  type?: string;
}

/**
 * Ticket source channels
 */
export type TicketSource =
  | 'api'
  | 'web'
  | 'email'
  | 'chat'
  | 'live'
  | 'slack'
  | 'sms'
  | 'discord'
  | 'instagram'
  | 'twitter'
  | 'whatsapp'
  | 'custom';

/**
 * Ticket status values
 */
/** The four statuses every brand has */
export type SystemTicketStatus = 'open' | 'pending' | 'resolved' | 'closed';

/**
 * A ticket's status key: one of the system statuses, or a custom status key
 * active on the brand (see `statuses.list()`). The API rejects unknown keys
 * with a 400. `(string & {})` keeps editor autocomplete for the system keys.
 */
export type TicketStatus = SystemTicketStatus | (string & {});

/**
 * Ticket priority values
 */
export type TicketPriority = 'low' | 'normal' | 'medium' | 'high' | 'urgent';

/**
 * Comment author types
 */
export type AuthorType = 'CUSTOMER' | 'AGENT' | 'SYSTEM';

/**
 * Attachment status values
 */
export type AttachmentStatus = 'PENDING' | 'UPLOADED' | 'FAILED';

/**
 * What a webhook can subscribe to: any event the API sends, the
 * `comment.created` alias of `ticket.comment.created`, or `'*'` for all.
 * The API rejects any other name on create.
 */
export type WebhookEventName = WebhookEventType | 'comment.created' | '*';

/**
 * Custom field types
 */
export type FieldType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'date'
  | 'select'
  | 'multiselect'
  | 'url'
  | 'array'
  | 'object';

/**
 * Entity types for custom fields.
 *
 * `'customer'` is the old name for `'contact'`. It is still accepted and is
 * sent to the API as `'contact'`.
 */
export type EntityType = 'ticket' | 'contact' | 'company' | 'customer';

/**
 * Bulk action types
 */
export type BulkAction =
  | 'spam'
  | 'resolve'
  | 'close'
  | 'delete'
  | 'assign'
  | 'setCategory'
  | 'setTags';

/**
 * Sort order
 */
export type SortOrder = 'asc' | 'desc';
