import { describe, it, expect, vi, afterEach } from 'vitest';
import { DispatchTickets } from '../client.js';
import { DispatchPortal } from '../portal.js';

// Responses shaped exactly as the API sends them.
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const clientWith = (fetchFn: ReturnType<typeof vi.fn>) =>
  new DispatchTickets({ apiKey: 'sk_live_123', fetch: fetchFn as unknown as typeof fetch, maxRetries: 0 });

afterEach(() => vi.unstubAllGlobals());

describe('customers resource', () => {
  it('calls the /contacts routes the API serves', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(json({ data: [{ id: 'cst_1' }], pagination: { hasMore: false, nextCursor: null } }))
      .mockResolvedValueOnce(json({ id: 'cst_1' }))
      .mockResolvedValueOnce(json([{ id: 'cst_1' }]));
    const client = clientWith(fetchFn);

    await client.customers.listPage('ws_1');
    await client.customers.get('ws_1', 'cst_1');
    await client.customers.search('ws_1', 'ada');

    const urls = fetchFn.mock.calls.map((c) => String(c[0]));
    expect(urls[0]).toContain('/brands/ws_1/contacts');
    expect(urls[1]).toContain('/brands/ws_1/contacts/cst_1');
    expect(urls[2]).toContain('/brands/ws_1/contacts/search');
    expect(urls.some((u) => u.includes('/customers'))).toBe(false);
  });
});

describe('attachments.upload', () => {
  it('confirms the attachment id the API returns', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(
        json({ attachment: { id: 'att_1', status: 'PENDING' }, uploadUrl: 'https://r2.example/put', expiresAt: '2026-12-09T10:00:00.000Z' }),
      )
      .mockResolvedValueOnce(json({ id: 'att_1', status: 'UPLOADED' }));
    const put = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', put);

    const result = await clientWith(fetchFn).attachments.upload(
      'ws_1', 'tkt_1', Buffer.from('hello'), 'hello.txt', 'text/plain',
    );

    expect(String(put.mock.calls[0][0])).toBe('https://r2.example/put');
    expect(String(fetchFn.mock.calls[1][0])).toContain('/attachments/att_1/confirm');
    expect(result.id).toBe('att_1');
  });
});

describe('default host', () => {
  it('uses the canonical API host', async () => {
    const fetchFn = vi.fn().mockResolvedValue(json([]));
    await clientWith(fetchFn).brands.list();
    expect(String(fetchFn.mock.calls[0][0])).toMatch(/^https:\/\/api\.dispatchtickets\.com\/v1\//);

    const portalFetch = vi.fn().mockResolvedValue(json({ data: [], pagination: { hasMore: false, nextCursor: null } }));
    const portal = new DispatchPortal({ token: 't', fetch: portalFetch as unknown as typeof fetch });
    await portal.tickets.list();
    expect(String(portalFetch.mock.calls[0][0])).toMatch(/^https:\/\/api\.dispatchtickets\.com\/v1\//);
  });
});
