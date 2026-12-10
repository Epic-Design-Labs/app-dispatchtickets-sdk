/**
 * Account represents the organization/company using Dispatch Tickets
 */
export interface Account {
  id: string;
  name: string;
  email: string;
  plan: AccountPlan;
  createdAt: string;
  updatedAt: string;
}

/**
 * Plan the account is on
 */
export type AccountPlan = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE';

/**
 * Usage statistics for the account
 */
export interface AccountUsage {
  plan: AccountPlan;
  /** Tickets created in the current billing period */
  ticketCountThisMonth: number;
  /** ISO timestamp the current billing period started */
  billingPeriodStartedAt: string;
}

/**
 * API key for programmatic access
 */
export interface ApiKey {
  id: string;
  name: string;
  keyPreview: string;
  allBrands: boolean;
  brandIds: string[];
  lastUsedAt: string | null;
  createdAt: string;
}

/**
 * API key with the full key value (only returned on creation)
 */
export interface ApiKeyWithSecret extends ApiKey {
  key: string;
}

/**
 * Input for creating an API key
 */
export interface CreateApiKeyInput {
  name: string;
  /**
   * If true, the API key can access all brands (current and future)
   */
  allBrands?: boolean;
  /**
   * Specific brand IDs this key can access (ignored if allBrands is true)
   */
  brandIds?: string[];
}

/**
 * Input for updating API key scope
 */
export interface UpdateApiKeyScopeInput {
  allBrands?: boolean;
  brandIds?: string[];
}
