import { DomainError } from './DomainError.mjs';

/**
 * Entidad de Dominio: Product (Producto del Menú).
 */
export class Product {
  constructor({ id = null, nombre, descripcion = null, precio, disponible = true }) {
    const cleanName = typeof nombre === 'string' ? nombre.trim() : '';
    if (!cleanName || cleanName.length > 100) {
      throw new DomainError('Nombre de producto inválido', 422);
    }
    const numericPrice = Number(precio);
    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      (Math.round(numericPrice * 100) !== numericPrice * 100 &&
        Math.abs(Math.round(numericPrice * 100) - numericPrice * 100) > 1e-7)
    ) {
      throw new DomainError('Precio inválido: usar máximo dos decimales y valor positivo', 422);
    }

    this.id_producto = id;
    this.nombre = cleanName;
    this.descripcion = descripcion ?? null;
    this.precio = numericPrice;
    this.disponible = Boolean(disponible);
  }

  static fromRecord(row) {
    return new Product({
      id: row.id_producto,
      nombre: row.nombre,
      descripcion: row.descripcion ?? null,
      precio: Number(row.precio),
      disponible: Boolean(row.disponible),
    });
  }

  static assertCanDelete(hasHistory) {
    if (hasHistory) {
      throw new DomainError('Producto con historial: no puede eliminarse', 409);
    }
  }

  toJSON() {
    return {
      id_producto: this.id_producto,
      nombre: this.nombre,
      descripcion: this.descripcion,
      precio: this.precio,
      disponible: this.disponible,
    };
  }
}
