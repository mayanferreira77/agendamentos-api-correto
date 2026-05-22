// config/email.js
// Configurações do servidor SMTP para envio de e-mails via Nodemailer

module.exports = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  // true para porta 465 (SSL), false para outras portas (TLS/STARTTLS)
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  // Endereço exibido no campo "De:" dos e-mails
  from: process.env.EMAIL_FROM || 'Sistema de Agendamentos <noreply@agendamentos.com>',
};
