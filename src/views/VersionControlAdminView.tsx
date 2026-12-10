import React, { useState } from 'react';
import { useRestaurant } from '../context/RestaurantContext.tsx';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { PanelOrderWatermark } from '../components/ui/CulinaryDecor.tsx';
import {
  GitBranch,
  History,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  GitCommit,
  Tag,
  Clock,
  User as UserIcon,
  Plus,
  RefreshCw,
  FolderGit2,
} from 'lucide-react';

export const VersionControlAdminView: React.FC = () => {
  const {
    currentUser,
    snapshots,
    gitInfo,
    createVersionSnapshot,
    rollbackToSnapshot,
    users,
    products,
    tables,
    orders,
  } = useRestaurant();

  const [newVersionTag, setNewVersionTag] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedSnapshotId, setSelectedSnapshotId] = useState<string | null>(null);
  const [isConfirmingRollback, setIsConfirmingRollback] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'git_release' | 'recovery_point'>('all');

  // Solo rol Administrador puede ver o interactuar con este módulo
  if (!currentUser || currentUser.role !== 'administrador') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-danger-soft text-danger border border-danger-border rounded-2xl flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-ink">Acceso Restringido</h2>
        <p className="mt-2 text-ink-muted">
          El módulo de Versionamiento, Histórico y Rollback está reservado exclusivamente para usuarios con rol Administrador.
        </p>
      </div>
    );
  }

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescription.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await createVersionSnapshot(
        newDescription.trim(),
        newVersionTag.trim() || undefined
      );
      if (res.success) {
        setNewVersionTag('');
        setNewDescription('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTriggerRollback = (id: string) => {
    setSelectedSnapshotId(id);
    setIsConfirmingRollback(true);
  };

  const executeRollback = async () => {
    if (!selectedSnapshotId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await rollbackToSnapshot(selectedSnapshotId);
      setIsConfirmingRollback(false);
      setSelectedSnapshotId(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredSnapshots = snapshots.filter((s) => {
    if (filterType === 'all') return true;
    return s.type === filterType;
  });

  const selectedSnapshot = snapshots.find((s) => s.id === selectedSnapshotId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-line">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-surface-soft text-secondary border border-secondary-border">
              <History className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-semibold text-ink tracking-tight">
                  Control de Versiones & Histórico del Sistema
                </h1>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-surface-soft text-secondary border border-secondary-border">
                  Solo Admin
                </span>
              </div>
              <p className="text-sm text-ink-muted">
                Supervisión del historial del proyecto, gestión de ramas y puntos de restauración con rollback ante errores.
              </p>
            </div>
          </div>
        </div>

        {/* Resumen del entorno Git */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 px-3.5 py-2 bg-ink text-white rounded-xl shadow-sm text-xs font-semibold">
            <GitBranch className="w-4 h-4 text-surface-blush" />
            <span>Rama activa:</span>
            <span className="font-mono text-surface-blush font-bold bg-secondary/70 px-2 py-0.5 rounded">
              {gitInfo.branch}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 bg-accent-soft text-accent border border-accent-border rounded-xl text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-accent" />
            <span>HEAD: {gitInfo.headHash}</span>
          </div>
        </div>
      </div>

      {/* Métricas y Estado Actual */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ml-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-ink-subtle uppercase tracking-wider">
              Estado de Datos
            </span>
            <div className="mt-1 font-bold text-2xl text-ink">
              {products.length} platos
            </div>
            <div className="text-xs text-ink-muted mt-0.5">
              {tables.length} mesas • {users.length} usuarios
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
            <FolderGit2 className="w-6 h-6" />
          </div>
        </div>

        <div className="ml-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-ink-subtle uppercase tracking-wider">
              Pedidos Registrados
            </span>
            <div className="mt-1 font-bold text-2xl text-ink">
              {orders.length}
            </div>
            <div className="text-xs text-ink-muted mt-0.5">En el ciclo actual</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
            <GitCommit className="w-6 h-6" />
          </div>
        </div>

        <div className="ml-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-ink-subtle uppercase tracking-wider">
              Puntos de Restauración
            </span>
            <div className="mt-1 font-bold text-2xl text-ink">
              {snapshots.length}
            </div>
            <div className="text-xs text-ink-muted mt-0.5">Versiones guardadas</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-soft text-secondary flex items-center justify-center">
            <Tag className="w-6 h-6" />
          </div>
        </div>

        <div className="ml-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-ink-subtle uppercase tracking-wider">
              Capacidad de Revert
            </span>
            <div className="mt-1 font-bold text-lg text-success flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Activa
            </div>
            <div className="text-xs text-ink-muted mt-0.5">Rollback instantáneo</div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-success-soft text-success flex items-center justify-center">
            <RefreshCw className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Formulario para Crear Punto de Restauración / Snapshot de Versión */}
      <div className="mesalink-panel-gradient relative overflow-hidden text-white p-6 rounded-2xl shadow-[var(--shadow-elevated)] border border-secondary/40">
        <PanelOrderWatermark />
        <div className="flex items-center gap-2 mb-3">
          <Tag className="w-5 h-5 text-surface-blush" />
          <h2 className="text-lg font-semibold text-white">
            Crear Punto de Restauración del Sistema (Snapshot de Versión)
          </h2>
        </div>
        <p className="text-xs text-white/90 mb-5">
          Guarda una instantánea de seguridad con el estado íntegro de la aplicación (mesas, pedidos, menú y usuarios). Si algún miembro del equipo comete un error, podrás restaurar este punto con un solo clic.
        </p>

        <form onSubmit={handleCreateSnapshot} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-surface-blush uppercase mb-1">
              Etiqueta de Versión
            </label>
            <input
              type="text"
              placeholder={`v1.${snapshots.length + 1}.0-dev`}
              value={newVersionTag}
              onChange={(e) => setNewVersionTag(e.target.value)}
              className="w-full px-3 py-2 bg-ink/60 border border-white/25 rounded-xl text-white text-xs placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-surface-blush"
            />
          </div>

          <div className="md:col-span-7">
            <label className="block text-[11px] font-bold text-surface-blush uppercase mb-1">
              Descripción del Cambio o Hito
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Integración de módulo X antes de migración o prueba de personal"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="w-full px-3 py-2 bg-ink/60 border border-white/25 rounded-xl text-white text-xs placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-surface-blush"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-surface hover:bg-surface-soft text-secondary disabled:opacity-50 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm min-h-[44px] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {isSubmitting ? 'Guardando...' : 'Guardar Snapshot'}
            </button>
          </div>
        </form>
      </div>

      {/* Histórico y Línea de Tiempo de Versiones */}
      <div className="ml-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
              <History className="w-5 h-5 text-secondary" />
              Historial de Versiones, Commits y Puntos de Control
            </h3>
            <p className="text-xs text-ink-muted">
              Auditoría cronológica de cambios registrados en el proyecto.
            </p>
          </div>

          {/* Filtros */}
          <div className="flex items-center gap-1 p-1 bg-surface-soft border border-line rounded-xl text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                filterType === 'all'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Todos ({snapshots.length})
            </button>
            <button
              onClick={() => setFilterType('recovery_point')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                filterType === 'recovery_point'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Puntos de Restauración
            </button>
            <button
              onClick={() => setFilterType('git_release')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                filterType === 'git_release'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Git Commits
            </button>
          </div>
        </div>

        {/* Lista de Versiones */}
        <div className="divide-y divide-line/70">
          {filteredSnapshots.map((snap) => (
            <div
              key={snap.id}
              className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-canvas px-3 rounded-xl transition-colors"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2.5 rounded-xl text-white mt-1 ${
                    snap.type === 'recovery_point'
                      ? 'bg-secondary'
                      : 'bg-ink'
                  }`}
                >
                  {snap.type === 'recovery_point' ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <GitCommit className="w-4 h-4" />
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-ink">
                      {snap.versionTag}
                    </span>
                    <span className="font-mono text-xs text-ink-muted bg-surface-soft px-2 py-0.5 rounded border border-line">
                      {snap.commitHash}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent-soft text-accent border border-accent-border">
                      {snap.branch}
                    </span>
                    {snap.type === 'recovery_point' && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-success-soft text-success border border-success-border">
                        Rollback Disponible
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-ink-muted mt-1 font-medium">
                    {snap.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-ink-subtle mt-2">
                    <span className="flex items-center gap-1">
                      <UserIcon className="w-3 h-3 text-ink-subtle" />
                      {snap.author} ({snap.authorRole})
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-ink-subtle" />
                      {new Date(snap.timestamp).toLocaleString()}
                    </span>
                    {snap.stateBackup && (
                      <span className="text-ink-muted">
                        Backup: {snap.stateBackup.products.length} platos,{' '}
                        {snap.stateBackup.tables.length} mesas,{' '}
                        {snap.stateBackup.orders.length} pedidos
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Botón de Revert / Rollback */}
              <div className="flex items-center gap-2 self-end md:self-center">
                <button
                  onClick={() => handleTriggerRollback(snap.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    snap.stateBackup
                      ? 'bg-danger-soft text-danger hover:bg-secondary hover:text-white border-danger-border'
                      : 'bg-surface-soft text-ink-muted hover:bg-surface-blush/50 border-line'
                  }`}
                  title="Revertir el sistema a este punto histórico"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Volver Atrás (Rollback)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal de Confirmación de Rollback */}
      {isConfirmingRollback && selectedSnapshot && (
        <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-2xl border border-line animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-danger-soft text-danger border border-danger-border flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-ink">
              ¿Confirmar Rollback a la versión {selectedSnapshot.versionTag}?
            </h3>
            <p className="text-xs text-ink-muted mt-2">
              Esta acción revertirá los datos y la configuración del restaurante al estado exacto guardado en el snapshot seleccionado:
            </p>

            <div className="mt-3 p-3 bg-canvas rounded-xl border border-line text-xs space-y-1 text-ink-muted">
              <div>
                <strong className="text-ink">Descripción:</strong> {selectedSnapshot.description}
              </div>
              <div>
                <strong className="text-ink">Fecha:</strong>{' '}
                {new Date(selectedSnapshot.timestamp).toLocaleString()}
              </div>
              <div>
                <strong className="text-ink">Autor:</strong> {selectedSnapshot.author}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setIsConfirmingRollback(false)}
                className="px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-soft border border-line-strong rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={executeRollback}
                className="px-4 py-2 text-xs font-semibold text-white bg-secondary hover:bg-secondary-hover rounded-xl transition-colors flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Sí, Revertir Ahora
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

