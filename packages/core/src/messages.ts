/**
 * Textos das mensagens. Tom de cuidado, não de controle (PDF, VPC segmento B).
 * Formatação no estilo do mensageiro: *negrito*, _itálico_.
 */
import { EMERGENCY, REMINDER_TYPES } from './catalog';
import type { Account, Contact, Reminder } from './types';

export type QuickReplyAction =
  // pessoa cuidada
  | 'aceito'
  | 'nao-quero'
  | 'estou-bem'
  | 'ajuda'
  | 'lembrete-ok'
  // rede de apoio
  | 'consegui-falar'
  | 'vou-ligar'
  | 'nao-consigo'
  | 'tudo-bem'
  | 'precisou-ajuda';

export interface QuickReply {
  action: QuickReplyAction;
  label: string;
}

export const BUTTONS: Record<QuickReplyAction, string> = {
  aceito: '👍 Aceito',
  'nao-quero': 'Agora não',
  'estou-bem': '😊 Estou bem',
  ajuda: '🆘 Preciso de ajuda',
  'lembrete-ok': '✅ Ok',
  'consegui-falar': '✅ Consegui falar',
  'vou-ligar': '📞 Vou ligar',
  'nao-consigo': '❌ Não consigo',
  'tudo-bem': '✅ Está tudo bem',
  'precisou-ajuda': '🚑 Precisou de ajuda',
};

export const btn = (...actions: QuickReplyAction[]): QuickReply[] => actions.map((action) => ({ action, label: BUTTONS[action] }));

const first = (nome: string) => nome.trim().split(/\s+/)[0] ?? nome;
export const nomeDe = (acc: Account) => acc.pessoa.apelido || first(acc.pessoa.nome);

