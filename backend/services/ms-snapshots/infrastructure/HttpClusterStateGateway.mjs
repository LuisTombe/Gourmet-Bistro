import { internalFetch, baseUrl } from '../../shared/infra.mjs';

/**
 * Adaptador Secundario (Orquestación HTTP entre microservicios) para exportar/restaurar estado.
 */
export class HttpClusterStateGateway {
  constructor() {
    this.usersUrl = () => baseUrl('USERS_URL', 'http://127.0.0.1:4001');
    this.catalogUrl = () => baseUrl('CATALOG_URL', 'http://127.0.0.1:4002');
    this.ordersUrl = () => baseUrl('ORDERS_URL', 'http://127.0.0.1:4003');
  }

  async exportClusterState() {
    const [usersData, catalogData, ordersData] = await Promise.all([
      internalFetch(`${this.usersUrl()}/internal/usuarios/export`),
      internalFetch(`${this.catalogUrl()}/internal/catalog/export`),
      internalFetch(`${this.ordersUrl()}/internal/pedidos/export`),
    ]);

    return {
      usuarios: usersData.usuarios || [],
      productos: catalogData.productos || [],
      mesas: catalogData.mesas || [],
      pedidos: ordersData.pedidos || [],
      detalle_pedido: ordersData.detalle_pedido || [],
    };
  }

  async restoreClusterState(state, actor) {
    await Promise.all([
      internalFetch(`${this.catalogUrl()}/internal/catalog/restore`, {
        method: 'POST',
        body: { productos: state.productos || [], mesas: state.mesas || [] },
      }),
      internalFetch(`${this.ordersUrl()}/internal/pedidos/restore`, {
        method: 'POST',
        body: { pedidos: state.pedidos || [], detalle_pedido: state.detalle_pedido || [] },
      }),
      internalFetch(`${this.usersUrl()}/internal/usuarios/restore`, {
        method: 'POST',
        body: {
          usuarios: state.usuarios || [],
          preserveActor: actor ? { id_usuario: actor.id_usuario, rol: actor.rol } : undefined,
        },
      }),
    ]);
  }
}
