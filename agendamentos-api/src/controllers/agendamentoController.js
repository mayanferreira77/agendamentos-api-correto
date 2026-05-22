// src/controllers/agendamentoController.js
// Controller de agendamentos: lida com a lógica de negócio de cada rota.
// Usa async/await + try/catch em todas as funções.

const { validationResult } = require('express-validator');
const Agendamento = require('../models/Agendamento');
const Usuario = require('../models/Usuario');
const { enviarConfirmacao, enviarCancelamento } = require('../services/emailService');

/**
 * Helper: extrai erros do express-validator e lança um erro 400 padronizado.
 */
function validar(req) {
  const erros = validationResult(req);
  if (!erros.isEmpty()) {
    const err = new Error('Dados inválidos.');
    err.status = 400;
    err.errors = erros.array().map((e) => ({ campo: e.path, mensagem: e.msg }));
    throw err;
  }
}

/**
 * POST /api/agendamentos
 * Cria um novo agendamento para o usuário autenticado.
 */
async function criar(req, res, next) {
  try {
    validar(req);

    const { titulo, descricao, data_hora } = req.body;

    // Cria o agendamento vinculado ao usuário logado
    const agendamento = Agendamento.criar({
      usuario_id: req.user.id,
      titulo,
      descricao,
      data_hora,
    });

    // Envia e-mail de confirmação em segundo plano (não bloqueia a resposta)
    enviarConfirmacao(req.user, agendamento).catch((err) =>
      console.error('[EMAIL] Falha ao enviar confirmação:', err.message),
    );

    res.status(201).json({
      success: true,
      message: 'Agendamento criado com sucesso.',
      data: agendamento,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/agendamentos
 * Lista os agendamentos do usuário autenticado com filtros opcionais.
 * Query params: status, data_inicio, data_fim, pagina, limite
 */
async function listar(req, res, next) {
  try {
    const { status, data_inicio, data_fim, pagina, limite } = req.query;

    const resultado = Agendamento.listarPorUsuario(req.user.id, {
      status,
      data_inicio,
      data_fim,
      pagina: parseInt(pagina || '1', 10),
      limite: Math.min(parseInt(limite || '20', 10), 100), // máximo 100 por página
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
 * GET /api/agendamentos/:id
 * Busca um agendamento por ID (apenas os do próprio usuário).
 */
async function buscarPorId(req, res, next) {
  try {
    const agendamento = Agendamento.buscarPorId(parseInt(req.params.id, 10));

    if (!agendamento) {
      return res.status(404).json({
        success: false,
        message: 'Agendamento não encontrado.',
        data: null,
      });
    }

    // Usuários normais só podem ver seus próprios agendamentos
    if (agendamento.usuario_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado.',
        data: null,
      });
    }

    res.json({ success: true, message: 'Agendamento encontrado.', data: agendamento });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/agendamentos/:id
 * Atualiza um agendamento (apenas os do próprio usuário, e somente se não cancelado).
 */
async function atualizar(req, res, next) {
  try {
    validar(req);

    const id = parseInt(req.params.id, 10);
    const agendamento = Agendamento.buscarPorId(id);

    if (!agendamento) {
      return res.status(404).json({ success: false, message: 'Agendamento não encontrado.', data: null });
    }

    // Usuário normal só pode editar seus próprios agendamentos
    if (agendamento.usuario_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Acesso negado.', data: null });
    }

    // Agendamentos cancelados não podem ser editados
    if (agendamento.status === 'cancelado') {
      return res.status(400).json({
        success: false,
        message: 'Agendamentos cancelados não podem ser editados.',
        data: null,
      });
    }

    const { titulo, descricao, data_hora, status } = req.body;
    const atualizado = Agendamento.atualizar(id, { titulo, descricao, data_hora, status });

    res.json({ success: true, message: 'Agendamento atualizado com sucesso.', data: atualizado });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/agendamentos/:id
 * Soft delete: muda o status para 'cancelado'.
 */
async function cancelar(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const agendamento = Agendamento.buscarPorId(id);

    if (!agendamento) {
      return res.status(404).json({ success: false, message: 'Agendamento não encontrado.', data: null });
    }

    // Usuário normal só pode cancelar seus próprios agendamentos
    if (agendamento.usuario_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Acesso negado.', data: null });
    }

    if (agendamento.status === 'cancelado') {
      return res.status(400).json({ success: false, message: 'Agendamento já está cancelado.', data: null });
    }

    const cancelado = Agendamento.cancelar(id);

    // Busca dados do usuário para enviar o e-mail de cancelamento
    const usuario = Usuario.buscarPorId(agendamento.usuario_id);
    if (usuario) {
      enviarCancelamento(usuario, cancelado).catch((err) =>
        console.error('[EMAIL] Falha ao enviar cancelamento:', err.message),
      );
    }

    res.json({ success: true, message: 'Agendamento cancelado com sucesso.', data: cancelado });
  } catch (err) {
    next(err);
  }
}

module.exports = { criar, listar, buscarPorId, atualizar, cancelar };
