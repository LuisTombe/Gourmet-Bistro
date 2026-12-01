import { DomainError } from './DomainError.mjs';

/**
 * Entidad de Dominio: Table (Mesa física del restaurante).
 * Su estado operativo (Disponible / Ocupada) es derivado de los pedidos activos (RN-13).
 */
export class Table {
  constructor({ id = null, numeroMesa }) {
    const num = Number(numeroMesa);
    if (!Number.isSafeInteger(num) || num < 1) {
      throw new DomainError('Número de mesa inválido', 422);
    }
    this.id_mesa = id;
    this.numero_mesa = num;
  }

  static fromRecord(row) {
    return new Table({ id: row.id_mesa, numeroMesa: row.numero_mesa });
  }

  static assertCanDelete(hasHistory) {
    if (hasHistory) {
      throw new DomainError('Mesa con historial: no puede eliminarse', 409);
    }
  }

  withOccupancy(isOccupied) {
    return {
      id_mesa: this.id_mesa,
      numero_mesa: this.numero_mesa,
      estado: isOccupied ? 'Ocupada' : 'Disponible',
    };
  }
}
