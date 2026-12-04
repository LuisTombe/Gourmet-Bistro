import express from 'express';
import { z } from 'zod';
import { requireRole, internalOnly, asyncRoute, getServiceMetrics } from '../../../shared/infra.mjs';
import { ALL_STATES } from '../../domain/OrderStatus.mjs';

const createOrderSchema = z
  .object({
    id_mesa: z.number().int().positive(),
    items: z
      .array(
        z
          .object({
            id_producto: z.number().int().positive(),
            cantidad: z.number().int().positive(),
          })
          .strict()
      )
      .min(1)
      .max(50),
    total_confirmado: z.number().finite().positive(),
  })
  .strict();

const statusSchema = z.object({ estado: z.enum(ALL_STATES) }).strict();

const restoreSchema = z.object({
  pedidos: z.array(
    z.object({
      id_pedido: z.number().int().positive(),
      id_mesa: z.number().int().positive(),
      id_usuario: z.number().int().positive(),
      fecha_pedido: z.union([z.string(), z.date()]),
      estado: z.string().max(30),
      total: z.number().finite().positive(),
    })
  ),
  detalle_pedido: z.array(
    z.object({
      id_detalle: z.number().int().positive(),
      id_pedido: z.number().int().positive(),
      id_producto: z.number().int().positive(),
      nombre_producto: z.string().min(1).max(100),
      cantidad: z.number().int().positive(),
      precio_unitario: z.number().finite().positive(),
      subtotal: z.number().finite().positive(),
    })
  ),
});

const parseId = (req) => z.coerce.number().int().positive().parse(req.params.id);

/**
 * Adaptador Primario (HTTP/Express) para ms-pedidos.
 */
export function createOrdersRouter({ useCases, orderRepository }) {
  const router = express.Router();

  router.get(
    '/health',
    asyncRoute(async (_req, res) => {
      await orderRepository.ping();
      res.json({ service: 'ms-pedidos', status: 'ok' });
    })
  );

  router.get('/metrics', requireRole('administrador'), (_req, res) => {
    res.json(getServiceMetrics('ms-pedidos'));
  });

  // Endpoints internos entre microservicios
  router.get(
    '/internal/pedidos/active-table-ids',
    internalOnly,
    asyncRoute(async (_req, res) => {
      res.json(await useCases.getActiveTableIds());
    })
  );

  router.get(
    '/internal/pedidos/table/:id/has-history',
    internalOnly,
    asyncRoute(async (req, res) => {
      res.json(await useCases.hasTableHistory(parseId(req)));
    })
  );

  router.get(
    '/internal/pedidos/product/:id/has-history',
    internalOnly,
    asyncRoute(async (req, res) => {
      res.json(await useCases.hasProductHistory(parseId(req)));
    })
  );

  router.get(
    '/internal/pedidos/export',
    internalOnly,
    asyncRoute(async (_req, res) => {
      res.json(await useCases.exportOrders());
    })
  );

  router.post(
    '/internal/pedidos/restore',
    internalOnly,
    asyncRoute(async (req, res) => {
      const payload = restoreSchema.parse(req.body);
      res.json(await useCases.restoreOrders(payload));
    })
  );

  // Endpoints públicos de dominio
  router.get(
    '/api/pedidos',
    requireRole('administrador', 'mesero', 'cocinero'),
    asyncRoute(async (req, res) => {
      const estado = req.query.estado ? z.enum(ALL_STATES).parse(req.query.estado) : null;
      const { payload, cacheHit } = await useCases.listOrders({
        estado,
        limit: req.query.limit,
        offset: req.query.offset,
        cursor: req.query.cursor,
      });
      res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
      res.json(payload);
    })
  );

  router.get(
    '/api/pedidos/:id',
    requireRole('administrador', 'mesero', 'cocinero'),
    asyncRoute(async (req, res) => {
      const pedido = await useCases.getOrderById(parseId(req));
      res.json({ pedido });
    })
  );

  router.post(
    '/api/pedidos',
    requireRole('administrador', 'mesero'),
    asyncRoute(async (req, res) => {
      const input = createOrderSchema.parse(req.body);
      const pedido = await useCases.createOrder({
        tableId: input.id_mesa,
        userId: req.actor.id_usuario,
        items: input.items,
        confirmedTotal: input.total_confirmado,
      });
      res.status(201).json({ pedido });
    })
  );

  router.patch(
    '/api/pedidos/:id/estado',
    requireRole('administrador', 'mesero', 'cocinero'),
    asyncRoute(async (req, res) => {
      const { estado } = statusSchema.parse(req.body);
      const pedido = await useCases.transitionOrderStatus({
        orderId: parseId(req),
        nextStatus: estado,
        actorRole: req.actor.rol,
      });
      res.json({ pedido });
    })
  );

  return router;
}
