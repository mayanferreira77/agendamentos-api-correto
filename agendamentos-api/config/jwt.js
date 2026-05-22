// config/jwt.js
// Configurações dos tokens JWT (acesso e refresh)

module.exports = {
  // Segredo principal para assinar tokens de acesso
  secret: process.env.JWT_SECRET || 'fallback_secret_nao_use_em_producao',

  // Tempo de expiração do token de acesso (padrão: 8 horas)
  expiresIn: process.env.JWT_EXPIRES_IN || '8h',

  // Segredo separado para refresh tokens (mais seguro)
  refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_nao_use_em_producao',

  // Refresh token dura mais tempo (padrão: 7 dias)
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
};
