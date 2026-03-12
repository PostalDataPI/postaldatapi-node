/**
 * Core postal code record returned by the API.
 */
export interface PostalCodeRecord {
  postal_code: string;
  place_name: string;
  latitude: number;
  longitude: number;
  confidence: "HIGH" | "MEDIUM" | "LOW" | string;
  sources: string[];
  /** ISO 3166-1 alpha-2 country code */
  country_code?: string;
  /** State, province, or region name */
  state?: string;
  /** State, province, or region code */
  state_code?: string;
  /** County or district */
  county?: string;
  /** Timezone identifier (e.g. "America/New_York") */
  timezone?: string;
}

/**
 * Response from POST /api/lookup
 */
export interface LookupResponse {
  postal_code: string;
  country: string;
  data: PostalCodeRecord | null;
  found: boolean;
}

/**
 * Response from POST /api/validate
 */
export interface ValidateResponse {
  postal_code: string;
  country: string;
  valid: boolean;
  place_name?: string;
  latitude?: number;
  longitude?: number;
  confidence?: string;
}

/**
 * A single result in a city search response.
 */
export interface CitySearchResult {
  postal_code: string;
  place_name: string;
  state?: string;
  state_code?: string;
  latitude: number;
  longitude: number;
  confidence: string;
}

/**
 * Response from POST /api/city
 */
export interface CitySearchResponse {
  city: string;
  country: string;
  results: CitySearchResult[];
  count: number;
}

/**
 * Enriched metadata block returned by POST /api/metazip
 */
export interface MetazipResponse {
  postal_code: string;
  country: string;
  data: PostalCodeRecord | null;
  found: boolean;
  /** Additional enrichment fields when available */
  enrichment?: {
    population?: number;
    area_km2?: number;
    elevation_m?: number;
    utc_offset?: number;
    dst_observed?: boolean;
    [key: string]: unknown;
  };
}

/**
 * Response from POST /api/aboutapi
 */
export interface AboutResponse {
  api_name: string;
  version: string;
  status: "healthy" | "degraded" | "down" | string;
  supported_countries: number;
  total_postal_codes: number;
  documentation_url?: string;
  [key: string]: unknown;
}
