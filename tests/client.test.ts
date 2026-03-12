import { describe, it, expect } from "vitest";
import {
  PostalDataPI,
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from "../src/index";
import type {
  LookupResult,
  ValidateResult,
  CitySearchResult,
  MetazipResult,
} from "../src/index";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const API_KEY = process.env.TEST_API_KEY ?? "";

function client(): PostalDataPI {
  return new PostalDataPI({ apiKey: API_KEY, baseUrl: BASE_URL });
}

const requiresKey = API_KEY ? it : it.skip;

// -- Constructor tests --

describe("Constructor", () => {
  it("requires apiKey", () => {
    expect(() => new PostalDataPI({ apiKey: "" })).toThrow("apiKey is required");
  });

  it("strips trailing slash from baseUrl", () => {
    const c = new PostalDataPI({
      apiKey: "test",
      baseUrl: "https://example.com/",
    });
    expect((c as unknown as Record<string, string>)["baseUrl"]).toBe(
      "https://example.com"
    );
  });

  it("uses default timeout", () => {
    const c = new PostalDataPI({ apiKey: "test" });
    expect((c as unknown as Record<string, number>)["timeout"]).toBe(10_000);
  });

  it("accepts custom timeout", () => {
    const c = new PostalDataPI({ apiKey: "test", timeout: 30_000 });
    expect((c as unknown as Record<string, number>)["timeout"]).toBe(30_000);
  });
});

// -- Authentication tests --

describe("Authentication", () => {
  it("rejects invalid API key", async () => {
    const c = new PostalDataPI({ apiKey: "invalid-key", baseUrl: BASE_URL });
    await expect(c.lookup("90210")).rejects.toThrow(AuthenticationError);
  });

  it("includes correct error message", async () => {
    const c = new PostalDataPI({ apiKey: "invalid-key", baseUrl: BASE_URL });
    await expect(c.lookup("90210")).rejects.toThrow("Invalid API key");
  });

  it("sets status code 401", async () => {
    const c = new PostalDataPI({ apiKey: "invalid-key", baseUrl: BASE_URL });
    try {
      await c.lookup("90210");
      expect.unreachable("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(AuthenticationError);
      expect((e as AuthenticationError).statusCode).toBe(401);
    }
  });
});

// -- Lookup tests --

describe("Lookup", () => {
  requiresKey("US lookup returns city and state", async () => {
    const result = await client().lookup("90210");
    expect(result.city).toBe("Beverly Hills");
    expect(result.state).toBe("California");
    expect(result.stateAbbreviation).toBe("CA");
    expect(result.balance).toBeGreaterThan(0);
  });

  requiresKey("non-US lookup", async () => {
    const result = await client().lookup("10115", { country: "DE" });
    expect(result.city).toBe("Berlin");
  });

  requiresKey("country is case-insensitive", async () => {
    const result = await client().lookup("10115", { country: "de" });
    expect(result.city).toBe("Berlin");
  });

  requiresKey("not found throws NotFoundError", async () => {
    await expect(client().lookup("00000")).rejects.toThrow(NotFoundError);
  });

  requiresKey("includes raw response", async () => {
    const result = await client().lookup("90210");
    expect(result.raw).toHaveProperty("city");
    expect(result.raw).toHaveProperty("performance");
  });

  requiresKey("includes rate limit info", async () => {
    const result = await client().lookup("90210");
    expect(result.rateLimit).toBeDefined();
    expect(typeof result.rateLimit.enabled).toBe("boolean");
  });
});

// -- Validate tests --

describe("Validate", () => {
  requiresKey("valid US zipcode", async () => {
    const result = await client().validate("90210");
    expect(result.valid).toBe(true);
    expect(result.postalCode).toBe("90210");
  });

  requiresKey("invalid US zipcode", async () => {
    const result = await client().validate("00000");
    expect(result.valid).toBe(false);
  });

  requiresKey("valid UK postcode (outcode)", async () => {
    const result = await client().validate("SW1A", { country: "GB" });
    expect(result.valid).toBe(true);
  });

  requiresKey("valid German postal code", async () => {
    const result = await client().validate("10115", { country: "DE" });
    expect(result.valid).toBe(true);
  });
});

// -- City search tests --

describe("City Search", () => {
  requiresKey("US city search returns postal codes", async () => {
    const result = await client().searchCity("Beverly Hills", { state: "CA" });
    expect(result.postalCodes).toContain("90210");
    expect(result.postalCodes.length).toBeGreaterThan(0);
  });

  requiresKey("non-US city search", async () => {
    const result = await client().searchCity("Berlin", { country: "DE" });
    expect(result.postalCodes.length).toBeGreaterThan(0);
  });

  requiresKey("US city without state throws ValidationError", async () => {
    await expect(client().searchCity("Beverly Hills")).rejects.toThrow(
      ValidationError
    );
  });
});

// -- Metazip tests --

describe("Metazip", () => {
  requiresKey("US metazip returns rich metadata", async () => {
    const result = await client().metazip("90210");
    expect(result.city).toBe("Beverly Hills");
    expect(result.postalCode).toBe("90210");
    expect(result.latitude).toBeTypeOf("number");
    expect(result.longitude).toBeTypeOf("number");
    expect(result.meta).toHaveProperty("county");
    expect(result.meta).toHaveProperty("timezone");
  });

  requiresKey("non-US metazip", async () => {
    const result = await client().metazip("10115", { country: "DE" });
    expect(result.city).toBe("Berlin");
    expect(result.latitude).toBeTypeOf("number");
    expect(result.longitude).toBeTypeOf("number");
  });

  requiresKey("meta dict is accessible", async () => {
    const result = await client().metazip("90210");
    expect(typeof result.meta).toBe("object");
    expect(result.meta.state).toBe("California");
  });
});
