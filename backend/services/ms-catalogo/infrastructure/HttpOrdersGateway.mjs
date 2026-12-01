import { internalFetch, baseUrl } from '../../shared/infra.mjs';

/**
 * Adaptador Secundario (HTTP Gateway) hacia el Bounded Context ms-pedidos.
 */
export class HttpOrdersGateway {
  constructor(getBaseUrl = () => baseUrl('ORDERS_URL', 'http://127.0.0.1:4003')) {
    this.getBaseUrl = getBaseUrl;
  }

  async hasProductHistory(productId) {
    const res = await internalFetch(`${this.getBaseUrl()}/internal/pedidos/product/${productId}/has-history`);
    return Boolean(res.hasHistory);
  }

  async hasTableHistory(tableId) {
    const res = await internalFetch(`${this.getBaseUrl()}/internal/pedidos/table/${tableId}/has-history`);
    return Boolean(res.hasHistory);
  }

  async getActiveTableIds() {
    const res = await internalFetch(`${this.getBaseUrl()}/internal/pedidos/active-table-ids`);
    return res.activeIds || [];
  }
}
