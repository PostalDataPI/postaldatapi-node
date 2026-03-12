import { PostalDataPI, PostalDataAPIError } from "../src/index";

// ---------------------------------------------------------------------------
// Fetch mock setup
// ---------------------------------------------------------------------------

const mockFetch = jest.fn();
global.fetch = mockFetch as typeof fetch;

function mockSuccess(body: unknown): void {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    status: 200,
    headers: { get: () => "application/json" },
    json: async () => body,
  });
}

function mockFailure(status: number, body: unknown): void {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    statusText: "Error",
    headers: { get: () => "application/json" },
    json: async () => body,
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeClient(): PostalDataPI {
  return new PostalDataPI({ apiKey: "test-key-123", baseUrl: "https://test.example.com/api" });
}

function lastCallBody(): Record<string, unknown> {
  const call = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
  return JSON.parse((call as [string, RequestInit])[1].body as string) as Record<string, unknown>;
}

function lastCallUrl(): string {
  const call = mockFetch.mock.calls[mockFetch.mock.calls.length - 1];
  return (call as [string, RequestInit])[0] as string;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  mockFetch.mockClear();
});

describe("PostalDataPI constructor", () => {
  it("throws when apiKey is missing", () => {
    expect(() => new PostalDataPI({ apiKey: "" })).toThrow("apiKey is required");
  });

  it("uses default base URL when none supplied", () => {
    const client = new PostalDataPI({ apiKey: "k" });
    // Verify by inspecting that a call goes to the production URL
    mockSuccess({ found: true });
    return client.lookup("90210").then(() => {
      expect(lastCallUrl()).toContain("postaldatapi.com");
    });
  });
});

describe("lookup()", () => {
  it("sends POST to /lookup with apiKey and zipCode", async () => {
    const client = makeClient();
    mockSuccess({ postal_code: "90210", country: "US", found: true, data: null });

    const result = await client.lookup("90210");

    expect(lastCallUrl()).toBe("https://test.example.com/api/lookup");
    expect(lastCallBody()).toMatchObject({ apiKey: "test-key-123", zipCode: "90210" });
    expect(result.postal_code).toBe("90210");
  });

  it("includes country when provided", async () => {
    const client = makeClient();
    mockSuccess({ postal_code: "SW1A", country: "GB", found: true, data: null });

    await client.lookup("SW1A", "GB");

    expect(lastCallBody()).toMatchObject({ zipCode: "SW1A", country: "GB" });
  });

  it("omits country when not provided", async () => {
    const client = makeClient();
    mockSuccess({ postal_code: "10001", country: "US", found: false, data: null });

    await client.lookup("10001");

    const body = lastCallBody();
    expect(body).not.toHaveProperty("country");
  });
});

describe("validate()", () => {
  it("sends POST to /validate", async () => {
    const client = makeClient();
    mockSuccess({ postal_code: "90210", country: "US", valid: true });

    const result = await client.validate("90210", "US");

    expect(lastCallUrl()).toBe("https://test.example.com/api/validate");
    expect(lastCallBody()).toMatchObject({ apiKey: "test-key-123", zipCode: "90210", country: "US" });
    expect(result.valid).toBe(true);
  });
});

describe("citySearch()", () => {
  it("sends POST to /city with city field", async () => {
    const client = makeClient();
    mockSuccess({ city: "Beverly Hills", country: "US", results: [], count: 0 });

    await client.citySearch("Beverly Hills");

    expect(lastCallUrl()).toBe("https://test.example.com/api/city");
    expect(lastCallBody()).toMatchObject({ city: "Beverly Hills" });
    expect(lastCallBody()).not.toHaveProperty("state");
    expect(lastCallBody()).not.toHaveProperty("country");
  });

  it("includes state and country when provided", async () => {
    const client = makeClient();
    mockSuccess({ city: "Springfield", country: "US", results: [], count: 0 });

    await client.citySearch("Springfield", "IL", "US");

    expect(lastCallBody()).toMatchObject({ city: "Springfield", state: "IL", country: "US" });
  });

  it("returns count and results array", async () => {
    const client = makeClient();
    const mockResult = {
      city: "Portland",
      country: "US",
      results: [
        { postal_code: "97201", place_name: "Portland", latitude: 45.52, longitude: -122.68, confidence: "HIGH" },
      ],
      count: 1,
    };
    mockSuccess(mockResult);

    const result = await client.citySearch("Portland", undefined, "US");

    expect(result.count).toBe(1);
    expect(result.results[0]?.postal_code).toBe("97201");
  });
});

describe("metazip()", () => {
  it("sends POST to /metazip", async () => {
    const client = makeClient();
    mockSuccess({ postal_code: "10001", country: "US", found: true, data: null });

    await client.metazip("10001", "US");

    expect(lastCallUrl()).toBe("https://test.example.com/api/metazip");
    expect(lastCallBody()).toMatchObject({ zipCode: "10001", country: "US" });
  });
});

describe("about()", () => {
  it("sends POST to /aboutapi with only apiKey in body", async () => {
    const client = makeClient();
    mockSuccess({ api_name: "PostalDataPI", version: "1.0.0", status: "healthy", supported_countries: 70, total_postal_codes: 4600000 });

    const result = await client.about();

    expect(lastCallUrl()).toBe("https://test.example.com/api/aboutapi");
    expect(lastCallBody()).toEqual({ apiKey: "test-key-123" });
    expect(result.status).toBe("healthy");
  });
});

describe("PostalDataAPIError", () => {
  it("is thrown on non-2xx responses", async () => {
    const client = makeClient();
    mockFailure(401, { message: "Invalid API key" });

    await expect(client.lookup("90210")).rejects.toBeInstanceOf(PostalDataAPIError);
  });

  it("exposes statusCode on the error", async () => {
    const client = makeClient();
    mockFailure(404, { message: "Not found" });

    try {
      await client.lookup("00000");
    } catch (err) {
      expect(err).toBeInstanceOf(PostalDataAPIError);
      expect((err as PostalDataAPIError).statusCode).toBe(404);
      expect((err as PostalDataAPIError).message).toBe("Not found");
    }
  });

  it("exposes the raw response body", async () => {
    const client = makeClient();
    const errorBody = { message: "Rate limit exceeded", retryAfter: 60 };
    mockFailure(429, errorBody);

    try {
      await client.lookup("90210");
    } catch (err) {
      expect((err as PostalDataAPIError).response).toEqual(errorBody);
    }
  });

  it("is a proper subclass of Error", () => {
    const err = new PostalDataAPIError(500, "Server error", null);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("PostalDataAPIError");
  });

  it("throws PostalDataAPIError with statusCode 0 on network failure", async () => {
    const client = makeClient();
    mockFetch.mockRejectedValueOnce(new Error("ECONNREFUSED"));

    try {
      await client.lookup("90210");
    } catch (err) {
      expect(err).toBeInstanceOf(PostalDataAPIError);
      expect((err as PostalDataAPIError).statusCode).toBe(0);
      expect((err as PostalDataAPIError).message).toContain("Network error");
    }
  });
});
