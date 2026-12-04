import express from 'express';
import { z } from 'zod';
import {
  cookieValue,
  sessionCookie,
  clearSessionCookie,
  asyncRoute,
  internalOnly,
  getServiceMetrics,
  createLoginRateLimiter,
} from '../../../shared/infra.mjs';
import { ROLES } from '../../domain/User.mjs';

const loginSchema = z.object({
  nombre_usuario: z.string().trim().min(1).max(50),
  contrasena: z.string().min(1),
});

const createUserSchema = z
  .object({
    nombre_usuario: z.string().trim().min(1).max(50),
    contrasena: z.string().min(8).max(128),
    rol: z.enum(ROLES),
  })
  .strict();

const patchUserSchema = z
  .object({
    nombre_usuario: z.string().trim().min(1).max(50).optional(),
    rol: z.enum(ROLES).optional(),
  })
  .strict()
  .refine((x) => Object.keys(x).length > 0);

const restoreUsersSchema = z.object({
  usuarios: z.array(
    z.object({
      id_usuario: z.number().int().positive(),
      nombre_usuario: z.string().trim().min(1).max(50),
      rol: z.enum(ROLES),
      activo: z.boolean(),
    })
  ),
  preserveActor: z
    .object({
      id_usuario: z.number().int().positive(),
      rol: z.enum(ROLES),
    })
    .optional(),
});

const parseId = (req) => z.coerce.number().int().positive().parse(req.params.id);

/**
 * Adaptador Primario (HTTP/Express) para ms-usuarios.
 */
export function createUsersRouter({ useCases, userRepository }) {
  const router = express.Router();

  const guard = (...roles) =>
    asyncRoute(async (req, res, next) => {
      const actor = await useCases.verifySessionToken(cookieValue(req));
      if (!actor) return res.status(401).json({ error: 'Sesión no válida' });
      if (!roles.includes(actor.rol)) return res.status(403).json({ error: 'Permiso denegado' });
      req.actor = actor;
      next();
    });

  router.get(
    '/health',
    asyncRoute(async (_req, res) => {
      await userRepository.ping();
      res.json({ service: 'ms-usuarios', status: 'ok' });
    })
  );

  const loginRateLimiter = createLoginRateLimiter();

  router.get('/metrics', guard('administrador'), (_req, res) => {
    res.json(getServiceMetrics('ms-usuarios'));
  });

  // Endpoints internos entre microservicios
  router.post(
    '/internal/auth/verify',
    internalOnly,
    asyncRoute(async (req, res) => {
      const { token } = z.object({ token: z.string().min(1) }).parse(req.body);
      const actor = await useCases.verifySessionToken(token);
      if (!actor) return res.status(401).json({ error: 'Sesión inválida' });
      res.json({ user: actor });
    })
  );

  router.get(
    '/internal/usuarios/export',
    internalOnly,
    asyncRoute(async (_req, res) => {
      res.json(await useCases.exportUsers());
    })
  );

  router.post(
    '/internal/usuarios/restore',
    internalOnly,
    asyncRoute(async (req, res) => {
      const payload = restoreUsersSchema.parse(req.body);
      res.json(await useCases.restoreUsers(payload));
    })
  );

  // Autenticación
  router.post(
    '/api/auth/login',
    loginRateLimiter,
    asyncRoute(async (req, res) => {
      const input = loginSchema.parse(req.body);
      const sessionHours = Number(process.env.SESSION_HOURS) || 8;
      const { usuario, token } = await useCases.login({ ...input, sessionHours });
      res.setHeader('Set-Cookie', sessionCookie(token, sessionHours));
      res.json({ usuario });
    })
  );

  router.get(
    '/api/auth/me',
    asyncRoute(async (req, res) => {
      const actor = await useCases.verifySessionToken(cookieValue(req));
      if (!actor) return res.status(401).json({ error: 'Sesión no válida' });
      res.json({ usuario: actor });
    })
  );

  router.post(
    '/api/auth/logout',
    asyncRoute(async (req, res) => {
      await useCases.logout(cookieValue(req));
      res.setHeader('Set-Cookie', clearSessionCookie());
      res.json({ ok: true });
    })
  );

  // Administración de Usuarios
  router.get(
    '/api/usuarios',
    guard('administrador'),
    asyncRoute(async (req, res) => {
      res.json(
        await useCases.listUsers({
          limit: req.query.limit,
          offset: req.query.offset,
          cursor: req.query.cursor,
        })
      );
    })
  );

  router.post(
    '/api/usuarios',
    guard('administrador'),
    asyncRoute(async (req, res) => {
      const input = createUserSchema.parse(req.body);
      const usuario = await useCases.createUser(input);
      res.status(201).json({ usuario });
    })
  );

  router.patch(
    '/api/usuarios/:id',
    guard('administrador'),
    asyncRoute(async (req, res) => {
      const input = patchUserSchema.parse(req.body);
      await useCases.updateUser(parseId(req), input);
      res.json({ ok: true });
    })
  );

  router.patch(
    '/api/usuarios/:id/desactivar',
    guard('administrador'),
    asyncRoute(async (req, res) => {
      await useCases.deactivateUser(parseId(req));
      res.json({ ok: true });
    })
  );

  return router;
}
