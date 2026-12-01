import { internalFetch, baseUrl } from '../../shared/infra.mjs';

/**
 * Adaptador Secundario (HTTP Gateway) hacia el Bounded Context ms-catalogo.
 */
export class HttpCatalogGateway {
  constructor(getBaseUrl = () => baseUrl('CATALOG_URL', 'http://127.0.0.1:4002')) {
    this.getBaseUrl = getBaseUrl;
  }

  async getSnapshot({ tableId, productIds }) {
    return internalFetch(`${this.getBaseUrl()}/internal/catalog/snapshot`, {
      method: 'POST',
      body: { id_mesa: tableId, ids: productIds },
    });
  }
}
