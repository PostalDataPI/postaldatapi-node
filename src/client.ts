import { PostalDataAPIError } from "./errors.js";
import type {
  AboutResponse,
  CitySearchResponse,
  LookupResponse,
  MetazipResponse,
  ValidateResponse,
} from "./types.js";

const DEFAULT_BASE_URL = "https://postaldatapi.com/api";

export interface PostalDataPIOptions {
  apiKey: string;
  /** Defaults to https://postaldatapi.com/api */
  baseUrl?: string;
}

export class PostalDataPI {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: PostalDataPIOptions) {
    if (!options.apiKey) {
      throw new Error("PostalDataPI: apiKey is required");
    }
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private async post<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const payload = { apiKey: this.apiKey, ...body };

    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      throw new PostalDataAPIError(
        0,
        `Network error contacting PostalDataPI: ${(err as Error).message}`,
        null
      );
    }

    let responseBody: unknown;
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      responseBody = await res.json();
    } else {
      responseBody = await res.text();
    }

    if (!res.ok) {
      const message =
        typeof responseBody === "object" &&
        responseBody !== null &&
        "message" in responseBody
          ? String((responseBody as Record<string, unknown>)["message"])
          : `HTTP ${res.status} ${res.statusText}`;
      throw new PostalDataAPIError(res.status, message, responseBody);
    }

    return responseBody as T;
  }

  // ---------------------------------------------------------------------------
  // Public API methods
  // ---------------------------------------------------------------------------

  /**
   * Look up data for a specific postal code.
   *
   * @param postalCode - The postal / zip code to look up.
   * @param country    - ISO 3166-1 alpha-2 country code (e.g. "US", "GB").
   *                     Defaults to "US" when omitted.
   */
  async lookup(postalCode: string, country?: string): Promise<LookupResponse> {
    return this.post<LookupResponse>("/lookup", {
      zipCode: postalCode,
      ...(country ? { country } : {}),
    });
  }

  /**
   * Validate whether a postal code exists and is well-formed.
   *
   * @param postalCode - The postal / zip code to validate.
   * @param country    - ISO 3166-1 alpha-2 country code. Defaults to "US".
   */
  async validate(postalCode: string, country?: string): Promise<ValidateResponse> {
    return this.post<ValidateResponse>("/validate", {
      zipCode: postalCode,
      ...(country ? { country } : {}),
    });
  }

  /**
   * Search for postal codes by city name.
   *
   * @param city    - City or place name to search for.
   * @param state   - State, province, or region name/code (optional).
   * @param country - ISO 3166-1 alpha-2 country code. Defaults to "US".
   */
  async citySearch(
    city: string,
    state?: string,
    country?: string
  ): Promise<CitySearchResponse> {
    return this.post<CitySearchResponse>("/city", {
      city,
      ...(state ? { state } : {}),
      ...(country ? { country } : {}),
    });
  }

  /**
   * Retrieve enriched metadata for a postal code.
   *
   * @param postalCode - The postal / zip code.
   * @param country    - ISO 3166-1 alpha-2 country code. Defaults to "US".
   */
  async metazip(postalCode: string, country?: string): Promise<MetazipResponse> {
    return this.post<MetazipResponse>("/metazip", {
      zipCode: postalCode,
      ...(country ? { country } : {}),
    });
  }

  /**
   * Retrieve API information and health status. Does not count against quota.
   */
  async about(): Promise<AboutResponse> {
    return this.post<AboutResponse>("/aboutapi", {});
  }
}
