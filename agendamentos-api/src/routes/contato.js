// src/routes/contato.js
// Rota PÚBLICA para receber o formulário de contato/agendamento do site.
// Não exige JWT — qualquer visitante do site pode enviar.

const express = require('express');
const { body } = require('express-validator');
const { validationResult } = require('express-validator');
const { getDb } = require('../models/db');
const { enviarConfirmacao } = require('../services/emailService');

const router = express.Router();

// ────────────────────────────────────────────────────────────────────────────
// POST /api/contato
// Recebe os dados do formulário do site e salva como agendamento.
// Envia e-mail de confirmação para o visitante e notificação para o admin.
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/',
  [
    body('nome')
      .trim()
      .notEmpty().withMessage('O nome é obrigatório.')
      .isLength({ min: 2, max: 100 }).withMessage('Nome deve ter entre 2 e 100 caracteres.'),
    body('telefone')
      .trim()
      .notEmpty().withMessage('O telefone é obrigatório.'),
    body('email')
      .optional({ checkFalsy: true })
      .trim()
      .isEmail().withMessage('E-mail inválido.')
      .normalizeEmail(),
    body('servico')
      .optional()
      .trim(),
    body('mensagem')
      .optional()
      .trim()
      .isLength({ max: 1000 }).withMessage('Mensagem deve ter no máximo 1000 caracteres.'),
  ],
  async (req, res, next) => {
    try {
      const erros = validationResult(req);
      if (!erros.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Dados inválidos.',
          data: erros.array().map((e) => ({ campo: e.path, mensagem: e.msg })),
        });
      }

      const { nome, telefone, email, servico, mensagem } = req.body;
      const db = getDb();

      // Monta o título e descrição a partir dos dados do formulário
      const titulo    = servico ? `Agendamento: ${servico}` : 'Solicitação de Agendamento';
      const descricao = [
        `Telefone: ${telefone}`,
        mensagem ? `Mensagem: ${mensagem}` : null,
      ].filter(Boolean).join('\n');

      // Data padrão: 7 dias a partir de agora (será confirmada depois pelo admin)
      const dataHora = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .replace('T', ' ')
        .slice(0, 19);

      // Salva o agendamento no banco (usuario_id = null pois é visitante)
      const resultado = db
        .prepare(`
          INSERT INTO agendamentos (usuario_id, titulo, descricao, data_hora, status)
          VALUES (NULL, ?, ?, ?, 'pendente')
        `)
        .run(titulo, descricao, dataHora);

      const agendamento = db
        .prepare('SELECT * FROM agendamentos WHERE id = ?')
        .get(resultado.lastInsertRowid);

      // Envia e-mail de confirmação para o visitante (se tiver e-mail)
      if (email) {
        enviarConfirmacao({ nome, email }, agendamento).catch((err) =>
          console.error('[EMAIL] Falha ao enviar confirmação:', err.message),
        );
      }

      // Envia notificação para o e-mail do admin
      const adminEmail = process.env.ADMIN_EMAIL;
      if (adminEmail) {
        const nodemailer = require('nodemailer');
        const emailConfig = require('../../config/email');
        const transporter = nodemailer.createTransport({
          host: emailConfig.host, port: emailConfig.port,
          secure: emailConfig.secure, auth: emailConfig.auth,
        });

        transporter.sendMail({
          from: emailConfig.from,
          to: adminEmail,
          subject: `📅 Nova solicitação de agendamento — ${nome}`,
          html: `
            <h2>Nova solicitação de agendamento no site</h2>
            <p><b>Nome:</b> ${nome}</p>
            <p><b>Telefone:</b> ${telefone}</p>
            <p><b>E-mail:</b> ${email || 'Não informado'}</p>
            <p><b>Serviço:</b> ${servico || 'Não informado'}</p>
            <p><b>Mensagem:</b> ${mensagem || 'Nenhuma'}</p>
            <p><b>ID do agendamento:</b> #${String(agendamento.id).padStart(6, '0')}</p>
          `,
        }).catch((err) => console.error('[EMAIL] Falha ao notificar admin:', err.message));
      }

      res.status(201).json({
        success: true,
        message: 'Solicitação recebida com sucesso! Entraremos em contato em breve.',
        data: { id: agendamento.id, nome, telefone, email, servico },
      });
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
