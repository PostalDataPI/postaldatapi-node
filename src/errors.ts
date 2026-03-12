/** Base error for all PostalDataPI SDK errors. */
export class PostalDataPIError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number = 0) {
    super(message);
    this.name = "PostalDataPIError";
    this.statusCode = statusCode;
  }
}

/** Raised when the API key is missing or invalid (HTTP 401). */
export class AuthenticationError extends PostalDataPIError {
  constructor(message: string) {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

/** Raised when a postal code is not found (HTTP 404). */
export class NotFoundError extends PostalDataPIError {
  constructor(message: string) {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

/** Raised when the request is malformed (HTTP 400). */
export class ValidationError extends PostalDataPIError {
  constructor(message: string) {
    super(message, 400);
    this.name = "ValidationError";
  }
}

/** Raised when rate limits are exceeded (HTTP 429). */
export class RateLimitError extends PostalDataPIError {
  /** Seconds to wait before retrying (from Retry-After header). */
  readonly retryAfter: number | null;

  constructor(message: string, retryAfter: number | null = null) {
    super(message, 429);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

/** Raised when account balance is too low (HTTP 402). */
export class InsufficientBalanceError extends PostalDataPIError {
  constructor(message: string) {
    super(message, 402);
    this.name = "InsufficientBalanceError";
  }
}

/** Raised for unexpected server errors (HTTP 5xx). */
export class ServerError extends PostalDataPIError {
  constructor(message: string, statusCode: number = 500) {
    super(message, statusCode);
    this.name = "ServerError";
  }
}
