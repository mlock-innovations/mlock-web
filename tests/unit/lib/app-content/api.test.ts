import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-error';
import { fetchAppContent } from '@/lib/app-content/api';

const FAQ = { id: 'f1', questionEn: 'Q?', answerEn: 'A.', questionHi: null, answerHi: null };

describe('fetchAppContent', () => {
  it('asks for the public app content and reads the FAQs and settings', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { faqs: [FAQ], settings: { support_email: 'help@mlock.in' } } });
    const result = await fetchAppContent({ get });
    expect(result.faqs).toEqual([FAQ]);
    expect(result.settings.supportEmail).toBe('help@mlock.in');
  });

  it('sends no login token, because the endpoint is public', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { faqs: [], settings: {} } });
    await fetchAppContent({ get });
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/api/v1/app-content');
  });

  it('refuses an empty answer', async () => {
    const get = vi.fn().mockResolvedValue(undefined);
    await expect(fetchAppContent({ get })).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAppContent({ get })).rejects.toMatchObject({ status: 502 });
  });

  it('refuses an answer with the wrong shape', async () => {
    const get = vi.fn().mockResolvedValue({ success: true, data: { faqs: 'nope', settings: {} } });
    await expect(fetchAppContent({ get })).rejects.toMatchObject({ status: 502 });
  });

  it('passes a failed request on unchanged', async () => {
    const failure = new ApiError(0, 'No connection', undefined, { isNetwork: true });
    const get = vi.fn().mockRejectedValue(failure);
    await expect(fetchAppContent({ get })).rejects.toBe(failure);
  });
});
