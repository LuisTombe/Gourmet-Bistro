import { namedLocks } from '../../shared/infra.mjs';

/**
 * Adaptador Secundario (Persistencia MySQL) para el puerto OrderRepository.
 */
export class MySqlOrderRepository {
  constructor(db) {
    this.db = db;
  }

  async ping() {
    await this.db.query('SELECT 1');
  }

  async #hydrateLines(rows) {
    if (rows.length === 0) return [];
    const placeholders = rows.map(() => '?').join(',');
    const [details] = await this.db.query(
      `SELECT id_detalle, id_pedido, id_producto, nombre_producto, cantidad, precio_unitario, subtotal FROM detalle_pedido WHERE id_pedido IN (${placeholders}) ORDER BY id_detalle`,
      rows.map((r) => r.id_pedido)
    );
    const grouped = new Map(rows.map((r) => [r.id_pedido, []]));
    for (const d of details) {
      grouped.get(d.id_pedido)?.push({
        ...d,
        precio_unitario: Number(d.precio_unitario),
        subtotal: Number(d.subtotal),
      });
    }
    return rows.map((r) => ({
      ...r,
      total: Number(r.total),
      detalles: grouped.get(r.id_pedido) || [],
    }));
  }

  async findPaginated({ estado, limit, offset, cursor }) {
    const cols = 'id_pedido, id_mesa, id_usuario, fecha_pedido, estado, total';
    let rows;
    if (estado && cursor) {
      [rows] = await this.db.execute(
        `SELECT ${cols} FROM pedidos WHERE estado=? AND id_pedido < ? ORDER BY id_pedido DESC LIMIT ?`,
        [estado, cursor, limit]
      );
    } else if (estado) {
      [rows] = await this.db.execute(
        `SELECT ${cols} FROM pedidos WHERE estado=? ORDER BY id_pedido DESC LIMIT ? OFFSET ?`,
        [estado, limit, offset]
      );
    } else if (cursor) {
      [rows] = await this.db.execute(
        `SELECT ${cols} FROM pedidos WHERE id_pedido < ? ORDER BY id_pedido DESC LIMIT ?`,
        [cursor, limit]
      );
    } else {
      [rows] = await this.db.execute(
        `SELECT ${cols} FROM pedidos ORDER BY id_pedido DESC LIMIT ? OFFSET ?`,
        [limit, offset]
      );
    }
    return this.#hydrateLines(rows);
  }

  async findById(id) {
    const [[row]] = await this.db.execute(
      'SELECT id_pedido, id_mesa, id_usuario, fecha_pedido, estado, total FROM pedidos WHERE id_pedido=?',
      [id]
    );
    if (!row) return null;
    const [hydrated] = await this.#hydrateLines([row]);
    return hydrated;
  }

  async withLock(keys, fn) {
    const conn = await this.db.getConnection();
    try {
      return await namedLocks(conn, keys, () => fn(conn));
    } finally {
      conn.release();
    }
  }

  async save(order, conn) {
    await conn.beginTransaction();
    try {
      const [r] = await conn.execute(
        "INSERT INTO pedidos(id_mesa, id_usuario, estado, total) VALUES(?,?,'Pendiente',?)",
        [order.id_mesa, order.id_usuario, order.total]
      );

      const batchPlaceholders = order.detalles.map(() => '(?,?,?,?,?,?)').join(',');
      const batchValues = [];
      for (const line of order.detalles) {
        batchValues.push(
          r.insertId,
          line.id_producto,
          line.nombre_producto,
          line.cantidad,
          line.precio_unitario,
          line.subtotal
        );
      }
      await conn.query(
        `INSERT INTO detalle_pedido(id_pedido, id_producto, nombre_producto, cantidad, precio_unitario, subtotal) VALUES ${batchPlaceholders}`,
        batchValues
      );

      await conn.commit();
      return {
        id_pedido: r.insertId,
        id_mesa: order.id_mesa,
        estado: 'Pendiente',
        total: order.total,
      };
    } catch (e) {
      await conn.rollback();
      throw e;
    }
  }

  async updateStatusAtomic(orderId, resolveNextStatus) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      const [[record]] = await conn.execute(
        'SELECT estado FROM pedidos WHERE id_pedido=? FOR UPDATE',
        [orderId]
      );
      if (!record) {
        await conn.rollback();
        return null;
      }
      const nextStatus = resolveNextStatus(record.estado);
      await conn.execute('UPDATE pedidos SET estado=? WHERE id_pedido=?', [nextStatus, orderId]);
      await conn.commit();
      return { previousStatus: record.estado, nextStatus };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  async findActiveTableIds() {
    const [rows] = await this.db.query(
      "SELECT id_mesa FROM pedidos WHERE estado IN ('Pendiente','En preparación','Listo')"
    );
    return rows.map((r) => r.id_mesa);
  }

  async hasTableHistory(tableId) {
    const [[r]] = await this.db.execute('SELECT 1 AS found FROM pedidos WHERE id_mesa=? LIMIT 1', [
      tableId,
    ]);
    return !!r;
  }

  async hasProductHistory(productId) {
    const [[r]] = await this.db.execute(
      'SELECT 1 AS found FROM detalle_pedido WHERE id_producto=? LIMIT 1',
      [productId]
    );
    return !!r;
  }

  async exportAll() {
    const [pedidosRes, detallesRes] = await Promise.all([
      this.db.query(
        'SELECT id_pedido, id_mesa, id_usuario, fecha_pedido, estado, total FROM pedidos ORDER BY id_pedido ASC'
      ),
      this.db.query(
        'SELECT id_detalle, id_pedido, id_producto, nombre_producto, cantidad, precio_unitario, subtotal FROM detalle_pedido ORDER BY id_detalle ASC'
      ),
    ]);
    return {
      pedidos: pedidosRes[0].map((p) => ({ ...p, total: Number(p.total) })),
      detalle_pedido: detallesRes[0].map((d) => ({
        ...d,
        precio_unitario: Number(d.precio_unitario),
        subtotal: Number(d.subtotal),
      })),
    };
  }

  async restoreAll(payload) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM detalle_pedido');
      await conn.query('DELETE FROM pedidos');

      if (payload.pedidos.length > 0) {
        const placeholders = payload.pedidos.map(() => '(?,?,?,?,?,?)').join(',');
        const values = [];
        for (const p of payload.pedidos) {
          values.push(p.id_pedido, p.id_mesa, p.id_usuario, new Date(p.fecha_pedido), p.estado, p.total);
        }
        await conn.query(
          `INSERT INTO pedidos(id_pedido, id_mesa, id_usuario, fecha_pedido, estado, total) VALUES ${placeholders}`,
          values
        );
      }

      if (payload.detalle_pedido.length > 0) {
        const placeholders = payload.detalle_pedido.map(() => '(?,?,?,?,?,?,?)').join(',');
        const values = [];
        for (const d of payload.detalle_pedido) {
          values.push(
            d.id_detalle,
            d.id_pedido,
            d.id_producto,
            d.nombre_producto,
            d.cantidad,
            d.precio_unitario,
            d.subtotal
          );
        }
        await conn.query(
          `INSERT INTO detalle_pedido(id_detalle, id_pedido, id_producto, nombre_producto, cantidad, precio_unitario, subtotal) VALUES ${placeholders}`,
          values
        );
      }

      await conn.commit();
      return {
        pedidos: payload.pedidos.length,
        detalle_pedido: payload.detalle_pedido.length,
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}
