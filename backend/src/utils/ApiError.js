// An error with an HTTP status code. Throw it from any route or middleware;
// the central error handler turns it into a JSON response.
export default class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    if (details) this.details = details;
  }
}
