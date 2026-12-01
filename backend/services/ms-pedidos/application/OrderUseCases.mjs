import { Order } from '../domain/Order.mjs';
import { DomainError } from '../domain/DomainError.mjs';

/**
 * Casos de Uso del Bounded Context: Pedidos y Cocina KDS.
 * Dependen exclusivamente de puertos inyectados (orderRepository, catalogGateway, cache, events).
 */
export function createOrderUseCases({ orderRepository, catalogGateway, cache, events }) {
  return {
    async listOrders({ estado = null, limit = 50, offset = 0, cursor = null }) {
      const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 250);
      const safeOffset = Math.max(Number(offset) || 0, 0);
      const safeCursor = cursor ? Number(cursor) : null;

      const cacheKey = `orders:list:${estado || 'all'}:${safeLimit}:${safeOffset}:${safeCursor || 0}`;
      const cached = cache.get(cacheKey);
      if (cached) return { payload: cached, cacheHit: true };

      const pedidos = await orderRepository.findPaginated({
        estado,
        limit: safeLimit,
        offset: safeOffset,
        cursor: safeCursor,
      });

      const nextCursor = pedidos.length === safeLimit ? pedidos[pedidos.length - 1].id_pedido : null;
      const payload = {
        pedidos,
        pagination: { limit: safeLimit, offset: safeOffset, nextCursor, hasMore: pedidos.length === safeLimit },
      };
      cache.set(cacheKey, payload, 2500);
      return { payload, cacheHit: false };
    },

    async getOrderById(id) {
      const pedido = await orderRepository.findById(id);
      if (!pedido) throw new DomainError('Pedido no encontrado', 404);
      return pedido;
    },

    async createOrder({ tableId, userId, items, confirmedTotal }) {
      const ids = items.map((i) => i.id_producto);
      if (new Set(ids).size !== ids.length) {
        throw new DomainError('Cada producto debe aparecer una sola vez; sumar las cantidades', 422);
      }

      const lockKeys = [`gb:table:${tableId}`, ...ids.map((i) => `gb:product:${i}`)];
      const saved = await orderRepository.withLock(lockKeys, async (tx) => {
        const snapshot = await catalogGateway.getSnapshot({ tableId, productIds: ids });
        const order = Order.create({
          tableId,
          userId,
          requestedItems: items,
          catalogProducts: snapshot.productos,
          confirmedTotal,
        });
        return orderRepository.save(order, tx);
      });

      cache.invalidatePrefix('orders:');
      events.publish('notify_kds_new_order', saved);
      return saved;
    },

    async transitionOrderStatus({ orderId, nextStatus, actorRole }) {
      const result = await orderRepository.updateStatusAtomic(orderId, (currentStatus) => {
        Order.assertTransition(currentStatus, nextStatus, actorRole);
        return nextStatus;
      });

      if (!result) throw new DomainError('Pedido no encontrado', 404);

      cache.invalidatePrefix('orders:');
      events.publish('audit_order_state_change', {
        id_pedido: orderId,
        from: result.previousStatus,
        to: nextStatus,
      });
      return { id_pedido: orderId, estado: nextStatus };
    },

    async getActiveTableIds() {
      const cached = cache.get('orders:active_tables');
      if (cached) return cached;
      const activeIds = await orderRepository.findActiveTableIds();
      const payload = { activeIds };
      cache.set('orders:active_tables', payload, 3000);
      return payload;
    },

    async hasTableHistory(tableId) {
      const hasHistory = await orderRepository.hasTableHistory(tableId);
      return { hasHistory };
    },

    async hasProductHistory(productId) {
      const hasHistory = await orderRepository.hasProductHistory(productId);
      return { hasHistory };
    },

    async exportOrders() {
      return orderRepository.exportAll();
    },

    async restoreOrders(payload) {
      const restored = await orderRepository.restoreAll(payload);
      cache.invalidatePrefix('orders:');
      return { ok: true, restored };
    },
  };
}
