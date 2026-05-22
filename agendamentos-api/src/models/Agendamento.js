// src/models/Agendamento.js
// Modelo de dados para a tabela de agendamentos.
// Contém todas as queries SQL relacionadas a agendamentos.

const { getDb } = require('./db');

const Agendamento = {
  /**
   * Busca um agendamento pelo ID.
   * Inclui nome e e-mail do usuário via JOIN.
   * @param {number} id
   */
  buscarPorId(id) {
    return getDb()
      .prepare(`
        SELECT a.*, u.nome AS usuario_nome, u.email AS usuario_email
        FROM agendamentos a
        LEFT JOIN usuarios u ON a.usuario_id = u.id
        WHERE a.id = ?
      `)
      .get(id);
  },

  /**
   * Lista agendamentos de um usuário específico com filtros opcionais.
   * @param {number} usuarioId
   * @param {{ status, data_inicio, data_fim, pagina, limite }} filtros
   */
  listarPorUsuario(usuarioId, { status, data_inicio, data_fim, pagina = 1, limite = 20 } = {}) {
    const conditions = ['a.usuario_id = ?'];
    const params = [usuarioId];

    if (status) {
      conditions.push('a.status = ?');
      params.push(status);
    }
    if (data_inicio) {
      conditions.push('a.data_hora >= ?');
      params.push(data_inicio);
    }
    if (data_fim) {
      conditions.push('a.data_hora <= ?');
      params.push(data_fim);
    }

    const where = conditions.join(' AND ');
    const offset = (pagina - 1) * limite;

    const agendamentos = getDb()
      .prepare(`
        SELECT a.*, u.nome AS usuario_nome, u.email AS usuario_email
        FROM agendamentos a
        LEFT JOIN usuarios u ON a.usuario_id = u.id
        WHERE ${where}
        ORDER BY a.data_hora ASC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limite, offset);

    const { total } = getDb()
      .prepare(`SELECT COUNT(*) as total FROM agendamentos a WHERE ${where}`)
      .get(...params);

    return { agendamentos, total, pagina, limite };
  },

  /**
   * Lista TODOS os agendamentos (uso admin) com filtros opcionais.
   * @param {{ status, data_inicio, data_fim, pagina, limite }} filtros
   */
  listarTodos({ status, data_inicio, data_fim, pagina = 1, limite = 20 } = {}) {
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('a.status = ?');
      params.push(status);
    }
    if (data_inicio) {
      conditions.push('a.data_hora >= ?');
      params.push(data_inicio);
    }
    if (data_fim) {
      conditions.push('a.data_hora <= ?');
      params.push(data_fim);
    }

    const where = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
    const offset = (pagina - 1) * limite;

    const agendamentos = getDb()
      .prepare(`
        SELECT a.*, u.nome AS usuario_nome, u.email AS usuario_email
        FROM agendamentos a
        LEFT JOIN usuarios u ON a.usuario_id = u.id
        ${where}
        ORDER BY a.data_hora ASC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limite, offset);

    const { total } = getDb()
      .prepare(`SELECT COUNT(*) as total FROM agendamentos a ${where}`)
      .get(...params);

    return { agendamentos, total, pagina, limite };
  },

  /**
   * Cria um novo agendamento.
   * @param {{ usuario_id, titulo, descricao, data_hora }} dados
   */
  criar({ usuario_id, titulo, descricao, data_hora }) {
    const resultado = getDb()
      .prepare(`
        INSERT INTO agendamentos (usuario_id, titulo, descricao, data_hora)
        VALUES (?, ?, ?, ?)
      `)
      .run(usuario_id, titulo, descricao || null, data_hora);

    return this.buscarPorId(resultado.lastInsertRowid);
  },

  /**
   * Atualiza campos de um agendamento.
   * @param {number} id
   * @param {{ titulo, descricao, data_hora, status }} dados
   */
  atualizar(id, { titulo, descricao, data_hora, status }) {
    const campos = [];
    const params = [];

    if (titulo    !== undefined) { campos.push('titulo = ?');    params.push(titulo); }
    if (descricao !== undefined) { campos.push('descricao = ?'); params.push(descricao); }
    if (data_hora !== undefined) { campos.push('data_hora = ?'); params.push(data_hora); }
    if (status    !== undefined) { campos.push('status = ?');    params.push(status); }

    if (campos.length === 0) return this.buscarPorId(id);

    params.push(id);
    getDb()
      .prepare(`UPDATE agendamentos SET ${campos.join(', ')} WHERE id = ?`)
      .run(...params);

    return this.buscarPorId(id);
  },

  /**
   * Cancelamento suave: apenas muda o status para 'cancelado'.
   * @param {number} id
   */
  cancelar(id) {
    getDb()
      .prepare("UPDATE agendamentos SET status = 'cancelado' WHERE id = ?")
      .run(id);

    return this.buscarPorId(id);
  },

  /**
   * Busca agendamentos pendentes de lembrete na janela de 23h–25h no futuro.
   * Usado pelo scheduler de lembretes.
   */
  buscarParaLembrete() {
    const agora    = new Date();
    const inicio   = new Date(agora.getTime() + 23 * 60 * 60 * 1000); // agora + 23h
    const fim      = new Date(agora.getTime() + 25 * 60 * 60 * 1000); // agora + 25h

    const fmtISO = (d) => d.toISOString().replace('T', ' ').slice(0, 19);

    return getDb()
      .prepare(`
        SELECT a.*, u.nome AS usuario_nome, u.email AS usuario_email
        FROM agendamentos a
        LEFT JOIN usuarios u ON a.usuario_id = u.id
        WHERE a.data_hora BETWEEN ? AND ?
          AND a.lembrete_enviado = 0
          AND a.status != 'cancelado'
      `)
      .all(fmtISO(inicio), fmtISO(fim));
  },

  /**
   * Marca o campo lembrete_enviado = 1 para um agendamento.
   * @param {number} id
   */
  marcarLembreteEnviado(id) {
    getDb()
      .prepare('UPDATE agendamentos SET lembrete_enviado = 1 WHERE id = ?')
      .run(id);
  },

  /**
   * Retorna totais por status e agrupados por dia (para o relatório admin).
   */
  relatorio() {
    const porStatus = getDb()
      .prepare(`
        SELECT status, COUNT(*) AS total
        FROM agendamentos
        GROUP BY status
      `)
      .all();

    const porDia = getDb()
      .prepare(`
        SELECT DATE(data_hora) AS dia, COUNT(*) AS total, status
        FROM agendamentos
        GROUP BY dia, status
        ORDER BY dia DESC
        LIMIT 30
      `)
      .all();

    return { porStatus, porDia };
  },
};

module.exports = Agendamento;
