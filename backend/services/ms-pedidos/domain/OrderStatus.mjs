/**
 * Value Object / Máquina de estados del ciclo KDS de pedidos.
 */
export const ACTIVE_STATES = Object.freeze(['Pendiente', 'En preparación', 'Listo']);
export const ALL_STATES = Object.freeze([...ACTIVE_STATES, 'Entregado']);

const TRANSITIONS = Object.freeze({
  Pendiente: { next: 'En preparación', roles: ['cocinero', 'administrador'] },
  'En preparación': { next: 'Listo', roles: ['cocinero', 'administrador'] },
  Listo: { next: 'Entregado', roles: ['mesero', 'administrador'] },
});

export function canTransitionOrderStatus(from, to, role) {
  const rule = TRANSITIONS[from];
  if (!rule) return false;
  return rule.next === to && rule.roles.includes(role);
}
