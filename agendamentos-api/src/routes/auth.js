// src/routes/auth.js
// Rotas de autenticação: registro, login e refresh de token.

const express = require('express');
const { body } = require('express-validator');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const jwtConfig = require('../../config/jwt');

const router = express.Router();

// ─── Helper de validação ────────────────────────────────────────────────────
function validar(req, res) {
  const erros = validationResult(req);
  if (!erros.isEmpty()) {
    res.status(400).json({
      success: false,
      message: 'Dados inválidos.',
      data: erros.array().map((e) => ({ campo: e.path, mensagem: e.msg })),
    });
    return false;
  }
  return true;
}

// ─── Helper: gerar par de tokens ────────────────────────────────────────────
function gerarTokens(usuario) {
  const payload = { id: usuario.id, email: usuario.email, role: usuario.role };

  const accessToken = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: jwtConfig.expiresIn,
  });

  const refreshToken = jwt.sign({ id: usuario.id }, jwtConfig.refreshSecret, {
    expiresIn: jwtConfig.refreshExpiresIn,
  });

  return { accessToken, refreshToken };
}

// ────────────────────────────────────────────────────────────────────────────
// POST /api/auth/register
// Cadastra um novo usuário com role 'user'.
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/register',
  [
    body('nome')
      .trim()
      .notEmpty().withMessage('O nome é obrigatório.')
      .isLength({ min: 2, max: 100 }).withMessage('O nome deve ter entre 2 e 100 caracteres.'),
    body('email')
      .trim()
      .notEmpty().withMessage('O e-mail é obrigatório.')
      .isEmail().withMessage('E-mail inválido.')
      .normalizeEmail(),
    body('senha')
      .notEmpty().withMessage('A senha é obrigatória.')
      .isLength({ min: 6 }).withMessage('A senha deve ter no mínimo 6 caracteres.'),
  ],
  async (req, res, next) => {
    try {
      if (!validar(req, res)) return;

      const { nome, email, senha } = req.body;

      // Verifica se o e-mail já está cadastrado
      const existente = Usuario.buscarPorEmail(email);
      if (existente) {
        return res.status(409).json({
          success: false,
          message: 'Este e-mail já está cadastrado.',
          data: null,
        });
      }

      // Hash da senha com bcrypt (custo 12)
      const senha_hash = await bcrypt.hash(senha, 12);

      const usuario = Usuario.criar({ nome, email, senha_hash });
      const { accessToken, refreshToken } = gerarTokens(usuario);

      res.status(201).json({
        success: true,
        message: 'Usuário cadastrado com sucesso.',
        data: { usuario, accessToken, refreshToken },
      });
    } catch (err) {
      next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Autentica o usuário e retorna o JWT (expira em 8h) + refresh token.
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/login',
  [
    body('email')
      .trim()
      .notEmpty().withMessage('O e-mail é obrigatório.')
      .isEmail().withMessage('E-mail inválido.')
      .normalizeEmail(),
    body('senha')
      .notEmpty().withMessage('A senha é obrigatória.'),
  ],
  async (req, res, next) => {
    try {
      if (!validar(req, res)) return;

      const { email, senha } = req.body;

      // Busca o usuário pelo e-mail (inclui senha_hash)
      const usuario = Usuario.buscarPorEmail(email);
      if (!usuario) {
        // Mensagem genérica para não revelar se o e-mail existe
        return res.status(401).json({
          success: false,
          message: 'E-mail ou senha incorretos.',
          data: null,
        });
      }

      // Compara a senha com o hash armazenado
      const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);
      if (!senhaCorreta) {
        return res.status(401).json({
          success: false,
          message: 'E-mail ou senha incorretos.',
          data: null,
        });
      }

      const { accessToken, refreshToken } = gerarTokens(usuario);

      // Retorna sem expor o senha_hash
      const { senha_hash, ...usuarioSemSenha } = usuario;

      res.json({
        success: true,
        message: 'Login realizado com sucesso.',
        data: { usuario: usuarioSemSenha, accessToken, refreshToken },
      });
    } catch (err) {
      next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────────────────────
// POST /api/auth/refresh
// Renova o access token usando um refresh token válido.
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/refresh',
  [
    body('refreshToken')
      .notEmpty().withMessage('O refreshToken é obrigatório.'),
  ],
  async (req, res, next) => {
    try {
      if (!validar(req, res)) return;

      const { refreshToken } = req.body;

      // Verifica e decodifica o refresh token
      let payload;
      try {
        payload = jwt.verify(refreshToken, jwtConfig.refreshSecret);
      } catch {
        return res.status(401).json({
          success: false,
          message: 'Refresh token inválido ou expirado. Faça login novamente.',
          data: null,
        });
      }

      // Busca o usuário para garantir que ainda existe
      const usuario = Usuario.buscarPorId(payload.id);
      if (!usuario) {
        return res.status(401).json({
          success: false,
          message: 'Usuário não encontrado.',
          data: null,
        });
      }

      const { accessToken, refreshToken: novoRefreshToken } = gerarTokens(usuario);

      res.json({
        success: true,
        message: 'Token renovado com sucesso.',
        data: { accessToken, refreshToken: novoRefreshToken },
      });
    } catch (err) {
      next(err);
    }
  },
);

module.exports = router;
