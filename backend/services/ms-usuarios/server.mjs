import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import {
  poolFor,
  hashToken,
  issueToken,
  apiError,
  otelTraceMiddleware,
  compressionAndCacheMiddleware,
  securityHeadersMiddleware,
  cacheGet,
  cacheSet,
  cacheInvalidatePrefix,
  enqueueJob,
} from '../shared/infra.mjs';
import { MySqlUserRepository } from './infrastructure/MySqlUserRepository.mjs';
import { BcryptPasswordHasher } from './infrastructure/BcryptPasswordHasher.mjs';
import { createUserUseCases } from './application/UserUseCases.mjs';
import { createUsersRouter } from './interfaces/http/usersRouter.mjs';

// Composition Root — ms-usuarios (Arquitectura Hexagonal + DDD)
const db = poolFor('usuarios');
const userRepository = new MySqlUserRepository(db);
const passwordHasher = new BcryptPasswordHasher(12);
const tokenService = {
  hash: hashToken,
  issue: issueToken,
  issueAccessCode: () =>
    `MLK-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
  issueResetCode: () => crypto.randomBytes(3).toString('hex').toUpperCase(),
};
const cache = {
  get: cacheGet,
  set: cacheSet,
  invalidatePrefix: cacheInvalidatePrefix,
};
const events = {
  publish: (eventName, payload) => enqueueJob(eventName, payload, async () => {}),
};

const useCases = createUserUseCases({ userRepository, passwordHasher, tokenService, cache, events });

const app = express();
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(otelTraceMiddleware('ms-usuarios'));
app.use(compressionAndCacheMiddleware);
app.use(express.json({ limit: '16kb' }));
app.use(createUsersRouter({ useCases, userRepository }));
app.use(apiError);

const PORT = Number(process.env.USERS_PORT) || 4001;
app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`ms-usuarios :${PORT}`));
