import { namedLocks } from '../../shared/infra.mjs';
import { Product } from '../domain/Product.mjs';
import { Table } from '../domain/Table.mjs';

/**
 * Adaptador Secundario (Persistencia MySQL) para el puerto CatalogRepository.
 */
export class MySqlCatalogRepository {
  constructor(db) {
    this.db = db;
  }

  async ping() {
    await this.db.query('SELECT 1');
  }

  async withResourceLock(key, fn) {
    const conn = await this.db.getConnection();
    try {
      return await namedLocks(conn, [key], () => fn(conn));
    } finally {
      conn.release();
    }
  }

  async findProductsPaginated({ limit, offset, cursor }) {
    const [rows] = cursor
      ? await this.db.execute(
          'SELECT id_producto, nombre, descripcion, precio, disponible FROM productos WHERE id_producto > ? ORDER BY id_producto ASC LIMIT ?',
          [cursor, limit]
        )
      : await this.db.execute(
          'SELECT id_producto, nombre, descripcion, precio, disponible FROM productos ORDER BY id_producto ASC LIMIT ? OFFSET ?',
          [limit, offset]
        );
    return rows.map(Product.fromRecord);
  }

  async createProduct(product) {
    const [r] = await this.db.execute(
      'INSERT INTO productos(nombre, descripcion, precio, disponible) VALUES(?,?,?,1)',
      [product.nombre, product.descripcion, product.precio]
    );
    return new Product({
      id: r.insertId,
      nombre: product.nombre,
      descripcion: product.descripcion,
      precio: product.precio,
      disponible: true,
    });
  }

  async updateProduct(product, conn) {
    const [r] = await conn.execute(
      'UPDATE productos SET nombre=?, descripcion=?, precio=? WHERE id_producto=?',
      [product.nombre, product.descripcion, product.precio, product.id_producto]
    );
    return r.affectedRows > 0;
  }

  async updateProductAvailability(id, disponible, conn) {
    const [r] = await conn.execute('UPDATE productos SET disponible=? WHERE id_producto=?', [
      disponible,
      id,
    ]);
    return r.affectedRows > 0;
  }

  async deleteProduct(id, conn) {
    const [r] = await conn.execute('DELETE FROM productos WHERE id_producto=?', [id]);
    return r.affectedRows > 0;
  }

  async findTablesPaginated({ limit, offset }) {
    const [rows] = await this.db.execute(
      'SELECT id_mesa, numero_mesa FROM mesas ORDER BY numero_mesa ASC LIMIT ? OFFSET ?',
      [limit, offset]
    );
    return rows.map(Table.fromRecord);
  }

  async createTable(table) {
    const [r] = await this.db.execute('INSERT INTO mesas(numero_mesa) VALUES(?)', [table.numero_mesa]);
    return new Table({ id: r.insertId, numeroMesa: table.numero_mesa });
  }

  async updateTable(table, conn) {
    const [r] = await conn.execute('UPDATE mesas SET numero_mesa=? WHERE id_mesa=?', [
      table.numero_mesa,
      table.id_mesa,
    ]);
    return r.affectedRows > 0;
  }

  async deleteTable(id, conn) {
    const [r] = await conn.execute('DELETE FROM mesas WHERE id_mesa=?', [id]);
    return r.affectedRows > 0;
  }

  async findSnapshotData(tableId, uniqueProductIds) {
    const placeholders = uniqueProductIds.map(() => '?').join(',');
    const [[[mesaRow]], [productRows]] = await Promise.all([
      this.db.execute('SELECT id_mesa, numero_mesa FROM mesas WHERE id_mesa=?', [tableId]),
      this.db.query(
        `SELECT id_producto, nombre, precio, disponible FROM productos WHERE id_producto IN (${placeholders})`,
        uniqueProductIds
      ),
    ]);

    return {
      mesa: mesaRow ? Table.fromRecord(mesaRow) : null,
      productos: productRows.map(Product.fromRecord),
    };
  }

  async exportAll() {
    const [[productos], [mesas]] = await Promise.all([
      this.db.query(
        'SELECT id_producto, nombre, descripcion, precio, disponible FROM productos ORDER BY id_producto ASC'
      ),
      this.db.query('SELECT id_mesa, numero_mesa FROM mesas ORDER BY id_mesa ASC'),
    ]);
    return {
      productos: productos.map((r) => Product.fromRecord(r).toJSON()),
      mesas,
    };
  }

  async restoreAll(payload) {
    const conn = await this.db.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM productos');
      await conn.query('DELETE FROM mesas');

      if (payload.productos.length > 0) {
        const placeholders = payload.productos.map(() => '(?,?,?,?,?)').join(',');
        const values = [];
        for (const p of payload.productos) {
          values.push(p.id_producto, p.nombre, p.descripcion ?? null, p.precio, p.disponible ? 1 : 0);
        }
        await conn.query(
          `INSERT INTO productos(id_producto, nombre, descripcion, precio, disponible) VALUES ${placeholders}`,
          values
        );
      }

      if (payload.mesas.length > 0) {
        const placeholders = payload.mesas.map(() => '(?,?)').join(',');
        const values = [];
        for (const m of payload.mesas) {
          values.push(m.id_mesa, m.numero_mesa);
        }
        await conn.query(`INSERT INTO mesas(id_mesa, numero_mesa) VALUES ${placeholders}`, values);
      }

      await conn.commit();
      return { productos: payload.productos.length, mesas: payload.mesas.length };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}
