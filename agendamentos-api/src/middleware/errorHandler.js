// src/middleware/errorHandler.js
// Middleware global de tratamento de erros.
// Captura todos os erros lançados em rotas e controllers.

/**
 * Middleware de erro do Express (4 parâmetros obrigatórios).
 * Retorna sempre JSON padronizado: { success, message, data }.
 */
function errorHandler(err, req, res, next) {
  // Log do erro no servidor (em produção, use um logger como Winston)
  console.error(`[ERRO] ${req.method} ${req.path}:`, err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Erros de validação do express-validator (lançados manualmente com status 400)
  if (err.status === 400 && err.errors) {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos.',
      data: err.errors,
    });
  }

  // Erro de constraint único do SQLite (e-mail duplicado, etc.)
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      success: false,
      message: 'Já existe um registro com esses dados. Verifique o e-mail informado.',
      data: null,
    });
  }

  // Erro genérico de banco de dados SQLite
  if (err.code && err.code.startsWith('SQLITE_')) {
    return res.status(500).json({
      success: false,
      message: 'Erro interno no banco de dados.',
      data: null,
    });
  }

  // Erro com status HTTP definido explicitamente
  if (err.status && err.status < 500) {
    return res.status(err.status).json({
      success: false,
      message: err.message || 'Requisição inválida.',
      data: null,
    });
  }

  // Erro interno genérico (500)
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Erro interno do servidor.'
      : err.message,
    data: null,
  });
}

module.exports = errorHandler;
