import { ATCODER_PROVIDER_ID, atCoderProvider } from './providers/atcoder';
import { CODEFORCES_PROVIDER_ID, codeforcesProvider } from './providers/codeforces';
import { CSES_PROVIDER_ID, csesProvider } from './providers/cses';
import { LEETCODE_PROVIDER_ID, leetCodeProvider } from './providers/leetcode';

import type { CodingPlatformProvider } from './types';

export { ATCODER_PROVIDER_ID, CODEFORCES_PROVIDER_ID, CSES_PROVIDER_ID, LEETCODE_PROVIDER_ID };

export const integrationProviders: CodingPlatformProvider[] = [
  leetCodeProvider,
  codeforcesProvider,
  atCoderProvider,
  csesProvider,
];

export const DEFAULT_INTEGRATION_PROVIDER_ID = LEETCODE_PROVIDER_ID;

export function getIntegrationProvider(providerId: string): CodingPlatformProvider | undefined {
  return integrationProviders.find((provider) => provider.id === providerId);
}

export function isManualOnlyProvider(provider: CodingPlatformProvider | undefined): boolean {
  if (!provider) {
    return false;
  }

  return !provider.capabilities.profileLookup && !provider.capabilities.submissionImport;
}
