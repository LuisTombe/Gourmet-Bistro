import 'dotenv/config';
import express from 'express';
import {
  poolFor,
  apiError,
  otelTraceMiddleware,
  compressionAndCacheMiddleware,
  securityHeadersMiddleware,
  cacheGet,
  cacheSet,
  cacheInvalidatePrefix,
  enqueueJob,
} from '../shared/infra.mjs';
import { MySqlOrderRepository } from './infrastructure/MySqlOrderRepository.mjs';
import { HttpCatalogGateway } from './infrastructure/HttpCatalogGateway.mjs';
import { createOrderUseCases } from './application/OrderUseCases.mjs';
import { createOrdersRouter } from './interfaces/http/ordersRouter.mjs';

// Composition Root — ms-pedidos (Arquitectura Hexagonal + DDD)
const db = poolFor('pedidos');
const orderRepository = new MySqlOrderRepository(db);
const catalogGateway = new HttpCatalogGateway();
const cache = {
  get: cacheGet,
  set: cacheSet,
  invalidatePrefix: cacheInvalidatePrefix,
};
const events = {
  publish: (eventName, payload) => enqueueJob(eventName, payload, async () => {}),
};

const useCases = createOrderUseCases({ orderRepository, catalogGateway, cache, events });

const app = express();
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(otelTraceMiddleware('ms-pedidos'));
app.use(compressionAndCacheMiddleware);
app.use(express.json({ limit: '2mb' }));
app.use(createOrdersRouter({ useCases, orderRepository }));
app.use(apiError);

const PORT = Number(process.env.ORDERS_PORT) || 4003;
app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`ms-pedidos :${PORT}`));
