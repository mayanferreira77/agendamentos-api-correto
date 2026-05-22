// src/routes/admin.js
// Rotas do painel administrativo.
// Exigem autenticação JWT + role 'admin'.

const express = require('express');
const { autenticar, checkAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/adminController');

const router = express.Router();

// Todas as rotas admin exigem: estar autenticado E ter role 'admin'
router.use(autenticar, checkAdmin);

// ─── Rotas ──────────────────────────────────────────────────────────────────

// GET /api/admin/agendamentos — lista todos os agendamentos (com filtros e paginação)
router.get('/agendamentos', ctrl.listarAgendamentos);

// GET /api/admin/usuarios — lista todos os usuários cadastrados
router.get('/usuarios', ctrl.listarUsuarios);

// PUT /api/admin/agendamentos/:id — atualiza qualquer agendamento
router.put('/agendamentos/:id', ctrl.atualizarAgendamento);

// GET /api/admin/relatorio — relatório de totais por status e por dia
router.get('/relatorio', ctrl.relatorio);

module.exports = router;
