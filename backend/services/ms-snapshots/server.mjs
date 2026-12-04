import 'dotenv/config';
import express from 'express';
import {
  poolFor,
  apiError,
  otelTraceMiddleware,
  compressionAndCacheMiddleware,
  securityHeadersMiddleware,
} from '../shared/infra.mjs';
import { MySqlSnapshotRepository } from './infrastructure/MySqlSnapshotRepository.mjs';
import { GitCliAdapter } from './infrastructure/GitCliAdapter.mjs';
import { HttpClusterStateGateway } from './infrastructure/HttpClusterStateGateway.mjs';
import { createSnapshotUseCases } from './application/SnapshotUseCases.mjs';
import { createSnapshotsRouter } from './interfaces/http/snapshotsRouter.mjs';

// Composition Root — ms-snapshots (Arquitectura Hexagonal + DDD)
const db = poolFor('usuarios');
const snapshotRepository = new MySqlSnapshotRepository(db);
const gitAdapter = new GitCliAdapter();
const clusterStateGateway = new HttpClusterStateGateway();

const useCases = createSnapshotUseCases({
  snapshotRepository,
  gitAdapter,
  clusterStateGateway,
});

const app = express();
app.disable('x-powered-by');
app.use(securityHeadersMiddleware);
app.use(otelTraceMiddleware('ms-snapshots'));
app.use(compressionAndCacheMiddleware);
app.use(express.json({ limit: '128kb' }));
app.use(createSnapshotsRouter({ useCases, snapshotRepository }));
app.use(apiError);

const PORT = Number(process.env.SNAPSHOTS_PORT) || 4004;
app.listen(PORT, process.env.HOST || '127.0.0.1', () => console.log(`ms-snapshots :${PORT}`));
