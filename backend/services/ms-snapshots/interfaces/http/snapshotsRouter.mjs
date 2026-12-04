import express from 'express';
import { z } from 'zod';
import { requireRole, asyncRoute, getServiceMetrics } from '../../../shared/infra.mjs';
import { SNAPSHOT_TYPES } from '../../domain/Snapshot.mjs';

const snapshotCreateSchema = z
  .object({
    descripcion: z.string().trim().min(1).max(255),
    version_tag: z.string().trim().min(1).max(64).optional(),
    tipo: z.enum(SNAPSHOT_TYPES).optional(),
  })
  .strict();

/**
 * Adaptador Primario (HTTP/Express) para ms-snapshots.
 */
export function createSnapshotsRouter({ useCases, snapshotRepository }) {
  const router = express.Router();

  router.get(
    '/health',
    asyncRoute(async (_req, res) => {
      await snapshotRepository.ping();
      res.json({ service: 'ms-snapshots', status: 'ok' });
    })
  );

  router.get('/metrics', requireRole('administrador'), (_req, res) => {
    res.json(getServiceMetrics('ms-snapshots'));
  });

  router.get(
    '/api/versionamiento/git',
    requireRole('administrador'),
    asyncRoute(async (_req, res) => {
      res.json(await useCases.getGitInfo());
    })
  );

  router.get(
    '/api/snapshots',
    requireRole('administrador'),
    asyncRoute(async (_req, res) => {
      res.json(await useCases.listSnapshots());
    })
  );

  router.post(
    '/api/snapshots',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const input = snapshotCreateSchema.parse(req.body);
      res.status(201).json(
        await useCases.createSnapshot({
          actor: req.actor,
          descripcion: input.descripcion,
          version_tag: input.version_tag,
          tipo: input.tipo,
        })
      );
    })
  );

  router.post(
    '/api/snapshots/:id/rollback',
    requireRole('administrador'),
    asyncRoute(async (req, res) => {
      const snapId = z.string().trim().min(1).max(64).parse(req.params.id);
      res.json(await useCases.rollbackSnapshot({ snapshotId: snapId, actor: req.actor }));
    })
  );

  return router;
}
