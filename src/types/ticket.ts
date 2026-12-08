import type { Link, TicketSource, TicketStatus, TicketPriority, SortOrder } from './common.js';
import type { Category } from './category.js';
import type { Tag } from './tag.js';
import type { Customer } from './customer.js';

/**
 * Ticket resource
 */
export interface Ticket {
  id: string;
  brandId: string;
  ticketNumber: number;
  title: string;
  body?: string;
  status: TicketStatus;
  priority: TicketPriority;
  assigneeId?: string;
  createdBy?: string;
  customerId?: string;
  customer?: Customer;
  categoryId?: string;
  category?: Category;
  tags?: Tag[];
  /** People copied on every customer email about this ticket. Email only: no portal access. */
  cc?: string[];
  links?: Link[];
  customFields?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  source: TicketSource;
  sourceId?: string;
  sourceData?: Record<string, unknown>;
  /**
   * When a chat was turned into an email ticket (`client.chat.convert()`, the
   * visitor asking for email, or the brand's auto-convert). From then on it
   * isn't a live chat: replies go by email. Null for a live chat.
   */
  chatConvertedAt?: string | null;
  commentCount: number;
  attachmentCount: number;
  isSpam: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  mergedIntoId?: string;
}

/**
 * Input for creating a ticket
 */
export interface CreateTicketInput {
  title: string;
  body?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: string;
  createdBy?: string;
  categoryId?: string;
  tags?: string[];
  /** Copied on every customer email about this ticket (max 20; the requester is dropped) */
  cc?: string[];
  links?: Link[];
  customFields?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  source?: TicketSource;
  sourceId?: string;
  sourceData?: Record<string, unknown>;
  notifyCustomer?: boolean;
}

/**
 * Input for updating a ticket
 */
export interface UpdateTicketInput {
  title?: string;
  body?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  assigneeId?: string | null;
  /**
   * Claim instead of assign: set `assigneeId` only if the ticket is still
   * unassigned (or already assigned to that same id, so a retry succeeds).
   * Otherwise nothing in the update is applied and it throws a `ConflictError`
   * whose `details.assigneeId` is the current assignee. Requires `assigneeId`.
   */
  ifUnassigned?: boolean;
  categoryId?: string | null;
  tags?: string[];
  /** Replaces the ticket's CC list; `[]` clears it */
  cc?: string[];
  links?: Link[];
  customFields?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  isSpam?: boolean;
}

/**
 * Filters for listing tickets
 */
export interface ListTicketsFilters {
  status?: TicketStatus | TicketStatus[] | 'active';
  priority?: TicketPriority;
  assigneeId?: string;
  customerId?: string;
  customerEmail?: string;
  createdBy?: string;
  createdAfter?: string;
  createdBefore?: string;
  hasAttachments?: boolean;
  isSpam?: boolean;
  search?: string;
  categoryId?: string;
  tagIds?: string[];
  source?: TicketSource;
  /** The source's own id. For a chat ticket, the chat session id. */
  sourceId?: string;
  /** With `source: 'chat'`: `false` for live chats only, `true` for chats turned into tickets */
  chatConverted?: boolean;
  sort?: 'createdAt' | 'updatedAt' | 'priority';
  order?: SortOrder;
  limit?: number;
  cursor?: string;
  /** Page number, starting at 1. Use instead of `cursor`; sending both is a 400. */
  page?: number;
  /** Also return `pagination.total`, the number of matching tickets. Costs the API an extra count. */
  includeTotal?: boolean;
}

/**
 * Options for creating a ticket
 */
export interface CreateTicketOptions {
  idempotencyKey?: string;
}

/**
 * Input for merging tickets
 */
export interface MergeTicketsInput {
  sourceTicketIds: string[];
}

/**
 * Result of a bulk action
 */
export interface BulkActionResult {
  success: boolean;
  count: number;
}
