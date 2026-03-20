-- ============================================================
--  Liga de Fútbol - Script de base de datos
--  Compatible con MySQL 8+ y PostgreSQL 14+
-- ============================================================

-- 1. Crear la base de datos
CREATE DATABASE IF NOT EXISTS liga_futbol
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE liga_futbol;

-- ============================================================
-- 2. Tabla EQUIPO
-- ============================================================
CREATE TABLE equipo (
  id_equipo        INT           NOT NULL AUTO_INCREMENT,
  nombre           VARCHAR(100)  NOT NULL,
  ciudad           VARCHAR(100)  NOT NULL,
  director_tecnico VARCHAR(100)  NOT NULL,

  PRIMARY KEY (id_equipo),
  UNIQUE KEY uq_equipo_nombre (nombre)   -- ningún equipo puede repetir nombre
);

-- ============================================================
-- 3. Tabla JUGADOR
-- ============================================================
CREATE TABLE jugador (
  id_jugador  INT          NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(100) NOT NULL,
  dorsal      INT          NOT NULL,
  posicion    ENUM(
                'Portero',
                'Defensa',
                'Centrocampista',
                'Delantero'
              )            NOT NULL,
  id_equipo   INT          NOT NULL,   -- cada jugador pertenece a UN equipo

  PRIMARY KEY (id_jugador),
  -- El dorsal debe ser único dentro del mismo equipo (no en toda la liga)
  UNIQUE KEY uq_jugador_dorsal_equipo (id_equipo, dorsal),
  CONSTRAINT fk_jugador_equipo
    FOREIGN KEY (id_equipo) REFERENCES equipo (id_equipo)
    ON DELETE RESTRICT   -- no borrar equipo si tiene jugadores
    ON UPDATE CASCADE
);

-- ============================================================
-- 4. Tabla PARTIDO
-- ============================================================
CREATE TABLE partido (
  id_partido          INT  NOT NULL AUTO_INCREMENT,
  id_equipo_local     INT  NOT NULL,
  id_equipo_visitante INT  NOT NULL,
  fecha               DATE NOT NULL,
  hora                TIME NOT NULL,
  goles_local         INT  NOT NULL DEFAULT 0,
  goles_visitante     INT  NOT NULL DEFAULT 0,

  PRIMARY KEY (id_partido),
  -- Un equipo no puede jugar contra sí mismo
  CONSTRAINT chk_equipos_distintos
    CHECK (id_equipo_local <> id_equipo_visitante),
  CONSTRAINT fk_partido_local
    FOREIGN KEY (id_equipo_local) REFERENCES equipo (id_equipo)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_partido_visitante
    FOREIGN KEY (id_equipo_visitante) REFERENCES equipo (id_equipo)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ============================================================
-- 5. SEED - Datos de prueba
-- ============================================================

-- 4 equipos
INSERT INTO equipo (nombre, ciudad, director_tecnico) VALUES
  ('Atletico Norte',  'Medellín',  'Carlos Restrepo'),
  ('Sur FC',          'Cali',      'Andrés Mosquera'),
  ('Los Tigres',      'Bogotá',    'Juan Rodríguez'),
  ('Real Caribe',     'Barranquilla', 'Pedro Díaz');

-- 10 jugadores distribuidos entre los equipos
INSERT INTO jugador (nombre, dorsal, posicion, id_equipo) VALUES
  -- Atletico Norte (id=1)
  ('Luis Gómez',     1,  'Portero',         1),
  ('Marco Díaz',     5,  'Defensa',         1),
  ('Andrés Ríos',    9,  'Delantero',       1),
  -- Sur FC (id=2)
  ('Carlos Peña',    1,  'Portero',         2),
  ('Jorge Soto',     7,  'Centrocampista',  2),
  ('Felipe Cruz',    11, 'Delantero',       2),
  -- Los Tigres (id=3)
  ('Raúl Vega',      1,  'Portero',         3),
  ('Tomás Herrera',  4,  'Defensa',         3),
  -- Real Caribe (id=4)
  ('Diego Mora',     1,  'Portero',         4),
  ('Sergio Lara',    10, 'Centrocampista',  4);

-- 2 partidos de ejemplo
INSERT INTO partido (id_equipo_local, id_equipo_visitante, fecha, hora, goles_local, goles_visitante) VALUES
  (1, 2, '2025-03-15', '15:00:00', 2, 1),
  (3, 4, '2025-03-16', '17:00:00', 0, 0);
