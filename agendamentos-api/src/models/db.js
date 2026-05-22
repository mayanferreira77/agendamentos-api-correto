// src/models/db.js
// Inicializa o banco de dados SQLite e cria as tabelas se não existirem.
// Também cria o usuário admin padrão na primeira execução.

const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const dbConfig = require('../../config/database');

// Instância singleton do banco de dados
let db;

/**
 * Retorna a instância do banco de dados (padrão Singleton).
 * Cria o arquivo e as tabelas na primeira chamada.
 */
function getDb() {
  if (!db) {
    db = new Database(dbConfig.dbPath, {
      // verbose: console.log, // Descomente para ver todas as queries no console
    });

    // Ativa WAL mode para melhor performance em leituras concorrentes
    db.pragma('journal_mode = WAL');
    // Ativa chaves estrangeiras (desativadas por padrão no SQLite)
    db.pragma('foreign_keys = ON');

    inicializarTabelas();
    criarAdminPadrao();
  }
  return db;
}

/**
 * Cria todas as tabelas necessárias caso ainda não existam.
 */
function inicializarTabelas() {
  db.exec(`
    -- Tabela de usuários
    CREATE TABLE IF NOT EXISTS usuarios (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      nome         TEXT    NOT NULL,
      email        TEXT    UNIQUE NOT NULL,
      senha_hash   TEXT    NOT NULL,
      role         TEXT    NOT NULL DEFAULT 'user',
      criado_em    DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Tabela de agendamentos
    CREATE TABLE IF NOT EXISTS agendamentos (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id        INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
      titulo            TEXT    NOT NULL,
      descricao         TEXT,
      data_hora         DATETIME NOT NULL,
      status            TEXT    NOT NULL DEFAULT 'pendente',
      lembrete_enviado  INTEGER NOT NULL DEFAULT 0,
      criado_em         DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Índices para consultas frequentes
    CREATE INDEX IF NOT EXISTS idx_agendamentos_usuario ON agendamentos(usuario_id);
    CREATE INDEX IF NOT EXISTS idx_agendamentos_status  ON agendamentos(status);
    CREATE INDEX IF NOT EXISTS idx_agendamentos_data    ON agendamentos(data_hora);
  `);

  console.log('✅ Tabelas do banco de dados verificadas/criadas.');
}

/**
 * Cria o usuário administrador padrão na primeira execução,
 * usando as variáveis de ambiente ADMIN_EMAIL, ADMIN_SENHA e ADMIN_NOME.
 */
function criarAdminPadrao() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@clinica.com';
  const adminSenha = process.env.ADMIN_SENHA || 'Admin@123456';
  const adminNome  = process.env.ADMIN_NOME  || 'Administrador';

  const existente = db.prepare('SELECT id FROM usuarios WHERE email = ?').get(adminEmail);

  if (!existente) {
    const senhaHash = bcrypt.hashSync(adminSenha, 12);
    db.prepare(`
      INSERT INTO usuarios (nome, email, senha_hash, role)
      VALUES (?, ?, ?, 'admin')
    `).run(adminNome, adminEmail, senhaHash);

    console.log(`✅ Admin padrão criado: ${adminEmail}`);
  }
}

module.exports = { getDb };
