import { User } from '../domain/User.mjs';
import { DomainError } from '../domain/DomainError.mjs';

/**
 * Casos de Uso del Bounded Context: Identidad, Autenticación y Roles (ms-usuarios).
 */
export function createUserUseCases({ userRepository, passwordHasher, tokenService, cache, events }) {
  return {
    async verifySessionToken(token) {
      if (!token) return null;
      const tokenHash = tokenService.hash(token);
      const cacheKey = `auth_user:${tokenHash}`;
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const user = await userRepository.findActiveBySessionHash(tokenHash);
      if (!user) return null;

      const dto = user.toPublicDTO();
      cache.set(cacheKey, dto, 10000);
      return dto;
    },

    async login({ nombre_usuario, contrasena, sessionHours = 8 }) {
      const record = await userRepository.findAuthRecordByUsername(nombre_usuario);
      const valid =
        record && record.activo && (await passwordHasher.verify(contrasena, record.contrasena_hash));
      if (!valid) {
        throw new DomainError('Usuario o contraseña incorrectos', 401);
      }

      const token = tokenService.issue();
      const tokenHash = tokenService.hash(token);
      const ttlSeconds = Math.floor(sessionHours * 3600);
      await userRepository.saveSession(record.id_usuario, tokenHash, ttlSeconds);

      const userPayload = User.fromRecord(record).toPublicDTO();
      cache.set(`auth_user:${tokenHash}`, userPayload, 10000);
      events.publish('audit_login', { id_usuario: record.id_usuario, rol: record.rol });

      return { usuario: userPayload, token, sessionHours };
    },

    async logout(token) {
      if (token) {
        const tokenHash = tokenService.hash(token);
        cache.invalidatePrefix(`auth_user:${tokenHash}`);
        cache.invalidatePrefix(`session:${tokenHash}`);
        await userRepository.clearSessionByHash(tokenHash);
      }
      return { ok: true };
    },

    async listUsers({ limit = 50, offset = 0, cursor = null }) {
      const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
      const safeOffset = Math.max(Number(offset) || 0, 0);
      const safeCursor = cursor ? Number(cursor) : null;

      const cacheKey = `users:list:${safeLimit}:${safeOffset}:${safeCursor || 0}`;
      const cached = cache.get(cacheKey);
      if (cached) return cached;

      const users = await userRepository.findPaginated({
        limit: safeLimit,
        offset: safeOffset,
        cursor: safeCursor,
      });
      const usuarios = users.map((u) => u.toPublicDTO());
      const nextCursor = usuarios.length === safeLimit ? usuarios[usuarios.length - 1].id_usuario : null;
      const payload = {
        usuarios,
        pagination: { limit: safeLimit, offset: safeOffset, nextCursor, hasMore: usuarios.length === safeLimit },
      };
      cache.set(cacheKey, payload, 10000);
      return payload;
    },

    async createUser({ nombre_usuario, contrasena, rol }) {
      const entity = new User({ nombreUsuario: nombre_usuario, rol, activo: true });
      const passwordHash = await passwordHasher.hash(contrasena);
      const created = await userRepository.create(entity, passwordHash);
      cache.invalidatePrefix('users:');
      return created.toPublicDTO();
    },

    async updateUser(id, { nombre_usuario, rol }) {
      await userRepository.updateAtomic(id, async ({ target, activeAdminCount }) => {
        if (!target) throw new DomainError('Usuario no encontrado', 404);
        User.assertNotLastActiveAdmin({
          targetRole: target.rol,
          targetActive: target.activo,
          nextRole: rol,
          activeAdminCount,
        });
        return {
          nombre_usuario,
          rol,
          revokeSession: rol !== undefined,
        };
      });
      cache.invalidatePrefix('users:');
      cache.invalidatePrefix('auth_user:');
      cache.invalidatePrefix('session:');
    },

    async deactivateUser(id) {
      await userRepository.deactivateAtomic(id, async ({ target, activeAdminCount }) => {
        if (!target) throw new DomainError('Usuario no encontrado', 404);
        User.assertNotLastActiveAdmin({
          targetRole: target.rol,
          targetActive: target.activo,
          nextActive: false,
          activeAdminCount,
        });
      });
      cache.invalidatePrefix('users:');
      cache.invalidatePrefix('auth_user:');
      cache.invalidatePrefix('session:');
    },

    async exportUsers() {
      const users = await userRepository.findAll();
      return { usuarios: users.map((u) => u.toPublicDTO()) };
    },

    async restoreUsers({ usuarios, preserveActor }) {
      await userRepository.restoreAll(usuarios, preserveActor);
      cache.invalidatePrefix('users:');
      return { ok: true, restored: usuarios.length };
    },

    // --- Solicitudes de Acceso por Token (con aprobación del Administrador) ---
    async requestAccessToken({ nombre_usuario, motivo = '' }) {
      const record = await userRepository.findAuthRecordByUsername(nombre_usuario);
      if (!record || !record.activo) {
        throw new DomainError('Usuario no encontrado o cuenta desactivada', 404);
      }
      const created = await userRepository.createAccessRequest({
        userId: record.id_usuario,
        username: record.nombre_usuario,
        rol: record.rol,
        motivo,
      });
      return {
        id_solicitud: created.id_solicitud,
        estado: created.estado,
        mensaje:
          'Solicitud enviada. El administrador debe aprobarla desde su panel para generarte un token de acceso.',
      };
    },

    async listAccessRequests() {
      return { solicitudes: await userRepository.listAccessRequests() };
    },

    async approveAccessRequest({ requestId, adminActor }) {
      const entity = await userRepository.findAccessRequestById(requestId);
      if (!entity) throw new DomainError('Solicitud de acceso no encontrada', 404);
      entity.assertCanApprove();

      const accessToken = tokenService.issueAccessCode();
      const tokenHash = tokenService.hash(accessToken);
      const ttlSeconds = 900; // 15 minutos
      await userRepository.approveAccessRequest({
        id: requestId,
        tokenHash,
        adminId: adminActor.id_usuario,
        ttlSeconds,
      });
      return {
        ok: true,
        id_solicitud: requestId,
        token_acceso: accessToken,
        expira_en_minutos: 15,
      };
    },

    async rejectAccessRequest({ requestId, adminActor }) {
      const entity = await userRepository.findAccessRequestById(requestId);
      if (!entity) throw new DomainError('Solicitud de acceso no encontrada', 404);
      entity.assertCanReject();
      await userRepository.rejectAccessRequest({ id: requestId, adminId: adminActor.id_usuario });
      return { ok: true };
    },

    async loginWithAccessToken({ nombre_usuario, token_acceso, sessionHours = 8 }) {
      const record = await userRepository.findAuthRecordByUsername(nombre_usuario);
      if (!record || !record.activo) {
        throw new DomainError('Usuario o token de acceso inválido', 401);
      }
      const normalized = String(token_acceso || '').trim().toUpperCase();
      if (!normalized) {
        throw new DomainError('Token de acceso requerido', 401);
      }
      const tokenHash = tokenService.hash(normalized);
      const reqEntity = await userRepository.findApprovedAccessRequest({
        userId: record.id_usuario,
        tokenHash,
      });
      if (!reqEntity) {
        throw new DomainError('Token de acceso inválido o no aprobado por el administrador', 401);
      }
      reqEntity.assertCanRedeem();
      await userRepository.markAccessRequestUsed(reqEntity.id);

      const sessionToken = tokenService.issue();
      const sessionHash = tokenService.hash(sessionToken);
      const ttlSeconds = Math.floor(sessionHours * 3600);
      await userRepository.saveSession(record.id_usuario, sessionHash, ttlSeconds);

      const userPayload = User.fromRecord(record).toPublicDTO();
      cache.set(`auth_user:${sessionHash}`, userPayload, 10000);
      events.publish('audit_login_token', {
        id_usuario: record.id_usuario,
        rol: record.rol,
        id_solicitud: reqEntity.id,
      });

      return { usuario: userPayload, token: sessionToken, sessionHours };
    },

    // --- Recuperación de Contraseña (con aprobación del Administrador) ---
    async requestPasswordReset({ nombre_usuario }) {
      const record = await userRepository.findAuthRecordByUsername(nombre_usuario);
      if (!record || !record.activo) {
        throw new DomainError('Usuario no encontrado o cuenta desactivada', 404);
      }
      const created = await userRepository.createPasswordResetRequest({
        userId: record.id_usuario,
        username: record.nombre_usuario,
      });
      return {
        id_recuperacion: created.id_recuperacion,
        estado: created.estado,
        mensaje:
          'Solicitud de recuperación registrada. Solicita al administrador el código temporal para restablecer tu clave.',
      };
    },

    async listPasswordResetRequests() {
      return { solicitudes: await userRepository.listPasswordResetRequests() };
    },

    async approvePasswordReset({ requestId, adminActor }) {
      const entity = await userRepository.findPasswordResetById(requestId);
      if (!entity) throw new DomainError('Solicitud de recuperación no encontrada', 404);
      entity.assertCanApprove();

      const codigo = tokenService.issueResetCode();
      const codeHash = tokenService.hash(codigo);
      const ttlSeconds = 900; // 15 minutos
      await userRepository.approvePasswordReset({
        id: requestId,
        codeHash,
        adminId: adminActor.id_usuario,
        ttlSeconds,
      });
      return {
        ok: true,
        id_recuperacion: requestId,
        codigo_recuperacion: codigo,
        expira_en_minutos: 15,
      };
    },

    async confirmPasswordReset({ nombre_usuario, codigo, nueva_contrasena }) {
      const record = await userRepository.findAuthRecordByUsername(nombre_usuario);
      if (!record || !record.activo) {
        throw new DomainError('Usuario o código de recuperación inválido', 401);
      }
      const normalized = String(codigo || '').trim().toUpperCase();
      if (!normalized) {
        throw new DomainError('Código de recuperación requerido', 401);
      }
      const codeHash = tokenService.hash(normalized);
      const reqEntity = await userRepository.findApprovedPasswordReset({
        userId: record.id_usuario,
        codeHash,
      });
      if (!reqEntity) {
        throw new DomainError('Código de recuperación inválido o aún no aprobado', 401);
      }
      reqEntity.assertCanConfirm();

      const newPasswordHash = await passwordHasher.hash(nueva_contrasena);
      await userRepository.completePasswordReset({
        requestId: reqEntity.id,
        userId: record.id_usuario,
        newPasswordHash,
      });
      cache.invalidatePrefix('auth_user:');
      cache.invalidatePrefix('session:');
      return {
        ok: true,
        mensaje: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión con tu nueva clave.',
      };
    },
  };
}
