// ============================================================
//  Liga de Fútbol - Backend CRUD (Node.js + Express + MySQL2)
//
//  Para instalar las dependencias, corre en tu terminal:
//    npm init -y
//    npm install express mysql2 dotenv
//
//  Crea un archivo .env con tus datos de conexión (ver abajo).
// ============================================================

// --- Cargar librerías ---
const path = require('path');
const express = require('express');    // el framework web
const mysql   = require('mysql2');     // para hablar con MySQL
require('dotenv').config();            // lee el archivo .env

const app  = express();
const PORT = process.env.PORT || 3000;

// Le decimos a Express que entienda JSON en el body de las peticiones
app.use(express.json());

// Habilitamos CORS para pruebas locales y clientes remotos
const cors = require('cors');
app.use(cors());

// Servir frontend estático desde carpeta front Team Futbol
const FRONT_DIR = path.join(__dirname, '..', 'front Team Futbol');
app.use(express.static(FRONT_DIR));

// ============================================================
//  CONEXIÓN A LA BASE DE DATOS + Inicialización automática
//  Crea un archivo .env en la raíz del proyecto con:
//
//    DB_HOST=localhost
//    DB_USER=root
//    DB_PASS=tu_password
//    DB_NAME=liga_futbol
// ============================================================
const DB_NAME = process.env.DB_NAME || 'liga_futbol';
console.log('DB config:', {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  pass: process.env.DB_PASS ? '*****' : '<empty>',
  database: DB_NAME,
});

const dbRoot = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  waitForConnections: true,
  connectionLimit: 10,
  multipleStatements: true,
});
const rootPool = dbRoot.promise();

async function initDatabase() {
  await rootPool.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await rootPool.query(`USE \`${DB_NAME}\`;`);

  await rootPool.query(`
    CREATE TABLE IF NOT EXISTS equipo (
      id_equipo INT NOT NULL AUTO_INCREMENT,
      nombre VARCHAR(100) NOT NULL,
      ciudad VARCHAR(100) NOT NULL,
      director_tecnico VARCHAR(100) NOT NULL,
      PRIMARY KEY (id_equipo),
      UNIQUE KEY uq_equipo_nombre (nombre)
    );
  `);

  await rootPool.query(`
    CREATE TABLE IF NOT EXISTS jugador (
      id_jugador INT NOT NULL AUTO_INCREMENT,
      nombre VARCHAR(100) NOT NULL,
      dorsal INT NOT NULL,
      posicion ENUM('Portero','Defensa','Centrocampista','Delantero') NOT NULL,
      id_equipo INT NOT NULL,
      PRIMARY KEY (id_jugador),
      UNIQUE KEY uq_jugador_dorsal_equipo (id_equipo, dorsal),
      CONSTRAINT fk_jugador_equipo FOREIGN KEY (id_equipo) REFERENCES equipo (id_equipo) ON DELETE RESTRICT ON UPDATE CASCADE
    );
  `);

  await rootPool.query(`
    CREATE TABLE IF NOT EXISTS partido (
      id_partido INT NOT NULL AUTO_INCREMENT,
      id_equipo_local INT NOT NULL,
      id_equipo_visitante INT NOT NULL,
      fecha DATE NOT NULL,
      hora TIME NOT NULL,
      goles_local INT NOT NULL DEFAULT 0,
      goles_visitante INT NOT NULL DEFAULT 0,
      PRIMARY KEY (id_partido),
      CONSTRAINT fk_partido_local FOREIGN KEY (id_equipo_local) REFERENCES equipo (id_equipo) ON DELETE RESTRICT ON UPDATE CASCADE,
      CONSTRAINT fk_partido_visitante FOREIGN KEY (id_equipo_visitante) REFERENCES equipo (id_equipo) ON DELETE RESTRICT ON UPDATE CASCADE
    );
  `);

  const [row] = await rootPool.query('SELECT COUNT(*) AS cnt FROM equipo');
  if (row && row[0] && row[0].cnt === 0) {
    await rootPool.query(`
      INSERT INTO equipo (nombre, ciudad, director_tecnico) VALUES
      ('Atletico Norte',  'Medellín',  'Carlos Restrepo'),
      ('Sur FC',          'Cali',      'Andrés Mosquera'),
      ('Los Tigres',      'Bogotá',    'Juan Rodríguez'),
      ('Real Caribe',     'Barranquilla', 'Pedro Díaz');
    `);

    await rootPool.query(`
      INSERT INTO jugador (nombre, dorsal, posicion, id_equipo) VALUES
      ('Luis Gómez', 1, 'Portero', 1),
      ('Marco Díaz', 5, 'Defensa', 1),
      ('Andrés Ríos', 9, 'Delantero', 1),
      ('Carlos Peña', 1, 'Portero', 2),
      ('Jorge Soto', 7, 'Centrocampista', 2),
      ('Felipe Cruz', 11, 'Delantero', 2),
      ('Raúl Vega', 1, 'Portero', 3),
      ('Tomás Herrera', 4, 'Defensa', 3),
      ('Diego Mora', 1, 'Portero', 4),
      ('Sergio Lara', 10, 'Centrocampista', 4);
    `);

    await rootPool.query(`
      INSERT INTO partido (id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante) VALUES
      (1, 2, '2025-03-15', '15:00:00', 2, 1),
      (3, 4, '2025-03-16', '17:00:00', 0, 0);
    `);
  }
  console.log('Base de datos inicializada correctamente.');
}

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

