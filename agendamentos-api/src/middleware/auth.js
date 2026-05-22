// src/middleware/auth.js
// Middleware de autenticação JWT.
// Verifica o token Bearer no header Authorization, decodifica e injeta req.user.

const jwt = require('jsonwebtoken');
const jwtConfig = require('../../config/jwt');
const Usuario = require('../models/Usuario');

/**
 * Middleware: verifica se o usuário está autenticado via JWT.
 * Injeta req.user com os dados do usuário autenticado.
 */
async function autenticar(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    // Verifica se o header Authorization está presente e no formato correto
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token de autenticação não fornecido.',
        data: null,
      });
    }

    const token = authHeader.split(' ')[1];

    // Verifica e decodifica o token
    let payload;
    try {
      payload = jwt.verify(token, jwtConfig.secret);
    } catch (err) {
      const mensagem = err.name === 'TokenExpiredError'
        ? 'Token expirado. Faça login novamente.'
        : 'Token inválido.';

      return res.status(401).json({ success: false, message: mensagem, data: null });
    }

    // Busca o usuário no banco (garante que ainda existe e é ativo)
    const usuario = Usuario.buscarPorId(payload.id);
    if (!usuario) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não encontrado.',
        data: null,
      });
    }

    // Injeta os dados do usuário na requisição
    req.user = usuario;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Middleware: verifica se o usuário autenticado possui role 'admin'.
 * Deve ser usado APÓS o middleware `autenticar`.
 */
function checkAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Acesso negado. Apenas administradores podem acessar este recurso.',
      data: null,
    });
  }
  next();
}

module.exports = { autenticar, checkAdmin };
