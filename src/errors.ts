export class PostalDataAPIError extends Error {
  readonly statusCode: number;
  readonly response: unknown;

  constructor(statusCode: number, message: string, response: unknown) {
    super(message);
    this.name = "PostalDataAPIError";
    this.statusCode = statusCode;
    this.response = response;

    // Maintain proper prototype chain in transpiled environments
    Object.setPrototypeOf(this, PostalDataAPIError.prototype);
  }
}
