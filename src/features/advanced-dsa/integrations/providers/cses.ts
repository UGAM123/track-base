import { IntegrationProviderError, type CodingPlatformProvider } from '../types';

export const CSES_PROVIDER_ID = 'cses';

export function csesProblemsetUrl(): string {
  return 'https://cses.fi/problemset/';
}

export const csesProvider: CodingPlatformProvider = {
  id: CSES_PROVIDER_ID,
  name: 'CSES',
  description:
    'Import solved CSES Problem Set tasks manually into the review queue using task URLs, task IDs, problem titles, JSON, or saved CSES problemset HTML.',
  limitations: [
    'CSES does not offer a public API or expose a user’s solved task list publicly without a logged-in session.',
    'Automatic username lookup and background sync are intentionally unavailable — TrackBase never asks for your CSES password or session cookie.',
    'Use Manual import below to paste CSES task URLs (https://cses.fi/problemset/task/1694), task IDs, titles, JSON, or saved HTML from your logged-in CSES problemset page.',
  ],
  capabilities: {
    profileLookup: false,
    submissionImport: false,
  },
  profileUrl: csesProblemsetUrl,
  async lookupProfile() {
    throw new IntegrationProviderError(
      'unsupported',
      'CSES does not expose public user profiles for automatic lookup. Use manual import instead.',
    );
  },
  async fetchSubmissions() {
    throw new IntegrationProviderError(
      'unsupported',
      'CSES does not expose a public submissions API. Use manual import instead.',
    );
  },
};
