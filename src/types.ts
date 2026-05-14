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

/** A single record in a bulk-validate request. */
export interface BulkValidateInput {
  /** The postal code to validate. */
  postalCode: string;
  /** ISO 3166-1 alpha-2 country code (case-insensitive). */
  countryCode: string;
}

/** A single result row in a bulk-validate response. */
export interface BulkValidateRecord {
  /** The postal code from the input (echoed). */
  postalCode: string;
  /** ISO 3166-1 alpha-2 country code (uppercased). */
  countryCode: string;
  /** Whether this postal code exists in the country's dataset. */
  valid: boolean;
  /** Canonical key when valid (e.g. "SW1A" for GB outcode), or null when invalid. */
  normalized: string | null;
  /** Why the record is invalid: null when valid, "not_found", "invalid_format", or "unknown_country". */
  reason: null | "not_found" | "invalid_format" | "unknown_country";
}

/** Result from a bulk-validate request. */
export interface BulkValidateResult {
  /** One record per input, same order as the request. */
  results: BulkValidateRecord[];
  /** Total cost of this request in USD (N records × per-query rate). */
  totalCost: number;
  /** Account balance after this request was charged. */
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

/**
 * Forward-looking alias for {@link MetazipResult}, added in v0.3.0 alongside
 * the metazip → metacode rename. Both names refer to the same shape; use
 * whichever feels right (we recommend `MetacodeResult` for new code).
 */
export type MetacodeResult = MetazipResult;
