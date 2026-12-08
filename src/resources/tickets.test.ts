import { describe, it, expect, vi } from 'vitest';
import { DispatchTickets } from '../client.js';

// Responses shaped exactly as the API sends them: pagination.nextCursor.
const page = (ids: string[], nextCursor: string | null, extra: object = {}) =>
  new Response(JSON.stringify({ data: ids.map((id) => ({ id })), pagination: { hasMore: nextCursor !== null, nextCursor, ...extra } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

const clientWith = (fetchFn: ReturnType<typeof vi.fn>) =>
  new DispatchTickets({ apiKey: 'sk_test_123', fetch: fetchFn as unknown as typeof fetch, maxRetries: 0 });

describe('tickets.list', () => {
  it('follows nextCursor through every page', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(page(['tkt_1', 'tkt_2'], 'tkt_2'))
      .mockResolvedValueOnce(page(['tkt_3'], null));
    const ids: string[] = [];
    for await (const t of clientWith(fetchFn).tickets.list('br_1')) ids.push(t.id);
    expect(ids).toEqual(['tkt_1', 'tkt_2', 'tkt_3']);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(String(fetchFn.mock.calls[1][0])).toContain('cursor=tkt_2');
  });

  it('stops instead of refetching page 1 when a page says hasMore but gives no cursor', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: 'tkt_1' }], pagination: { hasMore: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    const ids: string[] = [];
    for await (const t of clientWith(fetchFn).tickets.list('br_1')) ids.push(t.id);
    expect(ids).toEqual(['tkt_1']);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('tickets.listPage', () => {
  it('sends page and includeTotal, and returns the total', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(page(['tkt_101'], 'tkt_101', { total: 340 }));
    const res = await clientWith(fetchFn).tickets.listPage('br_1', { status: 'active', limit: 50, page: 3, includeTotal: true });
    const url = String(fetchFn.mock.calls[0][0]);
    expect(url).toContain('page=3');
    expect(url).toContain('includeTotal=true');
    expect(res.pagination).toMatchObject({ hasMore: true, nextCursor: 'tkt_101', total: 340 });
  });
});
