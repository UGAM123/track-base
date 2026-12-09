import { leetCodeProvider } from './providers/leetcode';

import type { CodingPlatformProvider } from './types';

/**
 * Integration provider registry. Add another coding platform by implementing
 * `CodingPlatformProvider` and listing it here; the DSA module discovers it
 * through this getter instead of importing provider internals.
 */
export const integrationProviders: readonly CodingPlatformProvider[] = [leetCodeProvider];

export const DEFAULT_INTEGRATION_PROVIDER_ID = leetCodeProvider.id;

const providersById = new Map(integrationProviders.map((provider) => [provider.id, provider]));

export function getIntegrationProvider(providerId: string): CodingPlatformProvider | undefined {
  return providersById.get(providerId);
}
