import { User } from '../domain/User.mjs';
import { AccessTokenRequest, PasswordResetRequest } from '../domain/AccessTokenRequest.mjs';

/**
 * Adaptador Secundario (Persistencia MySQL) para el puerto UserRepository.
 */
export class MySqlUserRepository {
  constructor(db) {
    this.db = db;
    this._securityTablesReady = null;
  }

  async ensureSecurityTables() {
    if (!this._securityTablesReady) {
      this._securityTablesReady = (async () => {
        await this.db.query(`
          CREATE TABLE IF NOT EXISTS solicitudes_acceso (
            id_solicitud INT AUTO_INCREMENT PRIMARY KEY,
            id_usuario INT NOT NULL,
            nombre_usuario VARCHAR(50) NOT NULL,
            rol VARCHAR(30) NOT NULL,
            motivo VARCHAR(200) DEFAULT '',
            estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
            token_hash CHAR(64) NULL,
            expira_en DATETIME NULL,
            aprobado_por INT NULL,
            creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_sol_acceso_estado (estado, creado_en),
            INDEX idx_sol_acceso_user_hash (id_usuario, token_hash)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        await this.db.query(`
          CREATE TABLE IF NOT EXISTS solicitudes_recuperacion (
            id_recuperacion INT AUTO_INCREMENT PRIMARY KEY,
            id_usuario INT NOT NULL,
            nombre_usuario VARCHAR(50) NOT NULL,
            estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
            codigo_hash CHAR(64) NULL,
            expira_en DATETIME NULL,
            aprobado_por INT NULL,
            creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_sol_recup_estado (estado, creado_en),
            INDEX idx_sol_recup_user_hash (id_usuario, codigo_hash)
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
      })().catch((err) => {
        this._securityTablesReady = null;
        throw err;
      });
    }
    return this._securityTablesReady;
  }

  async ping() {
    await this.db.query('SELECT 1');
  }

  async findActiveBySessionHash(tokenHash) {
    const [rows] = await this.db.execute(
      'SELECT id_usuario, nombre_usuario, rol, activo FROM usuarios WHERE sesion_token_hash=? AND sesion_expira_en>NOW() AND activo=1 LIMIT 1',
      [tokenHash]
    );
    return rows[0] ? User.fromRecord(rows[0]) : null;
  }

  async findAuthRecordByUsername(username) {
    const [rows] = await this.db.execute(
      'SELECT id_usuario, nombre_usuario, contrasena_hash, rol, activo FROM usuarios WHERE nombre_usuario=? LIMIT 1',
      [username]
    );
    return rows[0] || null;
  }

  async saveSession(userId, tokenHash, ttlSeconds) {
    await this.db.execute(
      'UPDATE usuarios SET sesion_token_hash=?, sesion_expira_en=DATE_ADD(NOW(),INTERVAL ? SECOND) WHERE id_usuario=?',
      [tokenHash, ttlSeconds, userId]
    );
  }

  async clearSessionByHash(tokenHash) {
    await this.db.execute(
      'UPDATE usuarios SET sesion_token_hash=NULL, sesion_expira_en=NULL WHERE sesion_token_hash=?',
      [tokenHash]
    );
  }

  async findPaginated({ limit, offset, cursor }) {
    const [rows] = cursor
      ? await this.db.execute(
          'SELECT id_usuario, nombre_usuario, rol, activo FROM usuarios WHERE id_usuario > ? ORDER BY id_usuario ASC LIMIT ?',
          [cursor, limit]
        )
      : await this.db.execute(
          'SELECT id_usuario, nombre_usuario, rol, activo FROM usuarios ORDER BY id_usuario ASC LIMIT ? OFFSET ?',
          [limit, offset]
        );
    return rows.map(User.fromRecord);
  }

  async findAll() {
    const [rows] = await this.db.query(
      'SELECT id_usuario, nombre_usuario, rol, activo FROM usuarios ORDER BY id_usuario ASC'
    );
    return rows.map(User.fromRecord);
  }

  async create(user, passwordHash) {
    const [r] = await this.db.execute(
      'INSERT INTO usuarios (nombre_usuario, contrasena_hash, rol, activo) VALUES(?,?,?,1)',
      [user.nombre_usuario, passwordHash, user.rol]
    );
    return new User({
      id: r.insertId,
      nombreUsuario: user.nombre_usuario,
      rol: user.rol,
      activo: true,
    });
  }

  async updateAtomic(id, resolveChanges) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [[target]] = await conn.execute(
        'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario=? FOR UPDATE',
        [id]
      );
      let activeAdminCount = 0;
      if (target && target.rol === 'administrador') {
        const [[count]] = await conn.query(
          'SELECT COUNT(*) AS n FROM usuarios WHERE rol="administrador" AND activo=1'
        );
        activeAdminCount = Number(count.n);
      }

      const changes = await resolveChanges({ target, activeAdminCount });

      const cols = [];
      const params = [];
      if (changes.nombre_usuario !== undefined) {
        cols.push('nombre_usuario=?');
        params.push(changes.nombre_usuario);
      }
      if (changes.rol !== undefined) {
        cols.push('rol=?');
        params.push(changes.rol);
      }
      if (changes.revokeSession) {
        cols.push('sesion_token_hash=NULL', 'sesion_expira_en=NULL');
      }
      params.push(id);

      await conn.execute(`UPDATE usuarios SET ${cols.join(',')} WHERE id_usuario=?`, params);
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  async deactivateAtomic(id, assertCanDeactivate) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [[target]] = await conn.execute(
        'SELECT id_usuario, rol, activo FROM usuarios WHERE id_usuario=? FOR UPDATE',
        [id]
      );
      let activeAdminCount = 0;
      if (target && target.rol === 'administrador' && target.activo) {
        const [[count]] = await conn.query(
          'SELECT COUNT(*) AS n FROM usuarios WHERE rol="administrador" AND activo=1'
        );
        activeAdminCount = Number(count.n);
      }

      await assertCanDeactivate({ target, activeAdminCount });

      await conn.execute(
        'UPDATE usuarios SET activo=0, sesion_token_hash=NULL, sesion_expira_en=NULL WHERE id_usuario=?',
        [id]
      );
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  async restoreAll(usuarios, preserveActor) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      for (const u of usuarios || []) {
        const isActor = preserveActor && u.id_usuario === preserveActor.id_usuario;
        const activo = isActor ? 1 : u.activo ? 1 : 0;
        const rol = isActor ? preserveActor.rol : u.rol;
        await conn.execute('UPDATE usuarios SET nombre_usuario=?, rol=?, activo=? WHERE id_usuario=?', [
          u.nombre_usuario,
          rol,
          activo,
          u.id_usuario,
        ]);
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async createAccessRequest({ userId, username, rol, motivo }) {
    await this.ensureSecurityTables();
    const [r] = await this.db.execute(
      'INSERT INTO solicitudes_acceso (id_usuario, nombre_usuario, rol, motivo, estado) VALUES (?,?,?,?,?)',
      [userId, username, rol, String(motivo || '').trim().slice(0, 200), 'pendiente']
    );
    return {
      id_solicitud: r.insertId,
      id_usuario: userId,
      nombre_usuario: username,
      rol,
      motivo: String(motivo || '').trim().slice(0, 200),
      estado: 'pendiente',
    };
  }

  async listAccessRequests() {
    await this.ensureSecurityTables();
    const [rows] = await this.db.query(
      `SELECT id_solicitud, id_usuario, nombre_usuario, rol, motivo, estado, expira_en, aprobado_por, creado_en
       FROM solicitudes_acceso
       ORDER BY FIELD(estado, 'pendiente', 'aprobado', 'usado', 'rechazado'), creado_en DESC
       LIMIT 50`
    );
    return rows;
  }

  async findAccessRequestById(id) {
    await this.ensureSecurityTables();
    const [rows] = await this.db.execute(
      `SELECT id_solicitud, id_usuario, nombre_usuario, rol, motivo, estado, expira_en, aprobado_por, creado_en
       FROM solicitudes_acceso WHERE id_solicitud=? LIMIT 1`,
      [id]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return new AccessTokenRequest({
      id: r.id_solicitud,
      userId: r.id_usuario,
      username: r.nombre_usuario,
      rol: r.rol,
      motivo: r.motivo,
      estado: r.estado,
      expiraEn: r.expira_en,
      creadoEn: r.creado_en,
      aprobadoPor: r.aprobado_por,
    });
  }

  async approveAccessRequest({ id, tokenHash, adminId, ttlSeconds }) {
    await this.ensureSecurityTables();
    await this.db.execute(
      `UPDATE solicitudes_acceso
       SET estado='aprobado', token_hash=?, aprobado_por=?, expira_en=DATE_ADD(NOW(), INTERVAL ? SECOND)
       WHERE id_solicitud=?`,
      [tokenHash, adminId, ttlSeconds, id]
    );
  }

  async rejectAccessRequest({ id, adminId }) {
    await this.ensureSecurityTables();
    await this.db.execute(
      `UPDATE solicitudes_acceso SET estado='rechazado', aprobado_por=? WHERE id_solicitud=?`,
      [adminId, id]
    );
  }

  async findApprovedAccessRequest({ userId, tokenHash }) {
    await this.ensureSecurityTables();
    const [rows] = await this.db.execute(
      `SELECT id_solicitud, id_usuario, nombre_usuario, rol, motivo, estado, expira_en, aprobado_por, creado_en
       FROM solicitudes_acceso
       WHERE id_usuario=? AND token_hash=?
       ORDER BY id_solicitud DESC LIMIT 1`,
      [userId, tokenHash]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return new AccessTokenRequest({
      id: r.id_solicitud,
      userId: r.id_usuario,
      username: r.nombre_usuario,
      rol: r.rol,
      motivo: r.motivo,
      estado: r.estado,
      expiraEn: r.expira_en,
      creadoEn: r.creado_en,
      aprobadoPor: r.aprobado_por,
    });
  }

  async markAccessRequestUsed(id) {
    await this.ensureSecurityTables();
    await this.db.execute(`UPDATE solicitudes_acceso SET estado='usado' WHERE id_solicitud=?`, [id]);
  }

  async createPasswordResetRequest({ userId, username }) {
    await this.ensureSecurityTables();
    const [r] = await this.db.execute(
      'INSERT INTO solicitudes_recuperacion (id_usuario, nombre_usuario, estado) VALUES (?,?,?)',
      [userId, username, 'pendiente']
    );
    return {
      id_recuperacion: r.insertId,
      id_usuario: userId,
      nombre_usuario: username,
      estado: 'pendiente',
    };
  }

  async listPasswordResetRequests() {
    await this.ensureSecurityTables();
    const [rows] = await this.db.query(
      `SELECT id_recuperacion, id_usuario, nombre_usuario, estado, expira_en, aprobado_por, creado_en
       FROM solicitudes_recuperacion
       ORDER BY FIELD(estado, 'pendiente', 'aprobado', 'usado', 'rechazado'), creado_en DESC
       LIMIT 50`
    );
    return rows;
  }

  async findPasswordResetById(id) {
    await this.ensureSecurityTables();
    const [rows] = await this.db.execute(
      `SELECT id_recuperacion, id_usuario, nombre_usuario, estado, expira_en, creado_en
       FROM solicitudes_recuperacion WHERE id_recuperacion=? LIMIT 1`,
      [id]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return new PasswordResetRequest({
      id: r.id_recuperacion,
      userId: r.id_usuario,
      username: r.nombre_usuario,
      estado: r.estado,
      expiraEn: r.expira_en,
      creadoEn: r.creado_en,
    });
  }

  async approvePasswordReset({ id, codeHash, adminId, ttlSeconds }) {
    await this.ensureSecurityTables();
    await this.db.execute(
      `UPDATE solicitudes_recuperacion
       SET estado='aprobado', codigo_hash=?, aprobado_por=?, expira_en=DATE_ADD(NOW(), INTERVAL ? SECOND)
       WHERE id_recuperacion=?`,
      [codeHash, adminId, ttlSeconds, id]
    );
  }

  async findApprovedPasswordReset({ userId, codeHash }) {
    await this.ensureSecurityTables();
    const [rows] = await this.db.execute(
      `SELECT id_recuperacion, id_usuario, nombre_usuario, estado, expira_en, creado_en
       FROM solicitudes_recuperacion
       WHERE id_usuario=? AND codigo_hash=?
       ORDER BY id_recuperacion DESC LIMIT 1`,
      [userId, codeHash]
    );
    if (!rows[0]) return null;
    const r = rows[0];
    return new PasswordResetRequest({
      id: r.id_recuperacion,
      userId: r.id_usuario,
      username: r.nombre_usuario,
      estado: r.estado,
      expiraEn: r.expira_en,
      creadoEn: r.creado_en,
    });
  }

  async completePasswordReset({ requestId, userId, newPasswordHash }) {
    await this.ensureSecurityTables();
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        'UPDATE usuarios SET contrasena_hash=?, sesion_token_hash=NULL, sesion_expira_en=NULL WHERE id_usuario=?',
        [newPasswordHash, userId]
      );
      await conn.execute(`UPDATE solicitudes_recuperacion SET estado='usado' WHERE id_recuperacion=?`, [
        requestId,
      ]);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}
