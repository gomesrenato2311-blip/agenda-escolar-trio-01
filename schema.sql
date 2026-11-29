-- Agenda Escolar - criação do banco e das tabelas
-- Execução: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS agenda_escolar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agenda_escolar;

-- Alunos (RN01): e-mail único; a senha é guardada como hash (bcrypt), nunca em texto puro.
CREATE TABLE IF NOT EXISTS usuarios (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  senha_hash VARCHAR(100) NOT NULL,
  criado_em  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email)
) ENGINE=InnoDB;

-- Tarefas (RN03, RN06): cada tarefa pertence a um aluno (usuario_id).
CREATE TABLE IF NOT EXISTS tarefas (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id   INT UNSIGNED NOT NULL,
  titulo       VARCHAR(100) NOT NULL,
  tipo         ENUM('Prova','Trabalho','Outra') NOT NULL,
  data_entrega DATE NOT NULL,
  descricao    VARCHAR(500) NULL,
  lembrete     TINYINT(1) NOT NULL DEFAULT 0,
  criado_em    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tarefas_usuario_data (usuario_id, data_entrega),
  CONSTRAINT fk_tarefas_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
