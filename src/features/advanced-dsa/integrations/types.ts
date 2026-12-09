export interface ProviderReference {
  providerId: string;
  externalId: string;
  url: string | null;
  /** Optional human label when the reference came from a URL or API. */
  title?: string;
}

export interface ProviderCapabilities {
  /** The provider exposes a stable public problem URL we can build. */
  supportsLinks: boolean;
  /** Users can always paste an id or URL and track the problem locally. */
  supportsManualEntry: boolean;
  /** A public, documented API is available for read-only lookups. */
  supportsAutomaticLookup: boolean;
  /** Automatic lookup needs a public username or handle. */
  requiresUsername: boolean;
  notes: string;
}

export interface ProviderAdapter {
  id: string;
  name: string;
  homepage: string;
  capabilities: ProviderCapabilities;
  /** Parses a pasted URL or compact reference into a normalized reference. */
  parseReference: (input: string) => ProviderReference | null;
}

export interface ProviderProblem {
  providerId: string;
  externalId: string;
  title: string;
  url: string;
  rating?: number | null;
  tags?: string[];
}

/**
 * Provider contract for external coding-platform submission sync integrations.
 *
 * A provider may only read public data. It must never accept or store a
 * password, session cookie, OAuth token, or scraped authenticated session.
 */
export interface ExternalProfileStats {
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking: number | null;
}

export interface ExternalProfileStatItem {
  label: string;
  value: string | number;
}

export interface ExternalProfile {
  providerId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  profileUrl: string;
  stats: ExternalProfileStats | null;
  statItems?: ExternalProfileStatItem[];
}

export interface ExternalSubmission {
  externalId: string;
  slug: string;
  title: string;
  number: string | null;
  difficulty: string | null;
  status: string;
  language: string | null;
  submittedAt: string;
  raw: Record<string, unknown>;
}

export interface SyncProviderCapabilities {
  profileLookup: boolean;
  submissionImport: boolean;
}

export interface CodingPlatformProvider {
  id: string;
  name: string;
  usernameLabel?: string;
  description: string;
  limitations: string[];
  capabilities: SyncProviderCapabilities;
  profileUrl(username: string): string;
  lookupProfile(username: string): Promise<ExternalProfile | null>;
  fetchSubmissions(username: string, limit?: number): Promise<ExternalSubmission[]>;
}

export type IntegrationProviderErrorCode =
  'not-configured' | 'network' | 'rate-limited' | 'not-found' | 'invalid-response' | 'unsupported';

export class IntegrationProviderError extends Error {
  readonly code: IntegrationProviderErrorCode;
  readonly retryable: boolean;

  constructor(code: IntegrationProviderErrorCode, message: string, retryable = false) {
    super(message);
    this.name = 'IntegrationProviderError';
    this.code = code;
    this.retryable = retryable;
  }
}
