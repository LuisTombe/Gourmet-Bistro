import test from 'node:test';
import assert from 'node:assert/strict';
import { Money } from '../services/ms-pedidos/domain/Money.mjs';
import { Order } from '../services/ms-pedidos/domain/Order.mjs';
import { ACTIVE_STATES, canTransitionOrderStatus } from '../services/ms-pedidos/domain/OrderStatus.mjs';
import { Product } from '../services/ms-catalogo/domain/Product.mjs';
import { Table } from '../services/ms-catalogo/domain/Table.mjs';
import { User } from '../services/ms-usuarios/domain/User.mjs';

test('PU-01 totales con centavos y snapshot en Agregado Order', () => {
  const order = Order.create({
    tableId: 1,
    userId: 1,
    requestedItems: [
      { id_producto: 1, cantidad: 3 },
      { id_producto: 2, cantidad: 2 },
    ],
    catalogProducts: [
      { id_producto: 1, nombre: 'Agua', precio: '5.25' },
      { id_producto: 2, nombre: 'Menú', precio: '10.20' },
    ],
    confirmedTotal: 36.15,
  });
  assert.equal(order.total, 36.15);
  assert.equal(order.detalles[0].nombre_producto, 'Agua');
  assert.equal(order.detalles[0].subtotal, 15.75);
});

test('PU-02 cantidades enteras positivas', () => {
  for (const c of [0, -1, 1.5, NaN]) {
    assert.throws(() =>
      Order.create({
        tableId: 1,
        userId: 1,
        requestedItems: [{ id_producto: 1, cantidad: c }],
        catalogProducts: [{ id_producto: 1, nombre: 'X', precio: 1 }],
      })
    );
  }
});

test('PU-03 precios positivos de máximo 2 decimales (Value Object Money)', () => {
  assert.equal(Money.fromDecimal('20.10').cents, 2010);
  for (const p of [0, -2, 'abc', 1.123]) {
    assert.throws(() => Money.fromDecimal(p));
  }
});

test('PU-04 máquina de estados por rol (OrderStatus)', () => {
  assert.equal(canTransitionOrderStatus('Pendiente', 'En preparación', 'cocinero'), true);
  assert.equal(canTransitionOrderStatus('En preparación', 'Listo', 'cocinero'), true);
  assert.equal(canTransitionOrderStatus('Listo', 'Entregado', 'mesero'), true);
  assert.equal(canTransitionOrderStatus('Pendiente', 'Listo', 'cocinero'), false);
  assert.equal(canTransitionOrderStatus('Listo', 'Entregado', 'cocinero'), false);
  assert.equal(canTransitionOrderStatus('Entregado', 'Pendiente', 'administrador'), false);
});

test('PU-05 roles aceptados según acción', () => {
  assert.equal(canTransitionOrderStatus('Listo', 'Entregado', 'administrador'), true);
  assert.equal(canTransitionOrderStatus('Listo', 'Entregado', 'mesero'), true);
  assert.equal(canTransitionOrderStatus('En preparación', 'Listo', 'administrador'), true);
  assert.deepEqual(ACTIVE_STATES, ['Pendiente', 'En preparación', 'Listo']);
});

test('PU-06 invariantes de entidades Product, Table y User en sus Bounded Contexts', () => {
  assert.throws(() => Product.assertCanDelete(true), /historial/);
  assert.throws(() => Table.assertCanDelete(true), /historial/);
  assert.throws(
    () =>
      User.assertNotLastActiveAdmin({
        targetRole: 'administrador',
        targetActive: true,
        nextActive: false,
        activeAdminCount: 1,
      }),
    /administrador activo/
  );
});
