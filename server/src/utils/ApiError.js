export class ApiError extends Error {
  constructor(statusCode, message, error = 'ERROR', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
    this.details = details;
  }
}
