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
} from '../shared/infra.mjs';
import { MySqlCatalogRepository } from './infrastructure/MySqlCatalogRepository.mjs';
import { HttpOrdersGateway } from './infrastructure/HttpOrdersGateway.mjs';
import { createCatalogUseCases } from './application/CatalogUseCases.mjs';
import { createCatalogRouter } from './interfaces/http/catalogRouter.mjs';

// Composition Root — ms-catalogo (Arquitectura Hexagonal + DDD)
const db = poolFor('catalogo');
const catalogRepository = new MySqlCatalogRepository(db);
const ordersGateway = new HttpOrdersGateway();
const cache = {
  get: cacheGet,
  set: cacheSet,
  invalidatePrefix: cacheInvalidatePrefix,
};

const useCases = createCatalogUseCases({ catalogRepository, ordersGateway, cache });

const app = express();
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(otelTraceMiddleware('ms-catalogo'));
app.use(compressionAndCacheMiddleware);
app.use(express.json({ limit: '2mb' }));
app.use(createCatalogRouter({ useCases, catalogRepository }));
app.use(apiError);

const PORT = Number(process.env.CATALOG_PORT) || 4002;
app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`ms-catalogo :${PORT}`));
