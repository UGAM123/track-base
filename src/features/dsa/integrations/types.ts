/**
 * Provider contract for external coding-platform integrations.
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

export interface ExternalProfile {
  providerId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  profileUrl: string;
  stats: ExternalProfileStats | null;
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

export interface ProviderCapabilities {
  profileLookup: boolean;
  submissionImport: boolean;
}

export interface CodingPlatformProvider {
  id: string;
  name: string;
  description: string;
  limitations: string[];
  capabilities: ProviderCapabilities;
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
