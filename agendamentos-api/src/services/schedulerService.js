// src/services/schedulerService.js
// Serviço de tarefas agendadas com node-cron.
// Executa a cada hora para enviar lembretes de agendamentos próximos.

const cron = require('node-cron');
const Agendamento = require('../models/Agendamento');
const { enviarLembrete } = require('./emailService');

/**
 * Inicia o scheduler de lembretes.
 * Tarefa: a cada hora cheia, busca agendamentos com data entre 23h e 25h no futuro
 * que ainda não tiveram lembrete enviado e dispara o e-mail para cada um.
 */
function iniciarScheduler() {
  // Cron expression: minuto 0 de cada hora ('0 * * * *')
  cron.schedule('0 * * * *', async () => {
    console.log(`[SCHEDULER] ${new Date().toISOString()} — Verificando lembretes pendentes...`);

    try {
      const agendamentos = Agendamento.buscarParaLembrete();

      if (agendamentos.length === 0) {
        console.log('[SCHEDULER] Nenhum lembrete pendente encontrado.');
        return;
      }

      console.log(`[SCHEDULER] ${agendamentos.length} lembrete(s) para enviar.`);

      for (const agendamento of agendamentos) {
        try {
          // Envia o e-mail de lembrete para o usuário
          await enviarLembrete(
            { nome: agendamento.usuario_nome, email: agendamento.usuario_email },
            agendamento,
          );

          // Marca o lembrete como enviado para não duplicar
          Agendamento.marcarLembreteEnviado(agendamento.id);

          console.log(`[SCHEDULER] ✅ Lembrete enviado para ${agendamento.usuario_email} — Agendamento #${agendamento.id}`);
        } catch (emailErr) {
          // Falha em um e-mail não deve parar os demais
          console.error(`[SCHEDULER] ❌ Falha ao enviar lembrete para agendamento #${agendamento.id}:`, emailErr.message);
        }
      }
    } catch (err) {
      console.error('[SCHEDULER] ❌ Erro ao processar lembretes:', err.message);
    }
  });

  console.log('✅ Scheduler de lembretes iniciado (executa a cada hora).');
}

module.exports = { iniciarScheduler };
