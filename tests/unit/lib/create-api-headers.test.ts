import { describe, expect, it, vi } from 'vitest';
import { createApi, type FetchFn } from '@/lib/create-api';

function setup() {
  const fetchImpl = vi.fn<FetchFn>(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
  const api = createApi({ baseUrl: 'https://api.test', fetchImpl });
  return { api, fetchImpl };
}

function sentHeaders(fetchImpl: ReturnType<typeof setup>['fetchImpl']): Record<string, string> {
  const init = fetchImpl.mock.calls[0]?.[1];
  return (init?.headers ?? {}) as Record<string, string>;
}

describe('createApi extra request headers', () => {
  it('sends an extra header on post', async () => {
    const { api, fetchImpl } = setup();
    await api.post('/x', { a: 1 }, 'tok', { headers: { 'Idempotency-Key': 'key-1' } });
    const headers = sentHeaders(fetchImpl);
    expect(headers['Idempotency-Key']).toBe('key-1');
    expect(headers['Authorization']).toBe('Bearer tok');
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('sends an extra header on patch', async () => {
    const { api, fetchImpl } = setup();
    await api.patch('/x', { a: 1 }, 'tok', { headers: { 'X-Test': 'yes' } });
    expect(sentHeaders(fetchImpl)['X-Test']).toBe('yes');
  });

  it('never lets a caller replace the login token or the content type', async () => {
    const { api, fetchImpl } = setup();
    await api.post('/x', { a: 1 }, 'tok', { headers: { Authorization: 'Bearer evil', 'Content-Type': 'text/plain' } });
    const headers = sentHeaders(fetchImpl);
    expect(headers['Authorization']).toBe('Bearer tok');
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('sends nothing extra when no options are given', async () => {
    const { api, fetchImpl } = setup();
    await api.post('/x', { a: 1 }, 'tok');
    expect(Object.keys(sentHeaders(fetchImpl)).sort()).toEqual(['Authorization', 'Content-Type']);
  });

  it('does not change the headers object the caller passed in', async () => {
    const { api } = setup();
    const headers = Object.freeze({ 'Idempotency-Key': 'key-1' });
    await expect(api.post('/x', { a: 1 }, 'tok', { headers })).resolves.toBeTruthy();
  });
});
