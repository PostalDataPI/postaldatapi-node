# postaldatapi

![npm version](https://img.shields.io/npm/v/postaldatapi)
![license](https://img.shields.io/npm/l/postaldatapi)
![node](https://img.shields.io/node/v/postaldatapi)

Official Node.js/TypeScript SDK for the [PostalDataPI](https://postaldatapi.com) global postal code API.

- Global coverage: 70+ countries, 4.6M+ postal codes
- Full TypeScript support with strict types
- Zero runtime dependencies (native `fetch`)
- Node.js 18+

---

## Installation

```bash
npm install postaldatapi
```

---

## Quick Start

### ESM (TypeScript / modern Node.js)

```typescript
import { PostalDataPI } from "postaldatapi";

const client = new PostalDataPI({ apiKey: "your-api-key" });

const result = await client.lookup("90210", "US");
console.log(result.data?.place_name); // "Beverly Hills"
```

### CommonJS

```javascript
const { PostalDataPI } = require("postaldatapi");

const client = new PostalDataPI({ apiKey: "your-api-key" });

client.lookup("EC1A 1BB", "GB").then((result) => {
  console.log(result.data?.place_name);
});
```

---

## Constructor

```typescript
new PostalDataPI(options: PostalDataPIOptions)
```

| Option    | Type     | Required | Description                                                   |
|-----------|----------|----------|---------------------------------------------------------------|
| `apiKey`  | `string` | Yes      | Your PostalDataPI API key                                     |
| `baseUrl` | `string` | No       | API base URL. Defaults to `https://postaldatapi.com/api`      |

---

## Methods

### `lookup(postalCode, country?)`

Look up full data for a postal code.

```typescript
const result = await client.lookup("10001", "US");
// result: LookupResponse
// result.found          — boolean
// result.data           — PostalCodeRecord | null
// result.data.place_name
// result.data.latitude
// result.data.longitude
// result.data.confidence  — "HIGH" | "MEDIUM" | "LOW"
// result.data.sources     — string[]
```

| Parameter    | Type     | Required | Description                                |
|--------------|----------|----------|--------------------------------------------|
| `postalCode` | `string` | Yes      | Postal or zip code                         |
| `country`    | `string` | No       | ISO 3166-1 alpha-2 code (e.g. `"US"`)     |

---

### `validate(postalCode, country?)`

Check whether a postal code is valid.

```typescript
const result = await client.validate("T2P 3C3", "CA");
// result: ValidateResponse
// result.valid           — boolean
// result.place_name      — string | undefined
// result.latitude        — number | undefined
// result.longitude       — number | undefined
```

---

### `citySearch(city, state?, country?)`

Find postal codes for a city name.

```typescript
const result = await client.citySearch("Berlin", undefined, "DE");
// result: CitySearchResponse
// result.count           — number of results
// result.results         — CitySearchResult[]
// result.results[0].postal_code
// result.results[0].latitude
```

| Parameter | Type     | Required | Description                                          |
|-----------|----------|----------|------------------------------------------------------|
| `city`    | `string` | Yes      | City or place name                                   |
| `state`   | `string` | No       | State, province, or region name or code              |
| `country` | `string` | No       | ISO 3166-1 alpha-2 code                              |

---

### `metazip(postalCode, country?)`

Retrieve enriched metadata for a postal code (population, elevation, timezone, etc.).

```typescript
const result = await client.metazip("94105", "US");
// result: MetazipResponse
// result.data            — PostalCodeRecord | null
// result.enrichment      — enrichment fields when available
```

---

### `about()`

Retrieve API health status and general information. Does not count against your query quota.

```typescript
const info = await client.about();
// info.status               — "healthy" | "degraded" | "down"
// info.supported_countries  — number
// info.total_postal_codes   — number
// info.version              — string
```

---

## Error Handling

All methods throw `PostalDataAPIError` on non-2xx responses or network failures.

```typescript
import { PostalDataPI, PostalDataAPIError } from "postaldatapi";

const client = new PostalDataPI({ apiKey: "your-api-key" });

try {
  const result = await client.lookup("00000", "US");
} catch (err) {
  if (err instanceof PostalDataAPIError) {
    console.error(`API error ${err.statusCode}: ${err.message}`);
    console.error("Response body:", err.response);
  }
}
```

`PostalDataAPIError` properties:

| Property     | Type      | Description                                  |
|--------------|-----------|----------------------------------------------|
| `statusCode` | `number`  | HTTP status code (0 for network errors)      |
| `message`    | `string`  | Human-readable error message                 |
| `response`   | `unknown` | Raw response body from the API               |

---

## Alternate Base URL

The API is also accessible at `https://zipdatapi.com/api`. Both domains point to the same backend.

```typescript
const client = new PostalDataPI({
  apiKey: "your-api-key",
  baseUrl: "https://zipdatapi.com/api",
});
```

---

## TypeScript Types

All types are exported from the package root:

```typescript
import type {
  PostalCodeRecord,
  LookupResponse,
  ValidateResponse,
  CitySearchResponse,
  CitySearchResult,
  MetazipResponse,
  AboutResponse,
  PostalDataPIOptions,
} from "postaldatapi";
```

---

## Requirements

- Node.js >= 18.0.0 (native `fetch` required)
- For older Node.js, polyfill `globalThis.fetch` before use

---

## License

MIT. Copyright (c) 2026 PostalDataPI.

---

## Links

- [API Documentation](https://postaldatapi.com/docs)
- [Sign Up for an API Key](https://postaldatapi.com)
- [Report Issues](https://github.com/ThomIves/postaldatapi-node/issues)
