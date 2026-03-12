/** Rate limit status for a single time window. */
export interface RateLimitWindow {
  limit: number | null;
  current: number | null;
  approachingLimit: boolean;
}

/** Rate limit status across all time windows. */
export interface RateLimit {
  enabled: boolean;
  perMinute: RateLimitWindow;
  perHour: RateLimitWindow;
  perDay: RateLimitWindow;
}

/** Result from a postal code lookup. */
export interface LookupResult {
  /** City or place name. */
  city: string;
  /** Full state/region name (may be empty for non-US). */
  state: string;
  /** State abbreviation, e.g. "CA" (may be empty for non-US). */
  stateAbbreviation: string;
  /** Remaining account balance in USD. */
  balance: number;
  /** Current rate limit status. */
  rateLimit: RateLimit;
  /** Complete raw API response. */
  raw: Record<string, unknown>;
}

/** Result from postal code validation. */
export interface ValidateResult {
  /** Whether the postal code exists. */
  valid: boolean;
  /** The postal code that was validated. */
  postalCode: string;
  /** Remaining account balance in USD. */
  balance: number;
  /** Current rate limit status. */
  rateLimit: RateLimit;
  /** Complete raw API response. */
  raw: Record<string, unknown>;
}

/** Result from a city search. */
export interface CitySearchResult {
  /** List of postal codes matching the city search. */
  postalCodes: string[];
  /** Remaining account balance in USD. */
  balance: number;
  /** Current rate limit status. */
  rateLimit: RateLimit;
  /** Complete raw API response. */
  raw: Record<string, unknown>;
}

/** Result from a metazip (rich metadata) lookup. */
export interface MetazipResult {
  /** All metadata fields returned by the API. */
  meta: Record<string, unknown>;
  /** The queried postal code. */
  postalCode: string;
  /** City/place name. */
  city: string;
  /** Latitude coordinate. */
  latitude: number | null;
  /** Longitude coordinate. */
  longitude: number | null;
  /** Remaining account balance in USD. */
  balance: number;
  /** Current rate limit status. */
  rateLimit: RateLimit;
  /** Complete raw API response. */
  raw: Record<string, unknown>;
}

/** Options for constructing the PostalDataPI client. */
export interface PostalDataPIOptions {
  /** Your PostalDataPI API key. */
  apiKey: string;
  /** API base URL. Override for staging or local development. */
  baseUrl?: string;
  /** Request timeout in milliseconds. Default: 10000. */
  timeout?: number;
}
