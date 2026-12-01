import { DomainError } from './DomainError.mjs';
import { Money } from './Money.mjs';
import { canTransitionOrderStatus } from './OrderStatus.mjs';

/**
 * Entidad hija del Agregado Order: línea de pedido con snapshot histórico de precio y nombre.
 */
export class OrderItem {
  constructor({ productId, productName, quantity, unitPrice }) {
    if (!Number.isSafeInteger(productId) || productId < 1) {
      throw new DomainError('Producto inválido en la línea del pedido', 422);
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new DomainError('Cantidad inválida', 422);
    }
    const price = unitPrice instanceof Money ? unitPrice : Money.fromDecimal(unitPrice);
    const subtotal = price.multiply(quantity);

    this.id_producto = productId;
    this.nombre_producto = String(productName);
    this.cantidad = quantity;
    this.precio_unitario = price.toNumber();
    this.subtotal = subtotal.toNumber();
    this._subtotalMoney = subtotal;
    Object.freeze(this);
  }
}

/**
 * Aggregate Root: Order (Pedido / Comanda).
 * Encapsula invariantes de creación, cálculo exacto en centavos y transiciones KDS.
 */
export class Order {
  constructor({ id = null, tableId, userId, status = 'Pendiente', items = [], total = null }) {
    this.id_pedido = id;
    this.id_mesa = tableId;
    this.id_usuario = userId;
    this.estado = status;
    this.detalles = items;
    this.total = total;
  }

  static create({ tableId, userId, requestedItems, catalogProducts, confirmedTotal }) {
    if (!Array.isArray(requestedItems) || requestedItems.length < 1) {
      throw new DomainError('El pedido requiere al menos un producto', 422);
    }

    const ids = requestedItems.map((i) => i.id_producto);
    if (new Set(ids).size !== ids.length) {
      throw new DomainError('Cada producto debe aparecer una sola vez; sumar las cantidades', 422);
    }

    const productMap = new Map(catalogProducts.map((p) => [p.id_producto, p]));
    let totalMoney = null;
    const lines = requestedItems.map((item) => {
      const product = productMap.get(item.id_producto);
      if (!product) {
        throw new DomainError('Producto inexistente o no disponible', 422);
      }
      const line = new OrderItem({
        productId: product.id_producto,
        productName: product.nombre,
        quantity: item.cantidad,
        unitPrice: product.precio,
      });
      totalMoney = totalMoney ? totalMoney.add(line._subtotalMoney) : line._subtotalMoney;
      return line;
    });

    const total = totalMoney.toNumber();
    if (confirmedTotal !== undefined && Math.abs(confirmedTotal - total) > 0.001) {
      throw new DomainError(
        `El total vigente es ${total}. Confirma nuevamente antes de guardar.`,
        409
      );
    }

    return new Order({
      tableId,
      userId,
      status: 'Pendiente',
      items: lines,
      total,
    });
  }

  static assertTransition(currentStatus, nextStatus, actorRole) {
    if (!canTransitionOrderStatus(currentStatus, nextStatus, actorRole)) {
      throw new DomainError('Transición de estado o permiso no autorizado', 409);
    }
  }
}
