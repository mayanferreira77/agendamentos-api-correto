// src/controllers/adminController.js
// Controller do painel admin.
// Todas as funções aqui exigem role='admin' (verificado no middleware de rota).

const Agendamento = require('../models/Agendamento');
const Usuario = require('../models/Usuario');

/**
 * GET /api/admin/agendamentos
 * Lista TODOS os agendamentos com filtros e paginação.
 * Query params: status, data_inicio, data_fim, pagina, limite
 */
async function listarAgendamentos(req, res, next) {
  try {
    const { status, data_inicio, data_fim, pagina, limite } = req.query;

    const resultado = Agendamento.listarTodos({
      status,
      data_inicio,
      data_fim,
      pagina: parseInt(pagina || '1', 10),
      limite: Math.min(parseInt(limite || '20', 10), 100),
    });

    res.json({
      success: true,
      message: 'Agendamentos listados com sucesso.',
      data: resultado,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/usuarios
 * Lista todos os usuários cadastrados.
 * Query params: pagina, limite
 */
async function listarUsuarios(req, res, next) {
  try {
    const { pagina, limite } = req.query;

    const resultado = Usuario.listarTodos({
      pagina: parseInt(pagina || '1', 10),
      limite: Math.min(parseInt(limite || '20', 10), 100),
    });

    res.json({
      success: true,
      message: 'Usuários listados com sucesso.',
      data: resultado,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/agendamentos/:id
 * Atualiza qualquer agendamento (sem restrição de dono).
 * Admin pode alterar: titulo, descricao, data_hora, status.
 */
async function atualizarAgendamento(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const agendamento = Agendamento.buscarPorId(id);

    if (!agendamento) {
      return res.status(404).json({
        success: false,
        message: 'Agendamento não encontrado.',
        data: null,
      });
    }

    const { titulo, descricao, data_hora, status } = req.body;

    // Valida o valor de status se fornecido
    const statusValidos = ['pendente', 'confirmado', 'cancelado'];
    if (status && !statusValidos.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status inválido. Use: ${statusValidos.join(', ')}.`,
        data: null,
      });
    }

    const atualizado = Agendamento.atualizar(id, { titulo, descricao, data_hora, status });

    res.json({
      success: true,
      message: 'Agendamento atualizado pelo admin com sucesso.',
      data: atualizado,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/relatorio
 * Retorna um relatório consolidado:
 *   - total de agendamentos por status (pendente, confirmado, cancelado)
 *   - total de agendamentos por dia (últimos 30 dias)
 */
async function relatorio(req, res, next) {
  try {
    const dados = Agendamento.relatorio();

    res.json({
      success: true,
      message: 'Relatório gerado com sucesso.',
      data: {
        gerado_em: new Date().toISOString(),
        ...dados,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listarAgendamentos, listarUsuarios, atualizarAgendamento, relatorio };
