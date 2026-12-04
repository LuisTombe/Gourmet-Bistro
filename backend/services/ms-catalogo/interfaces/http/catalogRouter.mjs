import express from 'express';
import { z } from 'zod';
import { requireRole, internalOnly, asyncRoute, getServiceMetrics } from '../../../shared/infra.mjs';

const productSchema = z
  .object({
    nombre: z.string().trim().min(1).max(100),
    descripcion: z.string().max(255).nullable().optional(),
    precio: z.number().finite().positive().multipleOf(0.01),
  })
  .strict();

const tableSchema = z.object({ numero_mesa: z.number().int().positive() }).strict();

const snapshotRequestSchema = z.object({
  id_mesa: z.number().int().positive(),
  ids: z.array(z.number().int().positive()).min(1).max(50),
});

const restoreSchema = z.object({
  productos: z.array(
    z.object({
      id_producto: z.number().int().positive(),
      nombre: z.string().trim().min(1).max(100),
      descripcion: z.string().max(255).nullable().optional(),
      precio: z.number().finite().positive(),
      disponible: z.boolean(),
    })
  ),
  mesas: z.array(
    z.object({
      id_mesa: z.number().int().positive(),
      numero_mesa: z.number().int().positive(),
    })
  ),
});

const parseId = (req) => z.coerce.number().int().positive().parse(req.params.id);

/**
 * Adaptador Primario (HTTP/Express) para ms-catalogo.
 */
export function createCatalogRouter({ useCases, catalogRepository }) {
  const router = express.Router();

  router.get(
    '/health',
    asyncRoute(async (_req, res) => {
      await catalogRepository.ping();
      res.json({ service: 'ms-catalogo', status: 'ok' });
    })
  );

  router.get('/metrics', requireRole('administrador'), (_req, res) => {
    res.json(getServiceMetrics('ms-catalogo'));
  });

  // Endpoints internos entre microservicios
  router.post(
    '/internal/catalog/snapshot',
    internalOnly,
    asyncRoute(async (req, res) => {
      const input = snapshotRequestSchema.parse(req.body);
      res.json(await useCases.getOrderSnapshot({ tableId: input.id_mesa, productIds: input.ids }));
    })
  );

  router.get(
    '/internal/catalog/export',
    internalOnly,
    asyncRoute(async (_req, res) => {
      res.json(await useCases.exportCatalog());
    })
  );

  router.post(
    '/internal/catalog/restore',
    internalOnly,
    asyncRoute(async (req, res) => {
      const payload = restoreSchema.parse(req.body);
      res.json(await useCases.restoreCatalog(payload));
    })
  );

  // Endpoints de Productos
  router.get(
    '/api/productos',
    requireRole('administrador', 'mesero', 'cocinero'),
    asyncRoute(async (req, res) => {
      const { payload, cacheHit } = await useCases.listProducts({
        limit: req.query.limit,
        offset: req.query.offset,
        cursor: req.query.cursor,
      });
      res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
      res.json(payload);
    })
  );

  router.post(
    '/api/productos',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const input = productSchema.parse(req.body);
      const producto = await useCases.createProduct(input);
      res.status(201).json({ producto });
    })
  );

  router.put(
    '/api/productos/:id',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const input = productSchema.parse(req.body);
      await useCases.updateProduct(parseId(req), input);
      res.json({ ok: true });
    })
  );

  router.patch(
    '/api/productos/:id/disponibilidad',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const { disponible } = z.object({ disponible: z.boolean() }).strict().parse(req.body);
      await useCases.setProductAvailability(parseId(req), disponible);
      res.json({ ok: true });
    })
  );

  router.delete(
    '/api/productos/:id',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      await useCases.deleteProduct(parseId(req));
      res.json({ ok: true });
    })
  );

  // Endpoints de Mesas
  router.get(
    '/api/mesas',
    requireRole('administrador', 'mesero'),
    asyncRoute(async (req, res) => {
      res.json(
        await useCases.listTables({
          limit: req.query.limit,
          offset: req.query.offset,
        })
      );
    })
  );

  router.post(
    '/api/mesas',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const input = tableSchema.parse(req.body);
      const mesa = await useCases.createTable(input);
      res.status(201).json({ mesa });
    })
  );

  router.put(
    '/api/mesas/:id',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const input = tableSchema.parse(req.body);
      await useCases.updateTable(parseId(req), input);
      res.json({ ok: true });
    })
  );

  router.delete(
    '/api/mesas/:id',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      await useCases.deleteTable(parseId(req));
      res.json({ ok: true });
    })
  );

  return router;
}
