import { DomainError } from './DomainError.mjs';

export const ROLES = Object.freeze(['administrador', 'mesero', 'cocinero']);

/**
 * Entidad de Dominio: User (Identidad y Acceso).
 */
export class User {
  constructor({ id = null, nombreUsuario, rol, activo = true }) {
    const cleanUsername = typeof nombreUsuario === 'string' ? nombreUsuario.trim() : '';
    if (!cleanUsername || cleanUsername.length > 50) {
      throw new DomainError('Nombre de usuario inválido', 422);
    }
    if (!ROLES.includes(rol)) {
      throw new DomainError('Rol de usuario no autorizado', 422);
    }
    this.id_usuario = id;
    this.nombre_usuario = cleanUsername;
    this.rol = rol;
    this.activo = Boolean(activo);
  }

  static fromRecord(row) {
    return new User({
      id: row.id_usuario,
      nombreUsuario: row.nombre_usuario,
      rol: row.rol,
      activo: Boolean(row.activo),
    });
  }

  /**
   * Invariante de dominio: siempre debe permanecer al menos un administrador activo.
   */
  static assertNotLastActiveAdmin({ targetRole, targetActive, nextRole, nextActive, activeAdminCount }) {
    const isCurrentlyActiveAdmin = targetRole === 'administrador' && Boolean(targetActive);
    const losesAdminPrivilege =
      (nextRole !== undefined && nextRole !== 'administrador') || nextActive === false;

    if (isCurrentlyActiveAdmin && losesAdminPrivilege && activeAdminCount <= 1) {
      throw new DomainError('Debe permanecer un administrador activo', 409);
    }
  }

  toPublicDTO() {
    return {
      id_usuario: this.id_usuario,
      nombre_usuario: this.nombre_usuario,
      rol: this.rol,
      activo: this.activo,
    };
  }
}
