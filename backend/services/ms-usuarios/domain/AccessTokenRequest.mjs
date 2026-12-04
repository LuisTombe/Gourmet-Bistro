import { DomainError } from './DomainError.mjs';

export const ACCESS_REQUEST_STATES = Object.freeze(['pendiente', 'aprobado', 'rechazado', 'usado']);

/**
 * Entidad de Dominio: Solicitud de Acceso por Token (ms-usuarios).
 * Reglas puras sin dependencias de framework ni SQL.
 */
export class AccessTokenRequest {
  constructor({
    id,
    userId,
    username,
    rol,
    motivo = '',
    estado = 'pendiente',
    expiraEn = null,
    creadoEn = null,
    aprobadoPor = null,
  }) {
    if (!ACCESS_REQUEST_STATES.includes(estado)) {
      throw new DomainError('Estado de solicitud de acceso inválido', 422);
    }
    this.id = id;
    this.userId = userId;
    this.username = username;
    this.rol = rol;
    this.motivo = String(motivo || '').trim().slice(0, 200);
    this.estado = estado;
    this.expiraEn = expiraEn ? new Date(expiraEn) : null;
    this.creadoEn = creadoEn ? new Date(creadoEn) : null;
    this.aprobadoPor = aprobadoPor;
  }

  assertCanApprove() {
    if (this.estado !== 'pendiente') {
      throw new DomainError('Solo se pueden aprobar solicitudes en estado pendiente', 409);
    }
  }

  assertCanReject() {
    if (this.estado !== 'pendiente') {
      throw new DomainError('Solo se pueden rechazar solicitudes en estado pendiente', 409);
    }
  }

  assertCanRedeem(now = new Date()) {
    if (this.estado !== 'aprobado') {
      throw new DomainError('El token de acceso no está aprobado o ya fue utilizado', 401);
    }
    if (!this.expiraEn || this.expiraEn.getTime() <= now.getTime()) {
      throw new DomainError(
        'El token de acceso ha expirado. Solicita uno nuevo al administrador.',
        401
      );
    }
  }
}

/**
 * Entidad de Dominio: Solicitud de Recuperación de Contraseña (ms-usuarios).
 */
export class PasswordResetRequest {
  constructor({ id, userId, username, estado = 'pendiente', expiraEn = null, creadoEn = null }) {
    if (!ACCESS_REQUEST_STATES.includes(estado)) {
      throw new DomainError('Estado de solicitud de recuperación inválido', 422);
    }
    this.id = id;
    this.userId = userId;
    this.username = username;
    this.estado = estado;
    this.expiraEn = expiraEn ? new Date(expiraEn) : null;
    this.creadoEn = creadoEn ? new Date(creadoEn) : null;
  }

  assertCanApprove() {
    if (this.estado !== 'pendiente') {
      throw new DomainError('Solo se pueden aprobar solicitudes de recuperación pendientes', 409);
    }
  }

  assertCanConfirm(now = new Date()) {
    if (this.estado !== 'aprobado') {
      throw new DomainError('El código de recuperación no es válido o ya fue utilizado', 401);
    }
    if (!this.expiraEn || this.expiraEn.getTime() <= now.getTime()) {
      throw new DomainError('El código de recuperación ha expirado. Solicita uno nuevo.', 401);
    }
  }
}
