import { User } from '../domain/User.mjs';

/**
 * Adaptador Secundario (Persistencia MySQL) para el puerto UserRepository.
 */
export class MySqlUserRepository {
  constructor(db) {
    this.db = db;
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
}
