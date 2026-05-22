// src/routes/agendamentos.js
// Rotas de agendamentos — todas protegidas por JWT.

const express = require('express');
const { body } = require('express-validator');
const { autenticar } = require('../middleware/auth');
const ctrl = require('../controllers/agendamentoController');

const router = express.Router();

// Todas as rotas deste arquivo exigem autenticação JWT
router.use(autenticar);

// ─── Validações reutilizáveis ────────────────────────────────────────────────
const validarCriacao = [
  body('titulo')
    .trim()
    .notEmpty().withMessage('O título é obrigatório.')
    .isLength({ min: 2, max: 200 }).withMessage('O título deve ter entre 2 e 200 caracteres.'),
  body('descricao')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('A descrição deve ter no máximo 1000 caracteres.'),
  body('data_hora')
    .notEmpty().withMessage('A data e hora são obrigatórias.')
    .isISO8601().withMessage('Formato de data inválido. Use ISO 8601 (ex: 2025-06-15T14:30:00).')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('A data do agendamento deve ser no futuro.');
      }
      return true;
    }),
];

const validarAtualizacao = [
  body('titulo')
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 }).withMessage('O título deve ter entre 2 e 200 caracteres.'),
  body('descricao')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('A descrição deve ter no máximo 1000 caracteres.'),
  body('data_hora')
    .optional()
    .isISO8601().withMessage('Formato de data inválido. Use ISO 8601.')
    .custom((value) => {
      if (value && new Date(value) <= new Date()) {
        throw new Error('A data do agendamento deve ser no futuro.');
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['pendente', 'confirmado', 'cancelado'])
    .withMessage('Status inválido. Use: pendente, confirmado ou cancelado.'),
];

// ─── Rotas ──────────────────────────────────────────────────────────────────
router.post('/',     validarCriacao,    ctrl.criar);
router.get('/',                         ctrl.listar);
router.get('/:id',                      ctrl.buscarPorId);
router.put('/:id',   validarAtualizacao, ctrl.atualizar);
router.delete('/:id',                   ctrl.cancelar);

module.exports = router;
