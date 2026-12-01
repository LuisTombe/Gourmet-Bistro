import { Snapshot } from '../domain/Snapshot.mjs';
import { DomainError } from '../domain/DomainError.mjs';

/**
 * Casos de Uso del Bounded Context: Auditoría, Snapshots y Versionamiento (ms-snapshots).
 */
export function createSnapshotUseCases({ snapshotRepository, gitAdapter, clusterStateGateway }) {
  return {
    async getGitInfo() {
      return gitAdapter.readInfo();
    },

    async listSnapshots() {
      const snapshots = await snapshotRepository.findLatest(50);
      return { snapshots: snapshots.map((s) => s.toSummaryDTO()) };
    },

    async createSnapshot({ actor, descripcion, version_tag, tipo }) {
      const [gitInfo, clusterState, existingCount] = await Promise.all([
        gitAdapter.readInfo(),
        clusterStateGateway.exportClusterState(),
        snapshotRepository.count(),
      ]);

      const snapshot = Snapshot.create({
        gitInfo,
        existingCount,
        actor,
        description: descripcion,
        versionTag: version_tag,
        type: tipo,
        state: clusterState,
      });

      await snapshotRepository.save(snapshot);
      return { snapshot: snapshot.toSummaryDTO() };
    },

    async rollbackSnapshot({ snapshotId, actor }) {
      const snapshot = await snapshotRepository.findByIdWithState(snapshotId);
      if (!snapshot) {
        throw new DomainError('Punto de restauración no encontrado', 404);
      }

      await clusterStateGateway.restoreClusterState(snapshot.state, actor);
      return { ok: true, versionTag: snapshot.versionTag, id: snapshot.id };
    },
  };
}
