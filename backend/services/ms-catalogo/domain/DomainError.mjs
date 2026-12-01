export class DomainError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
  }
}
