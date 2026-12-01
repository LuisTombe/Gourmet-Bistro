import { DomainError } from './DomainError.mjs';

/**
 * Value Object: Money (aritmética exacta en centavos, inmutable).
 */
export class Money {
  #cents;

  constructor(cents) {
    if (!Number.isSafeInteger(cents) || cents <= 0) {
      throw new DomainError('Importe fuera de rango o no positivo', 422);
    }
    this.#cents = cents;
    Object.freeze(this);
  }

  static fromDecimal(value) {
    const n = Number(value);
    if (
      !Number.isFinite(n) ||
      n <= 0 ||
      (Math.round(n * 100) !== n * 100 && Math.abs(Math.round(n * 100) - n * 100) > 1e-7)
    ) {
      throw new DomainError('Precio inválido: usar máximo dos decimales y valor positivo', 422);
    }
    return new Money(Math.round(n * 100));
  }

  get cents() {
    return this.#cents;
  }

  toNumber() {
    return this.#cents / 100;
  }

  multiply(quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new DomainError('Cantidad inválida', 422);
    }
    const product = this.#cents * quantity;
    if (!Number.isSafeInteger(product)) {
      throw new DomainError('Importe fuera de rango', 422);
    }
    return new Money(product);
  }

  add(other) {
    const sum = this.#cents + other.cents;
    if (!Number.isSafeInteger(sum)) {
      throw new DomainError('Importe fuera de rango', 422);
    }
    return new Money(sum);
  }
}
