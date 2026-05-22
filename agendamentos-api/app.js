// app.js
// Ponto de entrada principal do servidor.
// Carrega variáveis de ambiente, configura o Express e inicia o servidor.

require('dotenv').config(); // Carrega o .env antes de qualquer outro módulo

const express  = require('express');
const cors     = require('cors');
const helmet   = require('helmet');
const morgan   = require('morgan');

// Rotas
const authRoutes         = require('./src/routes/auth');
const agendamentosRoutes = require('./src/routes/agendamentos');
const adminRoutes        = require('./src/routes/admin');
const contatoRoutes      = require('./src/routes/contato'); // Rota pública do site

// Middleware de erro global
const errorHandler = require('./src/middleware/errorHandler');

// Serviços
const { verificarConexao }  = require('./src/services/emailService');
const { iniciarScheduler }  = require('./src/services/schedulerService');

// Inicializa o banco de dados (cria tabelas e admin padrão se necessário)
require('./src/models/db').getDb();

// ─── Configuração do Express ─────────────────────────────────────────────────
const app = express();

// Segurança: cabeçalhos HTTP seguros
app.use(helmet());

// CORS: permite todas as origens em dev; em produção configure as origens permitidas
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Log de requisições HTTP no formato 'dev' (colorido no terminal)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Parse de JSON no body das requisições (limite de 10mb)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Rota de health check ────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API funcionando corretamente.',
    data: {
      versao: '1.0.0',
      ambiente: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
    },
  });
});

// ─── Rotas da API ────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/agendamentos', agendamentosRoutes);
app.use('/api/admin',        adminRoutes);
app.use('/api/contato',      contatoRoutes); // Formulário público do site

// ─── Rota 404 (deve vir antes do errorHandler) ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Rota não encontrada: ${req.method} ${req.path}`,
    data: null,
  });
});

// ─── Middleware global de erros ──────────────────────────────────────────────
app.use(errorHandler);

// ─── Inicialização do servidor ───────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '3000', 10);

app.listen(PORT, async () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║       🦷 API de Agendamentos — Online        ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  Servidor:  http://localhost:${PORT}             ║`);
  console.log(`║  Ambiente:  ${(process.env.NODE_ENV || 'development').padEnd(33)}║`);
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║  Rotas disponíveis:                          ║');
  console.log('║  POST   /api/auth/register                   ║');
  console.log('║  POST   /api/auth/login                      ║');
  console.log('║  POST   /api/auth/refresh                    ║');
  console.log('║  GET    /api/agendamentos                    ║');
  console.log('║  POST   /api/agendamentos                    ║');
  console.log('║  GET    /api/agendamentos/:id                ║');
  console.log('║  PUT    /api/agendamentos/:id                ║');
  console.log('║  DELETE /api/agendamentos/:id                ║');
  console.log('║  GET    /api/admin/agendamentos              ║');
  console.log('║  GET    /api/admin/usuarios                  ║');
  console.log('║  PUT    /api/admin/agendamentos/:id          ║');
  console.log('║  GET    /api/admin/relatorio                 ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');

  // Verifica conexão com SMTP (não bloqueia o servidor se falhar)
  await verificarConexao();

  // Inicia o scheduler de lembretes (cron a cada hora)
  iniciarScheduler();
});

// ─── Tratamento de erros não capturados ─────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('❌ Exceção não capturada:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('❌ Promise rejeitada não tratada:', reason);
  process.exit(1);
});

module.exports = app;
