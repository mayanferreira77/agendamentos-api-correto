// src/services/emailService.js
// Serviço de envio de e-mails via Nodemailer.
// Contém templates HTML para confirmação, cancelamento e lembrete.

const nodemailer = require('nodemailer');
const emailConfig = require('../../config/email');

// Cria o transportador SMTP (reutilizado em toda a aplicação)
const transporter = nodemailer.createTransport({
  host:   emailConfig.host,
  port:   emailConfig.port,
  secure: emailConfig.secure,
  auth:   emailConfig.auth,
});

/**
 * Formata uma data ISO para exibição amigável em português.
 * Ex: "21 de maio de 2025 às 14:30"
 */
function formatarData(dataISO) {
  const data = new Date(dataISO);
  return data.toLocaleString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  });
}

/**
 * Layout base HTML para todos os e-mails.
 */
function templateBase(titulo, conteudo) {
  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${titulo}</title>
      <style>
        body { margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background: #f0f4f8; }
        .wrapper { max-width: 580px; margin: 32px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
        .header { background: linear-gradient(135deg, #0ea5e9, #0d9488); padding: 36px 32px; text-align: center; }
        .header h1 { margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; }
        .header p  { margin: 6px 0 0; color: rgba(255,255,255,0.85); font-size: 14px; }
        .body   { padding: 32px; }
        .body p { color: #374151; font-size: 15px; line-height: 1.7; margin: 0 0 16px; }
        .card   { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px 24px; margin: 20px 0; }
        .card .label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 4px; }
        .card .value { font-size: 15px; color: #1e293b; font-weight: 600; margin: 0 0 14px; }
        .card .value:last-child { margin-bottom: 0; }
        .badge  { display: inline-block; padding: 4px 12px; border-radius: 100px; font-size: 13px; font-weight: 600; }
        .badge-pendente   { background: #fef9c3; color: #854d0e; }
        .badge-confirmado { background: #dcfce7; color: #166534; }
        .badge-cancelado  { background: #fee2e2; color: #991b1b; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center; }
        .footer p { margin: 0; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        ${conteudo}
        <div class="footer">
          <p>Você está recebendo este e-mail porque tem um agendamento em nosso sistema.</p>
          <p style="margin-top:6px">© ${new Date().getFullYear()} Sistema de Agendamentos</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Envia e-mail de confirmação de agendamento criado.
 * @param {{ nome, email }} usuario
 * @param {{ id, titulo, descricao, data_hora, status }} agendamento
 */
async function enviarConfirmacao(usuario, agendamento) {
  const conteudo = `
    <div class="header">
      <h1>✅ Agendamento Confirmado!</h1>
      <p>Seu agendamento foi registrado com sucesso.</p>
    </div>
    <div class="body">
      <p>Olá, <strong>${usuario.nome}</strong>!</p>
      <p>Seu agendamento foi criado e está aguardando confirmação. Veja os detalhes abaixo:</p>
      <div class="card">
        <p class="label">Título</p>
        <p class="value">${agendamento.titulo}</p>
        ${agendamento.descricao ? `<p class="label">Descrição</p><p class="value">${agendamento.descricao}</p>` : ''}
        <p class="label">Data e Hora</p>
        <p class="value">📅 ${formatarData(agendamento.data_hora)}</p>
        <p class="label">Status</p>
        <p class="value"><span class="badge badge-${agendamento.status}">${agendamento.status.toUpperCase()}</span></p>
        <p class="label">Número do Agendamento</p>
        <p class="value">#${String(agendamento.id).padStart(6, '0')}</p>
      </div>
      <p>Você receberá um lembrete 24 horas antes do seu agendamento.</p>
      <p>Qualquer dúvida, entre em contato conosco. Até logo! 😊</p>
    </div>
  `;

  return transporter.sendMail({
    from:    emailConfig.from,
    to:      usuario.email,
    subject: `✅ Agendamento #${String(agendamento.id).padStart(6, '0')} confirmado`,
    html:    templateBase('Agendamento Confirmado', conteudo),
  });
}

/**
 * Envia e-mail de notificação de cancelamento.
 * @param {{ nome, email }} usuario
 * @param {{ id, titulo, data_hora }} agendamento
 */
async function enviarCancelamento(usuario, agendamento) {
  const conteudo = `
    <div class="header" style="background: linear-gradient(135deg, #ef4444, #dc2626);">
      <h1>❌ Agendamento Cancelado</h1>
      <p>Seu agendamento foi cancelado.</p>
    </div>
    <div class="body">
      <p>Olá, <strong>${usuario.nome}</strong>.</p>
      <p>Informamos que o seu agendamento abaixo foi <strong>cancelado</strong>:</p>
      <div class="card">
        <p class="label">Título</p>
        <p class="value">${agendamento.titulo}</p>
        <p class="label">Data e Hora</p>
        <p class="value">📅 ${formatarData(agendamento.data_hora)}</p>
        <p class="label">Status</p>
        <p class="value"><span class="badge badge-cancelado">CANCELADO</span></p>
        <p class="label">Número do Agendamento</p>
        <p class="value">#${String(agendamento.id).padStart(6, '0')}</p>
      </div>
      <p>Se isso foi um erro ou se precisar reagendar, entre em contato conosco.</p>
    </div>
  `;

  return transporter.sendMail({
    from:    emailConfig.from,
    to:      usuario.email,
    subject: `❌ Agendamento #${String(agendamento.id).padStart(6, '0')} cancelado`,
    html:    templateBase('Agendamento Cancelado', conteudo),
  });
}

/**
 * Envia e-mail de lembrete 24h antes do agendamento.
 * @param {{ nome, email }} usuario
 * @param {{ id, titulo, descricao, data_hora }} agendamento
 */
async function enviarLembrete(usuario, agendamento) {
  const conteudo = `
    <div class="header" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
      <h1>🔔 Lembrete de Agendamento</h1>
      <p>Seu agendamento é amanhã!</p>
    </div>
    <div class="body">
      <p>Olá, <strong>${usuario.nome}</strong>!</p>
      <p>Este é um lembrete de que você tem um agendamento marcado para <strong>amanhã</strong>:</p>
      <div class="card">
        <p class="label">Título</p>
        <p class="value">${agendamento.titulo}</p>
        ${agendamento.descricao ? `<p class="label">Descrição</p><p class="value">${agendamento.descricao}</p>` : ''}
        <p class="label">Data e Hora</p>
        <p class="value">📅 ${formatarData(agendamento.data_hora)}</p>
        <p class="label">Número do Agendamento</p>
        <p class="value">#${String(agendamento.id).padStart(6, '0')}</p>
      </div>
      <p>Não se esqueça! Caso precise cancelar ou reagendar, entre em contato o quanto antes. 🙂</p>
    </div>
  `;

  return transporter.sendMail({
    from:    emailConfig.from,
    to:      usuario.email,
    subject: `🔔 Lembrete: agendamento amanhã — #${String(agendamento.id).padStart(6, '0')}`,
    html:    templateBase('Lembrete de Agendamento', conteudo),
  });
}

/**
 * Verifica se a conexão SMTP está funcionando.
 * Chamado na inicialização do servidor.
 */
async function verificarConexao() {
  try {
    await transporter.verify();
    console.log('✅ Servidor de e-mail conectado com sucesso.');
  } catch (err) {
    console.warn('⚠️  Servidor de e-mail indisponível:', err.message);
    console.warn('   Os e-mails não serão enviados. Configure as variáveis SMTP no .env');
  }
}

module.exports = { enviarConfirmacao, enviarCancelamento, enviarLembrete, verificarConexao };
