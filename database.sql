-- Base de datos
CREATE DATABASE IF NOT EXISTS premiosTA CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE premiosTA;

-- Tabla de categorías
CREATE TABLE categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Tabla de candidatos (nominados)
CREATE TABLE candidatos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  categoria_id INT NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  foto_url VARCHAR(500) NULL,
  orden INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Tabla de votos
CREATE TABLE votos (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  categoria_id INT NOT NULL,
  candidato_id INT NOT NULL,
  ip VARCHAR(45) NULL,
  cookie_id VARCHAR(255) NULL,
  user_agent VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE CASCADE,
  FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE,
  INDEX idx_categoria (categoria_id),
  INDEX idx_candidato (candidato_id),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- Tabla opcional: registros de bloqueo (si detectas fraude)
CREATE TABLE bloqueos_ip (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(45) NOT NULL,
  razon VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Inserts de ejemplo
INSERT INTO categorias (nombre, descripcion) VALUES
('Más trabajador', 'El miembro más trabajador del equipo'),
('Mejor actitud', 'Mejor actitud y energía positiva'),
('Más creativo', 'La persona más creativa e innovadora');

INSERT INTO candidatos (categoria_id, nombre, descripcion, orden) VALUES
(1, 'Juan Pérez', 'Siempre atento y dedicado', 1),
(1, 'María García', 'Comprometida con cada proyecto', 2),
(2, 'Carlos López', 'Siempre sonríe y motiva al equipo', 1),
(2, 'Ana Martínez', 'Energía contagiosa todos los días', 2),
(3, 'Luis Rodríguez', 'Ideas innovadoras constantemente', 1),
(3, 'Sofia Chen', 'Pensamiento creativo y soluciones', 2);
