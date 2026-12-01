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
  };
}
