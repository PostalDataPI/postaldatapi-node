import {
  AuthenticationError,
  InsufficientBalanceError,
  NotFoundError,
  PostalDataPIError,
  RateLimitError,
  ServerError,
  ValidationError,
} from "./errors";
import type {
  BulkValidateInput,
  BulkValidateRecord,
  BulkValidateResult,
  CitySearchResult,
  LookupResult,
  MetazipResult,
  PostalDataPIOptions,
  RateLimit,
  RateLimitWindow,
  ValidateResult,
} from "./types";

const DEFAULT_BASE_URL = "https://postaldatapi.com";
const DEFAULT_TIMEOUT = 10_000;

/**
 * Client for the PostalDataPI global postal code API.
 *
 * @example
 * ```ts
 * import { PostalDataPI } from "postaldatapi";
 *
 * const client = new PostalDataPI({ apiKey: "your-api-key" });
 *
 * // Lookup a US ZIP code
 * const result = await client.lookup("90210");
 * console.log(result.city, result.stateAbbreviation);
 *
 * // Lookup a German postal code
 * const de = await client.lookup("10115", { country: "DE" });
 * console.log(de.city); // Berlin
 *
 * // Validate a UK postcode
 * const gb = await client.validate("SW1A", { country: "GB" });
 * console.log(gb.valid); // true
 * ```
 */
export class PostalDataPI {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(options: PostalDataPIOptions) {
    if (!options.apiKey) {
      throw new Error("apiKey is required");
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeout = options.timeout ?? DEFAULT_TIMEOUT;
  }

  /**
   * Look up city and state for a postal code.
   *
   * @param postalCode - The postal code to look up.
   * @param options.country - ISO 3166-1 alpha-2 country code. Default: "US".
   */
  async lookup(
    postalCode: string,
    options: { country?: string } = {}
  ): Promise<LookupResult> {
    const payload: Record<string, string> = {
      zipcode: postalCode,
      apiKey: this.apiKey,
    };
    const country = (options.country ?? "US").toUpperCase();
    if (country !== "US") {
      payload.country = country;
    }

    const data = await this.request("/api/lookup", payload);

    return {
      city: (data.city as string) ?? "",
      state: (data.state as string) ?? "",
      stateAbbreviation: (data.ST as string) ?? "",
      balance: (data.balance as number) ?? 0,
      rateLimit: parseRateLimit(data),
      raw: data,
    };
  }

  /**
   * Check whether a postal code exists.
   *
   * @param postalCode - The postal code to validate.
   * @param options.country - ISO 3166-1 alpha-2 country code. Default: "US".
   */
  async validate(
    postalCode: string,
    options: { country?: string } = {}
  ): Promise<ValidateResult> {
    const payload: Record<string, string> = {
      zipcode: postalCode,
      apiKey: this.apiKey,
    };
    const country = (options.country ?? "US").toUpperCase();
    if (country !== "US") {
      payload.country = country;
    }

    const data = await this.request("/api/validate", payload);

    return {
      valid: (data.valid as boolean) ?? false,
      postalCode: (data.zipcode as string) ?? postalCode,
      balance: (data.balance as number) ?? 0,
      rateLimit: parseRateLimit(data),
      raw: data,
    };
  }

  /**
   * Validate up to 1,000 postal codes in a single request.
   *
   * Same flat per-record price as `validate` ($0.000028/record). Mixed
   * countries supported. Per-record errors are reported in the `results`
   * array, not as exceptions.
   *
   * @param records - Array of `{postalCode, countryCode}`. Max 1,000.
   *
   * @example
   * ```ts
   * const result = await client.validateBulk([
   *   { postalCode: "90210", countryCode: "US" },
   *   { postalCode: "SW1A 1AA", countryCode: "GB" },
   * ]);
   * for (const r of result.results) {
   *   console.log(r.postalCode, r.valid, r.normalized, r.reason);
   * }
   * console.log(`Cost: $${result.totalCost}, Balance: $${result.balance}`);
   * ```
   */
  async validateBulk(records: BulkValidateInput[]): Promise<BulkValidateResult> {
    if (!Array.isArray(records) || records.length === 0) {
      throw new Error("validateBulk requires a non-empty records array");
    }
    const payload = {
      apiKey: this.apiKey,
      records: records.map((r) => ({
        postalCode: r.postalCode,
        countryCode: (r.countryCode ?? "").toUpperCase(),
      })),
    };

    const data = await this.request("/api/validate-bulk", payload);

    const rawResults = (data.results as Record<string, unknown>[] | undefined) ?? [];
    const results: BulkValidateRecord[] = rawResults.map((row) => ({
      postalCode: (row.postalCode as string) ?? "",
      countryCode: (row.countryCode as string) ?? "",
      valid: (row.valid as boolean) ?? false,
      normalized: (row.normalized as string | null) ?? null,
      reason: (row.reason as BulkValidateRecord["reason"]) ?? null,
    }));

    return {
      results,
      totalCost: (data.totalCost as number) ?? 0,
      balance: (data.balance as number) ?? 0,
      rateLimit: parseRateLimit(data),
      raw: data,
    };
  }