export function hhmm(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function saudacao(t: number): string {
  const h = new Date(t).getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

// ------------------------------------------------------------- pessoa cuidada

export function inviteMessage(acc: Account): string {
  return (
    `👋 Olá, ${nomeDe(acc)}! Aqui é o *Eu Cuido*, um serviço de cuidado pelo WhatsApp.\n` +
    `${first(acc.responsavel.nome)} cadastrou você para receber um "está tudo bem?" de vez em quando. Se um dia você não responder, avisamos quem você escolheu: ` +
    `${acc.rede.map((c) => first(c.nome)).join(', ')}.\n\n` +
    `Você pode parar quando quiser, é só escrever *PARAR*. Só confie em mensagens deste número. Aceita?`
  );
}

export function inviteAcceptedReply(acc: Account): string {
  const freq = acc.checkin.frequencia === 'atencao' ? 'só quando for preciso' : `às ${acc.checkin.horarios.join(' e às ')}`;
  return `Que bom, ${nomeDe(acc)}! ❤️ Vou passar aqui ${freq}. Para responder é só tocar em um botão. Se precisar de ajuda a qualquer hora, escreva *AJUDA*.`;
}

export function inviteDeclinedReply(): string {
  return 'Tudo bem, sem problema. Não vou enviar mensagens. Se mudar de ideia, escreva *ACEITO*. ❤️';
}

const CHECKIN_VARIANTS = [
  (s: string, n: string) => `${s}, ${n}! Passando para saber: está tudo bem por aí?`,
  (s: string, n: string) => `${s}, ${n}! Como você está hoje? 🌼`,
  (_s: string, n: string) => `Oi, ${n}! Só um toque para saber se está tudo certo. ❤️`,
  (s: string, n: string) => `${s}, ${n}! Tudo tranquilo por aí?`,
];

/** Varia o texto para evitar mensagem repetitiva (PDF, jornada etapa 5). */
export function checkinMessage(acc: Account, at: number, sobDemanda = false): string {
  if (sobDemanda) return `👋 Oi, ${nomeDe(acc)}! ${first(acc.responsavel.nome)} pediu para saber se está tudo bem com você. Pode responder?`;
  const d = new Date(at);
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86_400_000);
  const v = CHECKIN_VARIANTS[(dayOfYear + d.getHours()) % CHECKIN_VARIANTS.length];
  return v(saudacao(at), nomeDe(acc));
}

export function checkinReminderMessage(acc: Account): string {
  return `🔔 ${nomeDe(acc)}, ainda não vi sua resposta. Está tudo bem? É só tocar em um botão. 🙂`;
}

export const AUDIO_REMINDER_SECONDS = 9;

export function wellReply(acc: Account): string {
  return `Que bom, ${nomeDe(acc)}! Obrigado por responder. Tenha um ótimo dia. ☀️`;
}

export function wellLateReply(acc: Account): string {
  return `Que alívio, ${nomeDe(acc)}! ❤️ Avisei sua família que está tudo bem.`;
}

export function helpReplyToPerson(acc: Account): string {
  return (
    `Avisei agora ${acc.rede.map((c) => first(c.nome)).join(', ')}. Alguém vai falar com você.\n` +
    `Se for urgente, ligue *${EMERGENCY.samu}* (SAMU) ou *${EMERGENCY.bombeiros}* (Bombeiros). ❤️`
  );
}

export function optOutReply(): string {
  return 'Pronto, parei de enviar mensagens e avisei sua família. Se quiser voltar, escreva *ACEITO*. ❤️';
}

export function menuReply(acc: Account): string {
  return `Oi, ${nomeDe(acc)}! Sou o assistente do *Eu Cuido*. Você pode escrever:\n• *estou bem* para responder o check-in\n• *AJUDA* para chamar sua família\n• *PARAR* para não receber mais mensagens`;
}

export function noOpenCheckinReply(acc: Account): string {
  return `Obrigado, ${nomeDe(acc)}! ❤️ Não tem nenhuma pergunta pendente agora.`;
}

export function reminderMessage(r: Reminder, acc: Account): string {
  const det = r.detalhe ? `\n_${r.detalhe}_` : '';
  const emoji = REMINDER_TYPES[r.tipo].emoji;
  if (r.tipo === 'medicamento') return `${emoji} ${nomeDe(acc)}, lembrete do remédio:\n*${r.titulo}*${det}`;
  if (r.tipo === 'consulta') return `${emoji} ${nomeDe(acc)}, lembrete de compromisso:\n*${r.titulo}*${det}`;
  return `${emoji} ${nomeDe(acc)}: *${r.titulo}*${det}`;
}

export function pauseNotice(acc: Account, fim: number, motivo: string): string {
  return `⏸️ ${nomeDe(acc)}, ${first(acc.responsavel.nome)} ativou o modo pausa (${motivo}) até ${new Date(fim).toLocaleDateString('pt-BR')}. Não vou mandar check-ins nesse período. Para pedir ajuda, escreva *AJUDA*.`;
}

export function pauseEndedNotice(acc: Account): string {
  return `▶️ ${nomeDe(acc)}, o modo pausa terminou. Volto a passar aqui nos horários combinados. ❤️`;
}

// ------------------------------------------------------------- rede de apoio

export function contactWelcome(acc: Account, c: Contact, ordem: number): string {
  const papel = ordem === 0 ? 'o *contato principal*' : `o contato nº ${ordem + 1}`;
  return `👋 Olá, ${first(c.nome)}! Você faz parte da rede de apoio de ${nomeDe(acc)} no *Eu Cuido* e é ${papel} do escalonamento. Só vamos te chamar se ela não responder ou pedir ajuda.`;
}

export function noResponseAlert(acc: Account, c: Contact, ctx: { checkinAt: number; ultimoContato?: number; anteriores: string[] }): string {
  const ult = ctx.ultimoContato ? `\nÚltima resposta dela: ${new Date(ctx.ultimoContato).toLocaleString('pt-BR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.` : '';
  const ant = ctx.anteriores.length ? `\nJá avisamos: ${ctx.anteriores.join(', ')}, sem confirmação.` : '';
  return (
    `⚠️ ${first(c.nome)}, ${nomeDe(acc)} não respondeu o check-in das ${hhmm(ctx.checkinAt)}, nem o lembrete.${ult}${ant}\n` +
    `Consegue falar com ela? 📞 ${acc.pessoa.telefone}`
  );
}

export function helpAlert(acc: Account, c: Contact, at: number): string {
  return `🆘 ${first(c.nome)}, ${nomeDe(acc)} escreveu *AJUDA* às ${hhmm(at)}.\nLigue assim que puder: 📞 ${acc.pessoa.telefone}`;
}

export function willCallReply(c: Contact, minutos: number): string {
  return `Obrigado, ${first(c.nome)}. Seguramos o próximo contato por ${minutos} min. Quando falar com ela, me conte:`;
}

export function finalOrientation(acc: Account, c: Contact): string {
  return (
    `🚨 ${first(c.nome)}, ninguém da rede conseguiu confirmar que ${nomeDe(acc)} está bem.\n` +
    `Se houver risco, ligue *${EMERGENCY.samu}* (SAMU) ou *${EMERGENCY.bombeiros}* (Bombeiros). O Eu Cuido *não aciona* emergência.\n` +
    `Endereço e chave reserva: combine com a família. Quando tiver notícia, toque abaixo para encerrar o alerta.`
  );
}

export function closedByPersonNotice(acc: Account, c: Contact): string {
  return `✅ ${first(c.nome)}, ${nomeDe(acc)} respondeu agora: *está tudo bem*. Alerta encerrado.`;
}

export function closedByContactNotice(acc: Account, c: Contact, quem: string, real: boolean): string {
  return real
    ? `🚑 ${first(c.nome)}, ${quem} informou que ${nomeDe(acc)} *precisou de ajuda* e está cuidando da situação. Alerta encerrado.`
    : `✅ ${first(c.nome)}, ${quem} falou com ${nomeDe(acc)}: *está tudo bem*. Alerta encerrado.`;
}

export function closedThanksReply(c: Contact, real: boolean): string {
  return real ? `Obrigado, ${first(c.nome)}. Registramos o incidente como real e avisamos a rede. Força! ❤️` : `Obrigado, ${first(c.nome)}! Registramos e avisamos a rede. ❤️`;
}

export function escalateNextReply(c: Contact, proximo?: Contact): string {
  return proximo ? `Entendido, ${first(c.nome)}. Estou chamando ${first(proximo.nome)} agora.` : `Entendido, ${first(c.nome)}. Ninguém mais na rede; enviando a orientação final.`;
}

export function optOutNotice(acc: Account): string {
  return `ℹ️ ${nomeDe(acc)} escreveu *PARAR* e não vai mais receber check-ins. Vale conversar com ela; o convite pode ser reenviado pelo site.`;
}

export function inviteDeclinedNotice(acc: Account): string {
  return `ℹ️ ${nomeDe(acc)} preferiu não ativar o Eu Cuido agora. Dica: converse com ela ("não é vigilância, é cuidado") e deixe que escolha o horário e quem é avisado.`;
}

export function falseAlarmSuggestion(acc: Account): string {
  return `💡 Tivemos *dois alarmes falsos seguidos* com ${nomeDe(acc)}. Que tal aumentar a tolerância (hoje ${acc.checkin.toleranciaMin} min) ou mudar o horário do check-in (${acc.checkin.horarios.join(' e ') || 'só em atenção'})? Ajuste no site.`;
}
