import { Product } from '../domain/Product.mjs';
import { Table } from '../domain/Table.mjs';
import { DomainError } from '../domain/DomainError.mjs';

/**
 * Casos de Uso del Bounded Context: Catálogo y Salón (Productos y Mesas).
 */
export function createCatalogUseCases({ catalogRepository, ordersGateway, cache }) {
  return {
    async listProducts({ limit = 100, offset = 0, cursor = null }) {
      const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 250);
      const safeOffset = Math.max(Number(offset) || 0, 0);
      const safeCursor = cursor ? Number(cursor) : null;

      const cacheKey = `catalog:products:${safeLimit}:${safeOffset}:${safeCursor || 0}`;
      const cached = cache.get(cacheKey);
      if (cached) return { payload: cached, cacheHit: true };

      const productos = await catalogRepository.findProductsPaginated({
        limit: safeLimit,
        offset: safeOffset,
        cursor: safeCursor,
      });
      const serialized = productos.map((p) => p.toJSON());
      const nextCursor = serialized.length === safeLimit ? serialized[serialized.length - 1].id_producto : null;
      const payload = {
        productos: serialized,
        pagination: { limit: safeLimit, offset: safeOffset, nextCursor, hasMore: serialized.length === safeLimit },
      };
      cache.set(cacheKey, payload, 15000);
      return { payload, cacheHit: false };
    },

    async createProduct({ nombre, descripcion, precio }) {
      const entity = new Product({ nombre, descripcion, precio, disponible: true });
      const created = await catalogRepository.createProduct(entity);
      cache.invalidatePrefix('catalog:products:');
      return created.toJSON();
    },

    async updateProduct(id, { nombre, descripcion, precio }) {
      const entity = new Product({ id, nombre, descripcion, precio, disponible: true });
      await catalogRepository.withResourceLock(`gb:product:${id}`, async (conn) => {
        const updated = await catalogRepository.updateProduct(entity, conn);
        if (!updated) throw new DomainError('Producto no encontrado', 404);
      });
      cache.invalidatePrefix('catalog:products:');
    },

    async setProductAvailability(id, disponible) {
      await catalogRepository.withResourceLock(`gb:product:${id}`, async (conn) => {
        const updated = await catalogRepository.updateProductAvailability(id, Boolean(disponible), conn);
        if (!updated) throw new DomainError('Producto no encontrado', 404);
      });
      cache.invalidatePrefix('catalog:products:');
    },

    async deleteProduct(id) {
      await catalogRepository.withResourceLock(`gb:product:${id}`, async (conn) => {
        const hasHistory = await ordersGateway.hasProductHistory(id);
        Product.assertCanDelete(hasHistory);
        const deleted = await catalogRepository.deleteProduct(id, conn);
        if (!deleted) throw new DomainError('Producto no encontrado', 404);
      });
      cache.invalidatePrefix('catalog:products:');
    },

    async listTables({ limit = 100, offset = 0 }) {
      const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 250);
      const safeOffset = Math.max(Number(offset) || 0, 0);

      const [tables, activeIds] = await Promise.all([
        catalogRepository.findTablesPaginated({ limit: safeLimit, offset: safeOffset }),
        ordersGateway.getActiveTableIds(),
      ]);

      const occupied = new Set(activeIds);
      return {
        mesas: tables.map((t) => t.withOccupancy(occupied.has(t.id_mesa))),
        pagination: { limit: safeLimit, offset: safeOffset, hasMore: tables.length === safeLimit },
      };
    },

    async createTable({ numero_mesa }) {
      const entity = new Table({ numeroMesa: numero_mesa });
      const created = await catalogRepository.createTable(entity);
      cache.invalidatePrefix('catalog:tables:');
      return { id_mesa: created.id_mesa, numero_mesa: created.numero_mesa };
    },

    async updateTable(id, { numero_mesa }) {
      const entity = new Table({ id, numeroMesa: numero_mesa });
      await catalogRepository.withResourceLock(`gb:table:${id}`, async (conn) => {
        const updated = await catalogRepository.updateTable(entity, conn);
        if (!updated) throw new DomainError('Mesa no encontrada', 404);
      });
      cache.invalidatePrefix('catalog:tables:');
    },

    async deleteTable(id) {
      await catalogRepository.withResourceLock(`gb:table:${id}`, async (conn) => {
        const hasHistory = await ordersGateway.hasTableHistory(id);
        Table.assertCanDelete(hasHistory);
        const deleted = await catalogRepository.deleteTable(id, conn);
        if (!deleted) throw new DomainError('Mesa no encontrada', 404);
      });
      cache.invalidatePrefix('catalog:tables:');
    },

    async getOrderSnapshot({ tableId, productIds }) {
      const uniqueIds = [...new Set(productIds)];
      const { mesa, productos } = await catalogRepository.findSnapshotData(tableId, uniqueIds);
      if (!mesa) throw new DomainError('La mesa no existe', 422);
      if (productos.length !== uniqueIds.length || productos.some((p) => !p.disponible)) {
        throw new DomainError('Producto inexistente o no disponible', 422);
      }
      return {
        mesa: { id_mesa: mesa.id_mesa, numero_mesa: mesa.numero_mesa },
        productos: productos.map((p) => p.toJSON()),
      };
    },

    async exportCatalog() {
      return catalogRepository.exportAll();
    },

    async restoreCatalog(payload) {
      const restored = await catalogRepository.restoreAll(payload);
      cache.invalidatePrefix('catalog:');
      return { ok: true, restored };
    },
  };
}
