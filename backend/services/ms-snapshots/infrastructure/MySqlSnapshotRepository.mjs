import { Snapshot } from '../domain/Snapshot.mjs';

/**
 * Adaptador Secundario (Persistencia MySQL) para SnapshotRepository.
 */
export class MySqlSnapshotRepository {
  constructor(db) {
    this.db = db;
    this.tableReady = false;
  }

  async ping() {
    await this.db.query('SELECT 1');
  }

  async #ensureTable() {
    if (this.tableReady) return;
    await this.db.query(`
      CREATE TABLE IF NOT EXISTS system_snapshots (
        id_snapshot VARCHAR(64) PRIMARY KEY,
        version_tag VARCHAR(64) NOT NULL,
        branch VARCHAR(64) NOT NULL,
        commit_hash VARCHAR(64) NOT NULL,
        autor_id INT NOT NULL,
        autor_nombre VARCHAR(50) NOT NULL,
        autor_rol VARCHAR(30) NOT NULL,
        descripcion VARCHAR(255) NOT NULL,
        tipo ENUM('git_release','audit_snapshot','recovery_point') NOT NULL DEFAULT 'recovery_point',
        estado_json LONGTEXT NOT NULL,
        creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX ix_snapshots_creado (creado_en DESC)
      ) ENGINE=InnoDB
    `);
    this.tableReady = true;
  }

  async count() {
    await this.#ensureTable();
    const [[row]] = await this.db.query('SELECT COUNT(*) AS n FROM system_snapshots');
    return Number(row.n);
  }

  async findLatest(limit = 50) {
    await this.#ensureTable();
    const [rows] = await this.db.execute(
      'SELECT id_snapshot, version_tag, branch, commit_hash, autor_id, autor_nombre, autor_rol, descripcion, tipo, creado_en FROM system_snapshots ORDER BY creado_en DESC LIMIT ?',
      [limit]
    );
    return rows.map(
      (r) =>
        new Snapshot({
          id: r.id_snapshot,
          versionTag: r.version_tag,
          branch: r.branch,
          commitHash: r.commit_hash,
          authorId: r.autor_id,
          authorName: r.autor_nombre,
          authorRole: r.autor_rol,
          description: r.descripcion,
          type: r.tipo,
          timestamp: r.creado_en instanceof Date ? r.creado_en.toISOString() : String(r.creado_en),
        })
    );
  }

  async save(snapshot) {
    await this.#ensureTable();
    await this.db.execute(
      'INSERT INTO system_snapshots(id_snapshot, version_tag, branch, commit_hash, autor_id, autor_nombre, autor_rol, descripcion, tipo, estado_json) VALUES(?,?,?,?,?,?,?,?,?,?)',
      [
        snapshot.id,
        snapshot.versionTag,
        snapshot.branch,
        snapshot.commitHash,
        snapshot.authorId,
        snapshot.authorName,
        snapshot.authorRole,
        snapshot.description,
        snapshot.type,
        JSON.stringify(snapshot.state),
      ]
    );
  }

  async findByIdWithState(id) {
    await this.#ensureTable();
    const [[row]] = await this.db.execute(
      'SELECT id_snapshot, version_tag, branch, commit_hash, autor_id, autor_nombre, autor_rol, descripcion, tipo, estado_json, creado_en FROM system_snapshots WHERE id_snapshot=? LIMIT 1',
      [id]
    );
    if (!row) return null;
    return new Snapshot({
      id: row.id_snapshot,
      versionTag: row.version_tag,
      branch: row.branch,
      commitHash: row.commit_hash,
      authorId: row.autor_id,
      authorName: row.autor_nombre,
      authorRole: row.autor_rol,
      description: row.descripcion,
      type: row.tipo,
      state: JSON.parse(row.estado_json),
      timestamp: row.creado_en instanceof Date ? row.creado_en.toISOString() : String(row.creado_en),
    });
  }
}
