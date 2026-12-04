import React, { useState, useEffect, useCallback } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import {
  api,
  AccessRequestItem,
  PasswordResetItem,
  ApiError,
} from '../services/apiClient.ts';
import { User, UserRole } from '../types/index.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { ResponsiveSelect } from '../components/ui/ResponsiveSelect.tsx';
import {
  Users,
  Plus,
  Edit2,
  Power,
  Shield,
  ChefHat,
  UserCheck,
  X,
  AlertCircle,
  Key,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  LifeBuoy,
} from 'lucide-react';

export const UsersAdminView: React.FC = () => {
  const { users, addUser, updateUser, toggleUserActive, currentUser, showToast } = useRestaurant();

  const [accessRequests, setAccessRequests] = useState<AccessRequestItem[]>([]);
  const [passwordResets, setPasswordResets] = useState<PasswordResetItem[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [generatedAccessToken, setGeneratedAccessToken] = useState<{
    username: string;
    token: string;
    minutes: number;
  } | null>(null);
  const [generatedResetCode, setGeneratedResetCode] = useState<{
    username: string;
    code: string;
    minutes: number;
  } | null>(null);

  const loadSecurityRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const [accRes, rstRes] = await Promise.all([
        api.usuarios.listarSolicitudesAcceso(),
        api.usuarios.listarSolicitudesRecuperacion(),
      ]);
      setAccessRequests(accRes.solicitudes || []);
      setPasswordResets(rstRes.solicitudes || []);
    } catch {
      // Silencioso en carga inicial
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    loadSecurityRequests();
  }, [loadSecurityRequests]);

  const handleApproveAccess = async (item: AccessRequestItem) => {
    try {
      const res = await api.usuarios.aprobarSolicitudAcceso(item.id_solicitud);
      setGeneratedAccessToken({
        username: item.nombre_usuario,
        token: res.token_acceso,
        minutes: res.expira_en_minutos,
      });
      showToast(`Token de acceso aprobado para ${item.nombre_usuario}`, 'success');
      await loadSecurityRequests();
    } catch (err: any) {
      showToast(err instanceof ApiError ? err.message : 'No se pudo aprobar la solicitud', 'error');
    }
  };

  const handleRejectAccess = async (item: AccessRequestItem) => {
    try {
      await api.usuarios.rechazarSolicitudAcceso(item.id_solicitud);
      showToast(`Solicitud de ${item.nombre_usuario} rechazada`, 'info');
      await loadSecurityRequests();
    } catch (err: any) {
      showToast(err instanceof ApiError ? err.message : 'No se pudo rechazar la solicitud', 'error');
    }
  };

  const handleApproveReset = async (item: PasswordResetItem) => {
    try {
      const res = await api.usuarios.aprobarSolicitudRecuperacion(item.id_recuperacion);
      setGeneratedResetCode({
        username: item.nombre_usuario,
        code: res.codigo_recuperacion,
        minutes: res.expira_en_minutos,
      });
      showToast(`Código temporal generado para ${item.nombre_usuario}`, 'success');
      await loadSecurityRequests();
    } catch (err: any) {
      showToast(err instanceof ApiError ? err.message : 'No se pudo generar el código', 'error');
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copiado al portapapeles`, 'success');
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('mesero');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setUsername('');
    setName('');
    setPassword('');
    setRole('mesero');
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (u: User) => {
    setEditingUser(u);
    setUsername(u.username);
    setName(u.name);
    setPassword('');
    setRole(u.role);
    setActive(u.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!username.trim()) {
      setFormError('El nombre de usuario es obligatorio.');
      return;
    }
    if (!name.trim()) {
      setFormError('El nombre completo es obligatorio.');
      return;
    }
    if (!editingUser && password.trim().length < 8) {
      setFormError('La contraseña es obligatoria y debe tener al menos 8 caracteres (RF-14).');
      return;
    }

    if (editingUser) {
      const res = await updateUser(editingUser.id, {
        username: username.trim().toLowerCase(),
        name: name.trim(),
        role,
        active,
      });
      if (res.success) setModalOpen(false);
      else setFormError(res.error || 'Error al actualizar usuario.');
    } else {
      const res = await addUser({
        username: username.trim().toLowerCase(),
        name: name.trim(),
        password: password.trim(),
        role,
        active,
        avatar:
          role === 'cocinero'
            ? 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=200&h=200&q=80'
            : role === 'administrador'
            ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80'
            : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&h=200&q=80',
      });
      if (res.success) setModalOpen(false);
      else setFormError(res.error || 'Error al registrar usuario.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <PageHeader
        title="Personal & Control de Acceso"
        subtitle="Gestione empleados, asigne roles autorizados y controle la activación de accesos."
        badge={`${users.length} cuentas`}
        action={
          <button
            onClick={handleOpenAdd}
            className="min-h-[44px] px-4 py-2.5 bg-[#f73b20] hover:bg-[#e02f17] active:scale-95 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Registrar Empleado
          </button>
        }
      />

      {/* Users Table */}
      <div
        style={{ boxShadow: 'rgba(0, 0, 0, 0.05) 0px -4px 16px 0px' }}
        className="bg-white rounded-2xl border border-[#e7dcdb] overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Usuario / Nombre</th>
                <th className="py-3.5 px-4">Rol en el Sistema</th>
                <th className="py-3.5 px-4">Permisos Asignados</th>
                <th className="py-3.5 px-4">Estado de Cuenta</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map((u) => {
                const isCurrent = u.id === currentUser?.id;

                return (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                    {/* User profile */}
                    <td className="py-3.5 px-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatar}
                          alt={u.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            {u.name}
                            {isCurrent && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-semibold">
                                Tú
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            @{u.username}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role badge */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          u.role === 'administrador'
                            ? 'bg-amber-100 text-[#904D00] border border-amber-300'
                            : u.role === 'cocinero'
                            ? 'bg-blue-100 text-blue-800 border border-blue-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}
                      >
                        {u.role === 'administrador' && <Shield className="w-3.5 h-3.5" />}
                        {u.role === 'cocinero' && <ChefHat className="w-3.5 h-3.5" />}
                        {u.role === 'mesero' && <UserCheck className="w-3.5 h-3.5" />}
                        {u.role}
                      </span>
                    </td>

                    {/* Permissions summary */}
                    <td className="py-3.5 px-4 text-slate-600">
                      {u.role === 'administrador' && 'Menú, Mesas, Personal, Pedidos y Auditoría'}
                      {u.role === 'mesero' && 'Plano de mesas, registro de pedidos y entrega'}
                      {u.role === 'cocinero' && 'KDS pantalla de cocina y avance de preparación'}
                    </td>

                    {/* Active toggle */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => toggleUserActive(u.id)}
                        disabled={isCurrent}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                          isCurrent
                            ? 'opacity-80 cursor-not-allowed bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : u.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer'
                        }`}
                        title={isCurrent ? 'No puede desactivar su propia cuenta activa' : 'Alternar acceso'}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            u.active ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {u.active ? 'Activo' : 'Desactivado'}
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      <button
                        onClick={() => handleOpenEdit(u)}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                        title="Modificar usuario"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Solicitudes de Acceso por Token y Recuperación de Contraseña */}
      <div className="bg-white rounded-2xl border border-[#e7dcdb] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#292524] flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#C2410C]" />
              Solicitudes de Token de Acceso y Recuperación de Clave
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Aprueba o rechaza solicitudes entrantes y entrega el código temporal al empleado.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSecurityRequests}
            disabled={loadingRequests}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-[#E7E5E4] hover:bg-[#FAF8F5] text-xs font-semibold text-[#292524] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
            Actualizar Solicitudes
          </button>
        </div>

        {generatedAccessToken && (
          <div className="p-4 rounded-xl bg-[#DCFCE7] border border-[#BBF7D0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#166534]">
                Token de acceso aprobado para @{generatedAccessToken.username} (válido {generatedAccessToken.minutes} min)
              </div>
              <div className="text-lg font-mono font-bold text-[#14532D] tracking-wider mt-0.5">
                {generatedAccessToken.token}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(generatedAccessToken.token, 'Token de acceso')}
              className="px-3.5 py-2 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar Token
            </button>
          </div>
        )}

        {generatedResetCode && (
          <div className="p-4 rounded-xl bg-[#FFF7ED] border border-[#FDBA74] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#9A3412]">
                Código de recuperación para @{generatedResetCode.username} (válido {generatedResetCode.minutes} min)
              </div>
              <div className="text-lg font-mono font-bold text-[#C2410C] tracking-wider mt-0.5">
                {generatedResetCode.code}
              </div>
            </div>
            <button
              type="button"
              onClick={() => copyText(generatedResetCode.code, 'Código de recuperación')}
              className="px-3.5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar Código
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Bloque 1: Solicitudes de Token de Acceso */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#C2410C]" />
              Solicitudes de Acceso por Token ({accessRequests.filter((r) => r.estado === 'pendiente').length} pendientes)
            </h4>

            {accessRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No hay solicitudes de acceso registradas.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {accessRequests.map((req) => (
                  <div
                    key={req.id_solicitud}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#292524]">
                          @{req.nombre_usuario}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#E7E5E4] text-[#57534E] font-medium">
                          {req.rol}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            req.estado === 'pendiente'
                              ? 'bg-amber-100 text-amber-800'
                              : req.estado === 'aprobado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.estado === 'usado'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {req.estado}
                        </span>
                      </div>
                      {req.motivo && (
                        <p className="text-[11px] text-[#57534E] mt-1 truncate">
                          Motivo: {req.motivo}
                        </p>
                      )}
                    </div>

                    {req.estado === 'pendiente' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApproveAccess(req)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectAccess(req)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bloque 2: Recuperación de Contraseña */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <LifeBuoy className="w-4 h-4 text-[#C2410C]" />
              Recuperación de Contraseña ({passwordResets.filter((r) => r.estado === 'pendiente').length} pendientes)
            </h4>

            {passwordResets.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No hay solicitudes de recuperación registradas.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {passwordResets.map((rst) => (
                  <div
                    key={rst.id_recuperacion}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#292524]">
                        @{rst.nombre_usuario}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          rst.estado === 'pendiente'
                            ? 'bg-amber-100 text-amber-800'
                            : rst.estado === 'aprobado'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {rst.estado}
                      </span>
                    </div>

                    {rst.estado === 'pendiente' && (
                      <button
                        type="button"
                        onClick={() => handleApproveReset(rst)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                      >
                        <Key className="w-3.5 h-3.5" />
                        Generar Código
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white w-full max-w-md max-h-[90dvh] flex flex-col rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="bg-[#1E293B] text-white p-5 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold">
                {editingUser ? 'Modificar Empleado' : 'Registrar Nuevo Empleado'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto overscroll-contain">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nombre de Usuario (Login) *
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ej. mesero3, chef2"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#f73b20]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ej. Andrés Gómez"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#f73b20]"
                  required
                />
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Contraseña de Acceso (Mín. 8 caracteres) *
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 8 caracteres (se encripta con bcrypt)"
                      minLength={8}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#f73b20]"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Rol en el Restaurante
                </label>
                <ResponsiveSelect
                  ariaLabel="Rol en el Restaurante"
                  value={role}
                  onChange={(v) => setRole(v as UserRole)}
                  options={[
                    {
                      value: 'mesero',
                      label: 'Mesero',
                      sublabel: 'Toma pedidos y entrega en salón',
                    },
                    {
                      value: 'cocinero',
                      label: 'Cocinero',
                      sublabel: 'Monitor KDS de cocina y preparación',
                    },
                    {
                      value: 'administrador',
                      label: 'Administrador',
                      sublabel: 'Control total del sistema y snapshots',
                    },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Estado de Cuenta
                </label>
                <ResponsiveSelect
                  ariaLabel="Estado de Cuenta"
                  value={active ? 'active' : 'inactive'}
                  onChange={(v) => setActive(v === 'active')}
                  options={[
                    {
                      value: 'active',
                      label: 'Activo (Puede iniciar sesión)',
                      badge: 'Habilitado',
                      badgeVariant: 'success',
                    },
                    {
                      value: 'inactive',
                      label: 'Desactivado (Acceso revocado)',
                      badge: 'Bloqueado',
                      badgeVariant: 'danger',
                    },
                  ]}
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] bg-[#f73b20] hover:bg-[#e02f17] text-white text-xs font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  {editingUser ? 'Guardar Cambios' : 'Registrar Cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
