import { parseAppContent } from '@/lib/app-content/parse';
import type { AppContent } from '@/lib/app-content/parse';
import type { Api } from '@/lib/create-api';

/**
 * Loads the FAQs and contact settings the admin panel manages.
 * Public endpoint, so no login token is sent.
 */
export async function fetchAppContent(api: Pick<Api, 'get'>): Promise<AppContent> {
  const response = await api.get<{ readonly data?: unknown } | undefined>('/api/v1/app-content');
  return parseAppContent(response?.data);
}
