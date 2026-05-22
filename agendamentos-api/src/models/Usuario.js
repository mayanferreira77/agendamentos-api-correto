// src/models/Usuario.js
// Modelo de dados para a tabela de usuários.
// Contém todas as queries SQL relacionadas a usuários.

const { getDb } = require('./db');

const Usuario = {
  /**
   * Busca um usuário pelo ID.
   * @param {number} id
   */
  buscarPorId(id) {
    return getDb()
      .prepare('SELECT id, nome, email, role, criado_em FROM usuarios WHERE id = ?')
      .get(id);
  },

  /**
   * Busca um usuário pelo e-mail (inclui senha_hash para autenticação).
   * @param {string} email
   */
  buscarPorEmail(email) {
    return getDb()
      .prepare('SELECT * FROM usuarios WHERE email = ?')
      .get(email);
  },

  /**
   * Lista todos os usuários (sem expor senha_hash).
   * @param {{ pagina: number, limite: number }} opcoes
   */
  listarTodos({ pagina = 1, limite = 20 } = {}) {
    const offset = (pagina - 1) * limite;
    const usuarios = getDb()
      .prepare(`
        SELECT id, nome, email, role, criado_em
        FROM usuarios
        ORDER BY criado_em DESC
        LIMIT ? OFFSET ?
      `)
      .all(limite, offset);

    const { total } = getDb()
      .prepare('SELECT COUNT(*) as total FROM usuarios')
      .get();

    return { usuarios, total, pagina, limite };
  },

  /**
   * Cria um novo usuário.
   * @param {{ nome, email, senha_hash, role }} dados
   */
  criar({ nome, email, senha_hash, role = 'user' }) {
    const resultado = getDb()
      .prepare(`
        INSERT INTO usuarios (nome, email, senha_hash, role)
        VALUES (?, ?, ?, ?)
      `)
      .run(nome, email, senha_hash, role);

    return this.buscarPorId(resultado.lastInsertRowid);
  },
};

module.exports = Usuario;
