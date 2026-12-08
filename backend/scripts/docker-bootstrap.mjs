import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');

const host = process.env.MYSQL_HOST || 'mariadb';
const port = Number(process.env.MYSQL_PORT || 3306);
const rootPassword = process.env.MYSQL_ROOT_PASSWORD ?? 'root_mesalink_2026';

async function connectWithRetry(maxAttempts = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const conn = await mysql.createConnection({
        host,
        port,
        user: 'root',
        password: rootPassword,
        multipleStatements: true,
      });
      await conn.query('SELECT 1');
      return conn;
    } catch (err) {
      console.log(`[db-init] Esperando a MariaDB (${attempt}/${maxAttempts})... ${err.code || err.message}`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error('No se pudo conectar a MariaDB después de múltiples intentos');
}

const conn = await connectWithRetry();
try {
  // 1. Esquemas SQL de los Bounded Contexts
  const sqlFiles = fs
    .readdirSync(path.join(backendRoot, 'sql'))
    .filter((f) => f.endsWith('.sql') && !f.startsWith('000_'))
    .sort();

  for (const file of sqlFiles) {
    const sql = fs.readFileSync(path.join(backendRoot, 'sql', file), 'utf8');
    await conn.query(sql);
    console.log(`[db-init] Aplicado sql/${file}`);
  }

  // 2. Usuarios SQL de mínimo privilegio accesibles desde la red Docker (%)
  const grants = [
    ['gb_usuarios', process.env.MYSQL_USERS_PASSWORD || 'gb_usuarios_dev_2026', 'restaurante_usuarios'],
    ['gb_catalogo', process.env.MYSQL_CATALOG_PASSWORD || 'gb_catalogo_dev_2026', 'restaurante_catalogo'],
    ['gb_pedidos', process.env.MYSQL_ORDERS_PASSWORD || 'gb_pedidos_dev_2026', 'restaurante_pedidos'],
  ];

  for (const [user, pass, dbName] of grants) {
    for (const scope of ['%', 'localhost', '127.0.0.1']) {
      await conn.query('CREATE USER IF NOT EXISTS ?@? IDENTIFIED BY ?', [user, scope, pass]);
      await conn.query('ALTER USER ?@? IDENTIFIED BY ?', [user, scope, pass]);
      await conn.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON \`${dbName}\`.* TO ?@?`, [user, scope]);
      if (user === 'gb_usuarios') {
        await conn.query(
          `GRANT CREATE, ALTER, DROP, INDEX ON \`restaurante_usuarios\`.* TO ?@?`,
          [user, scope]
        );
      }
    }
  }
  await conn.query('FLUSH PRIVILEGES');
  console.log('[db-init] Usuarios y privilegios configurados.');

  // 3. Semilla idempotente de usuarios iniciales
  const seedUsers = [
    [process.env.ADMIN_USERNAME || 'admin', process.env.ADMIN_PASSWORD || 'AdminPass2026!', 'administrador'],
    ['carlos_m', 'MeseroPass2026!', 'mesero'],
    ['chef_mateo', 'CocinaPass2026!', 'cocinero'],
  ];
  for (const [username, plainPass, rol] of seedUsers) {
    const [existing] = await conn.execute(
      'SELECT id_usuario FROM restaurante_usuarios.usuarios WHERE nombre_usuario=? LIMIT 1',
      [username]
    );
    if (existing.length === 0) {
      const hash = await bcrypt.hash(plainPass, 12);
      await conn.execute(
        'INSERT INTO restaurante_usuarios.usuarios (nombre_usuario, contrasena_hash, rol, activo) VALUES (?, ?, ?, 1)',
        [username, hash, rol]
      );
      console.log(`[db-init] Usuario sembrado: ${username} (${rol})`);
    }
  }

  // 4. Semilla idempotente de mesas (1..9)
  const [[mesasRow]] = await conn.query('SELECT COUNT(*) AS n FROM restaurante_catalogo.mesas');
  if (Number(mesasRow.n) === 0) {
    for (let i = 1; i <= 9; i++) {
      await conn.execute('INSERT INTO restaurante_catalogo.mesas (numero_mesa) VALUES (?)', [i]);
    }
    console.log('[db-init] Mesas 1 a 9 sembradas.');
  }

  // 5. Semilla idempotente de productos del menú (14 platos)
  const [[prodRow]] = await conn.query('SELECT COUNT(*) AS n FROM restaurante_catalogo.productos');
  if (Number(prodRow.n) === 0) {
    const sampleProducts = [
      ['Carpaccio de Res Trufado', 'Láminas de lomo con aceite de trufa y parmesano reggiano.', 38000],
      ['Burrata Pugliese con Higos', 'Burrata fresca sobre rúcula silvestre e higos caramelizados.', 34000],
      ['Tartar de Atún Rojo & Palta', 'Atún fresco con aderezo ponzu y emulsión de aguacate.', 42000],
      ['Ojo de Bife Angosto (400g)', 'Corte madurado 28 días terminado a la leña.', 89000],
      ['Costillas de Cordero Patagónico', 'Costillas al romero y puré rústico.', 84000],
      ['Salmón Austral Glaseado', 'Filete de salmón salvaje con glaseado teriyaki.', 72000],
      ['Risotto ai Frutti di Mare', 'Arroz carnaroli con langostinos, calamares y mejillones.', 62000],
      ['Ravioli de Ossobuco Braseado', 'Pasta artesanal bañada en reducción al vino tinto.', 56000],
      ['Pappardelle al Ragu de Jabalí', 'Cintas caseras con ragú toscano cocinado 8 horas.', 54000],
      ['Tiramisú Tradizionale', 'Savoiardi con café espresso y crema mascarpone.', 24000],
      ['Esfera de Chocolate Valrhona', 'Mousse de avellana con baño de cacao amargo.', 28000],
      ['Cóctel Smoked Old Fashioned', 'Bourbon añejo con piel de naranja y humo de roble.', 36000],
      ['Gin Tonic Botánico', 'Ginebra artesanal con frutos rojos y enebro fresco.', 32000],
      ['Limonada de Hierbabuena & Jengibre', 'Extracto natural de limón y hierbabuena fresca.', 14000],
    ];
    for (const [nombre, desc, precio] of sampleProducts) {
      await conn.execute(
        'INSERT INTO restaurante_catalogo.productos (nombre, descripcion, precio, disponible) VALUES (?, ?, ?, 1)',
        [nombre, desc, precio]
      );
    }
    console.log('[db-init] 14 productos del menú sembrados.');
  }

  console.log('[db-init] Inicialización completa lista.');
} finally {
  await conn.end();
}
