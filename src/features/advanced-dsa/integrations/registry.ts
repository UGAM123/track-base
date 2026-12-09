import { LEETCODE_PROVIDER_ID, leetCodeProvider } from './providers/leetcode';

import type { CodingPlatformProvider } from './types';

export const integrationProviders: CodingPlatformProvider[] = [leetCodeProvider];

export const DEFAULT_INTEGRATION_PROVIDER_ID = LEETCODE_PROVIDER_ID;

export function getIntegrationProvider(providerId: string): CodingPlatformProvider | undefined {
  return integrationProviders.find((provider) => provider.id === providerId);
}
