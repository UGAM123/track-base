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
