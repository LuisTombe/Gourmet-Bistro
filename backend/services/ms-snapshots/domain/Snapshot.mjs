import { DomainError } from './DomainError.mjs';

export const SNAPSHOT_TYPES = Object.freeze(['git_release', 'audit_snapshot', 'recovery_point']);

/**
 * Entidad de Dominio: Snapshot (Punto de auditoría y recuperación del clúster).
 */
export class Snapshot {
  constructor({
    id,
    versionTag,
    branch,
    commitHash,
    authorId,
    authorName,
    authorRole,
    description,
    type = 'recovery_point',
    state = null,
    timestamp = new Date().toISOString(),
  }) {
    const cleanDesc = typeof description === 'string' ? description.trim() : '';
    if (!cleanDesc || cleanDesc.length > 255) {
      throw new DomainError('Descripción del snapshot inválida', 422);
    }
    if (!SNAPSHOT_TYPES.includes(type)) {
      throw new DomainError('Tipo de snapshot inválido', 422);
    }
    this.id = id;
    this.versionTag = versionTag;
    this.branch = branch;
    this.commitHash = commitHash;
    this.authorId = authorId;
    this.authorName = authorName;
    this.authorRole = authorRole;
    this.description = cleanDesc;
    this.type = type;
    this.state = state;
    this.timestamp = timestamp;
  }

  static create({ gitInfo, existingCount, actor, description, versionTag, type, state }) {
    const id = `snap-${Date.now()}`;
    const resolvedTag = versionTag || `v1.${Number(existingCount) + 1}.0-${gitInfo.branch}`;
    return new Snapshot({
      id,
      versionTag: resolvedTag,
      branch: gitInfo.branch,
      commitHash: gitInfo.headHash,
      authorId: actor.id_usuario,
      authorName: actor.nombre_usuario,
      authorRole: actor.rol,
      description,
      type: type || 'recovery_point',
      state,
      timestamp: new Date().toISOString(),
    });
  }

  toSummaryDTO() {
    return {
      id: this.id,
      versionTag: this.versionTag,
      branch: this.branch,
      commitHash: this.commitHash,
      author: this.authorName,
      authorRole: this.authorRole,
      timestamp: this.timestamp,
      description: this.description,
      type: this.type,
    };
  }
}