// Usamos .promise() para poder usar async/await en vez de callbacks
const pool = db.promise();


// ============================================================
//  RUTAS DEL CRUD DE JUGADORES
// ============================================================


// ----------------------------------------------------------
//  READ - Listar todos los jugadores
//  GET /jugadores
//
//  Devuelve todos los jugadores con el nombre de su equipo.
//  Usamos JOIN para cruzar las dos tablas.
// ----------------------------------------------------------
app.get('/jugadores', async (req, res) => {
  try {
    const sql = `
      SELECT
        j.id_jugador,
        j.nombre       AS jugador,
        j.dorsal,
        j.posicion,
        e.id_equipo,
        e.nombre       AS equipo      -- columna del JOIN
      FROM jugador j
      INNER JOIN equipo e ON j.id_equipo = e.id_equipo
      ORDER BY e.nombre, j.dorsal
    `;

    // pool.query devuelve [rows, fields] — solo nos importa rows
    const [rows] = await pool.query(sql);

    res.json(rows);

  } catch (error) {
    console.error('Error al listar jugadores:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ----------------------------------------------------------
//  READ - Obtener un jugador por su ID
//  GET /jugadores/:id
// ----------------------------------------------------------
app.get('/jugadores/:id', async (req, res) => {
  try {
    const { id } = req.params;   // extraemos el :id de la URL

    const sql = `
      SELECT
        j.id_jugador,
        j.nombre   AS jugador,
        j.dorsal,
        j.posicion,
        e.id_equipo,
        e.nombre   AS equipo
      FROM jugador j
      INNER JOIN equipo e ON j.id_equipo = e.id_equipo
      WHERE j.id_jugador = ?
    `;

    // El ? es un placeholder — mysql2 lo sustituye de forma segura
    const [rows] = await pool.query(sql, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Jugador no encontrado' });
    }

    res.json(rows[0]);   // devolvemos solo el primero (es único por ID)

  } catch (error) {
    console.error('Error al buscar jugador:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ----------------------------------------------------------
//  CREATE - Registrar un nuevo jugador
//  POST /jugadores
//
//  Body esperado (JSON):
//  {
//    "nombre":    "Luis García",
//    "dorsal":    23,
//    "posicion":  "Defensa",
//    "id_equipo": 1
//  }
// ----------------------------------------------------------
app.post('/jugadores', async (req, res) => {
  try {
    // Sacamos los datos del body
    const { nombre, dorsal, posicion, id_equipo } = req.body;

    // Validación básica: todos los campos son obligatorios
    if (!nombre || !dorsal || !posicion || !id_equipo) {
      return res.status(400).json({
        error: 'Faltan campos obligatorios: nombre, dorsal, posicion, id_equipo'
      });
    }

    // Verificar que el equipo existe antes de insertar
    const [equipo] = await pool.query(
      'SELECT id_equipo FROM equipo WHERE id_equipo = ?',
      [id_equipo]
    );

    if (equipo.length === 0) {
      return res.status(404).json({ error: 'El equipo indicado no existe' });
    }

    // Insertar el nuevo jugador
    const [result] = await pool.query(
      'INSERT INTO jugador (nombre, dorsal, posicion, id_equipo) VALUES (?, ?, ?, ?)',
      [nombre, dorsal, posicion, id_equipo]
    );

    // result.insertId contiene el ID del registro recién creado
    res.status(201).json({
      mensaje:    'Jugador registrado correctamente',
      id_jugador: result.insertId,
    });

  } catch (error) {
    // Código 1062 = entrada duplicada (dorsal repetido en el mismo equipo)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Ese dorsal ya está en uso dentro del equipo'
      });
    }
    console.error('Error al crear jugador:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ----------------------------------------------------------
//  UPDATE - Actualizar datos de un jugador
//  PUT /jugadores/:id
//
//  Body esperado (JSON) — solo los campos que quieras cambiar:
//  {
//    "dorsal":    10,
//    "posicion":  "Centrocampista",
//    "id_equipo": 2
//  }
// ----------------------------------------------------------
app.put('/jugadores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, dorsal, posicion, id_equipo } = req.body;

    // Construimos la query de forma dinámica:
    // solo actualizamos los campos que vinieron en el body
    const campos  = [];   // columnas a actualizar, ej: ["dorsal = ?", "posicion = ?"]
    const valores = [];   // valores correspondientes

    if (nombre    !== undefined) { campos.push('nombre = ?');    valores.push(nombre);    }
    if (dorsal    !== undefined) { campos.push('dorsal = ?');    valores.push(dorsal);    }
    if (posicion  !== undefined) { campos.push('posicion = ?');  valores.push(posicion);  }
    if (id_equipo !== undefined) { campos.push('id_equipo = ?'); valores.push(id_equipo); }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'No se envió ningún campo para actualizar' });
    }

    // Añadimos el ID al final del array para el WHERE
    valores.push(id);

    const sql = `UPDATE jugador SET ${campos.join(', ')} WHERE id_jugador = ?`;
    const [result] = await pool.query(sql, valores);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Jugador no encontrado' });
    }

    res.json({ mensaje: 'Jugador actualizado correctamente' });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Ese dorsal ya está en uso dentro del equipo'
      });
    }
    console.error('Error al actualizar jugador:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ----------------------------------------------------------
//  DELETE - Dar de baja a un jugador
//  DELETE /jugadores/:id
// ----------------------------------------------------------
app.delete('/jugadores/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await pool.query(
      'DELETE FROM jugador WHERE id_jugador = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Jugador no encontrado' });
    }

    res.json({ mensaje: 'Jugador eliminado correctamente' });

  } catch (error) {
    console.error('Error al eliminar jugador:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ============================================================
//  CRUD DE EQUIPOS
// ============================================================

// GET /equipos
app.get('/equipos', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM equipo ORDER BY nombre');
    res.json(rows);
  } catch (error) {
    console.error('Error al listar equipos:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// GET /equipos/:id
app.get('/equipos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM equipo WHERE id_equipo = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Error al obtener equipo:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /equipos
app.post('/equipos', async (req, res) => {
  try {
    const { nombre, ciudad, director_tecnico } = req.body;

    if (!nombre || !ciudad || !director_tecnico) {
      return res.status(400).json({ error: 'Campos obligatorios: nombre, ciudad, director_tecnico' });
    }

    const [result] = await pool.query(
      'INSERT INTO equipo (nombre, ciudad, director_tecnico) VALUES (?, ?, ?)',
      [nombre, ciudad, director_tecnico]
    );

    res.status(201).json({ mensaje: 'Equipo creado', id_equipo: result.insertId });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'El nombre del equipo ya existe' });
    }
    console.error('Error al crear equipo:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /equipos/:id
app.put('/equipos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, ciudad, director_tecnico } = req.body;

    const campos = [];
    const valores = [];
    if (nombre !== undefined) { campos.push('nombre = ?'); valores.push(nombre); }
    if (ciudad !== undefined) { campos.push('ciudad = ?'); valores.push(ciudad); }
    if (director_tecnico !== undefined) { campos.push('director_tecnico = ?'); valores.push(director_tecnico); }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'No se envió ningún campo para actualizar' });
    }

    valores.push(id);
    const sql = `UPDATE equipo SET ${campos.join(', ')} WHERE id_equipo = ?`;
    const [result] = await pool.query(sql, valores);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }
    res.json({ mensaje: 'Equipo actualizado' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'El nombre del equipo ya existe' });
    }
    console.error('Error al actualizar equipo:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// DELETE /equipos/:id
app.delete('/equipos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM equipo WHERE id_equipo = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }
    res.json({ mensaje: 'Equipo eliminado' });
  } catch (error) {
    console.error('Error al eliminar equipo:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// ============================================================
//  CRUD DE PARTIDOS
// ============================================================

// GET /partidos
app.get('/partidos', async (req, res) => {
  try {
    const sql = `
      SELECT p.*, el.nombre AS local, ev.nombre AS visitante
      FROM partido p
      INNER JOIN equipo el ON p.id_equipo_local = el.id_equipo
      INNER JOIN equipo ev ON p.id_equipo_visitante = ev.id_equipo
      ORDER BY p.fecha DESC, p.hora DESC
    `;
    const [rows] = await pool.query(sql);
    res.json(rows);
  } catch (error) {
    console.error('Error al listar partidos:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// POST /partidos
app.post('/partidos', async (req, res) => {
  try {
    const { id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante } = req.body;

    if (!id_equipo_local || !id_equipo_visitante || !fecha || !hora) {
      return res.status(400).json({ error: 'Campos obligatorios: id_equipo_local, id_equipo_visitante, fecha, hora' });
    }

    if (id_equipo_local === id_equipo_visitante) {
      return res.status(400).json({ error: 'Los equipos local y visitante deben ser distintos' });
    }

    const [result] = await pool.query(
      'INSERT INTO partido (id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante) VALUES (?, ?, ?, ?, ?, ?)',
      [id_equipo_local, id_equipo_visitante, fecha, hora, goles_local || 0, goles_visitante || 0]
    );

    res.status(201).json({ mensaje: 'Partido creado', id_partido: result.insertId });
  } catch (error) {
    console.error('Error al crear partido:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// PUT /partidos/:id
app.put('/partidos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante } = req.body;

    const campos = [];
    const valores = [];

    if (id_equipo_local !== undefined) { campos.push('id_equipo_local = ?'); valores.push(id_equipo_local); }
    if (id_equipo_visitante !== undefined) { campos.push('id_equipo_visitante = ?'); valores.push(id_equipo_visitante); }
    if (fecha !== undefined) { campos.push('fecha = ?'); valores.push(fecha); }
    if (hora !== undefined) { campos.push('hora = ?'); valores.push(hora); }
    if (goles_local !== undefined) { campos.push('goles_local = ?'); valores.push(goles_local); }
    if (goles_visitante !== undefined) { campos.push('goles_visitante = ?'); valores.push(goles_visitante); }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'No se envió ningún campo para actualizar' });
    }

    if (id_equipo_local !== undefined && id_equipo_visitante !== undefined && id_equipo_local === id_equipo_visitante) {
      return res.status(400).json({ error: 'Los equipos local y visitante deben ser distintos' });
    }

    valores.push(id);
    const sql = `UPDATE partido SET ${campos.join(', ')} WHERE id_partido = ?`;
    const [result] = await pool.query(sql, valores);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }
    res.json({ mensaje: 'Partido actualizado' });
  } catch (error) {
    console.error('Error al actualizar partido:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// DELETE /partidos/:id
app.delete('/partidos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM partido WHERE id_partido = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Partido no encontrado' });
    }
    res.json({ mensaje: 'Partido eliminado' });
  } catch (error) {
    console.error('Error al eliminar partido:', error.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});


// RUTA AMIGABLE SPA: devuelve index.html para todas las rutas no api (en test local)
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  // si llega tras las rutas de API (GET /jugadores, /equipos, /partidos), ya habrán respondido
  // este middleware solo se ejecuta para rutas no manejadas de frontend
  res.sendFile(path.join(FRONT_DIR, 'index.html'));
});

// ============================================================
//  INICIAR EL SERVIDOR
// ============================================================
initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log('Endpoints disponibles:');
    console.log('  GET    /jugadores          → listar todos');
    console.log('  GET    /jugadores/:id      → buscar uno');
    console.log('  POST   /jugadores          → crear');
    console.log('  PUT    /jugadores/:id      → actualizar');
    console.log('  DELETE /jugadores/:id      → eliminar');
    console.log('  GET    /equipos            → listar equipos');
    console.log('  GET    /partidos           → listar partidos');
  });
}).catch((error) => {
  console.error('No se pudo inicializar la base de datos:', error);
  process.exit(1);
});