  /**
   * Search for postal codes by city name.
   *
   * @param city - City name to search for.
   * @param options.state - State abbreviation (required for US, optional otherwise).
   * @param options.country - ISO 3166-1 alpha-2 country code. Default: "US".
   */
  async searchCity(
    city: string,
    options: { state?: string; country?: string } = {}
  ): Promise<CitySearchResult> {
    const payload: Record<string, string> = {
      city,
      apiKey: this.apiKey,
    };
    if (options.state) {
      payload.ST = options.state;
    }
    const country = (options.country ?? "US").toUpperCase();
    if (country !== "US") {
      payload.country = country;
    }

    const data = await this.request("/api/city", payload);

    return {
      postalCodes: (data.zipcodes as string[]) ?? [],
      balance: (data.balance as number) ?? 0,
      rateLimit: parseRateLimit(data),
      raw: data,
    };
  }

  /**
   * Get rich metadata for a postal code.
   *
   * Returns coordinates, county (US), timezone (US), and all available
   * metadata from the data source.
   *
   * @param postalCode - The postal code to look up.
   * @param options.country - ISO 3166-1 alpha-2 country code. Default: "US".
   */
  async metacode(
    postalCode: string,
    options: { country?: string } = {}
  ): Promise<MetazipResult> {
    const payload: Record<string, string> = {
      zipcode: postalCode,
      apiKey: this.apiKey,
    };
    const country = (options.country ?? "US").toUpperCase();
    if (country !== "US") {
      payload.country = country;
    }

    const data = await this.request("/api/metacode", payload);

    const meta = (data.meta as Record<string, unknown>) ?? {};
    // US uses "city", non-US uses "placeName"
    const city = (meta.city as string) ?? (meta.placeName as string) ?? "";
    // US uses "zipcode", non-US uses "postalCode"
    const code =
      (meta.zipcode as string) ?? (meta.postalCode as string) ?? postalCode;

    return {
      meta,
      postalCode: code,
      city,
      latitude: (meta.latitude as number) ?? null,
      longitude: (meta.longitude as number) ?? null,
      balance: (data.balance as number) ?? 0,
      rateLimit: parseRateLimit(data),
      raw: data,
    };
  }

  /**
   * Deprecated alias for {@link metacode}. Emits a console.warn the first
   * time it is called per process; functionally identical to metacode().
   * Kept indefinitely for backward compatibility with code written against
   * postaldatapi <= 0.2.0. New code should call metacode() directly —
   * "metacode" is brand-neutral and works for ZIP codes, postal codes,
   * postcodes, PLZ, etc.
   *
   * @deprecated Use {@link metacode} instead.
   */
  async metazip(
    postalCode: string,
    options: { country?: string } = {}
  ): Promise<MetazipResult> {
    PostalDataPI._warnMetazipOnce();
    return this.metacode(postalCode, options);
  }

  /** Emit the deprecation warning at most once per process. */
  private static _metazipWarned = false;
  private static _warnMetazipOnce(): void {
    if (PostalDataPI._metazipWarned) return;
    PostalDataPI._metazipWarned = true;
    // eslint-disable-next-line no-console
    console.warn(
      "[postaldatapi] PostalDataPI.metazip() is deprecated; use metacode() " +
        "instead. Both methods return identical data and hit the same " +
        "/api/metacode endpoint as of SDK v0.3.0."
    );
  }

  // -- Internal --

  private async request(
    path: string,
    payload: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const url = this.baseUrl + path;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new PostalDataPIError(
          `Request timed out after ${this.timeout}ms`,
          0
        );
      }
      throw new PostalDataPIError(
        `Connection failed: ${err instanceof Error ? err.message : String(err)}`,
        0
      );
    } finally {
      clearTimeout(timer);
    }

    if (response.ok) {
      return (await response.json()) as Record<string, unknown>;
    }

    // Parse error
    let message: string;
    try {
      const body = (await response.json()) as Record<string, unknown>;
      message = (body.error as string) ?? response.statusText;
    } catch {
      message = response.statusText || `HTTP ${response.status}`;
    }

    const status = response.status;

    switch (status) {
      case 400:
        throw new ValidationError(message);
      case 401:
        throw new AuthenticationError(message);
      case 402:
        throw new InsufficientBalanceError(message);
      case 404:
        throw new NotFoundError(message);
      case 429: {
        const retryAfter = response.headers.get("Retry-After");
        throw new RateLimitError(
          message,
          retryAfter ? parseInt(retryAfter, 10) : null
        );
      }
      default:
        if (status >= 500) {
          throw new ServerError(message, status);
        }
        throw new PostalDataPIError(message, status);
    }
  }
}

function parseRateLimit(data: Record<string, unknown>): RateLimit {
  const rl = data.rateLimit as Record<string, unknown> | undefined;
  if (!rl) {
    return {
      enabled: false,
      perMinute: { limit: null, current: null, approachingLimit: false },
      perHour: { limit: null, current: null, approachingLimit: false },
      perDay: { limit: null, current: null, approachingLimit: false },
    };
  }

  function parseWindow(
    w: Record<string, unknown> | undefined
  ): RateLimitWindow {
    if (!w) {
      return { limit: null, current: null, approachingLimit: false };
    }
    return {
      limit: (w.limit as number) ?? null,
      current: (w.current as number) ?? null,
      approachingLimit: (w.approachingLimit as boolean) ?? false,
    };
  }

  return {
    enabled: (rl.enabled as boolean) ?? false,
    perMinute: parseWindow(rl.perMinute as Record<string, unknown>),
    perHour: parseWindow(rl.perHour as Record<string, unknown>),
    perDay: parseWindow(rl.perDay as Record<string, unknown>),
  };
}
