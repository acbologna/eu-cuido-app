/**
 * Motor de check-in e escalonamento (puro: sem UI, sem relógio real, sem rede).
 * Contrato: specs/002-simulador-whatsapp/contracts/engine-contract.md
 *
 * Fluxo-padrão (PDF, seção 03 "O desenho do escalonamento"):
 *  0. check-in no horário;
 *  1. sem resposta após a tolerância: lembrete gentil (texto ou áudio);
 *  2. sem resposta até `alertaAposMin`: alerta ao contato principal, com botões;
 *  3. sem confirmação do contato: próximo da rede, a cada `intervaloContatosMin`;
 *  4. ninguém confirma: orientação de emergência (192/193). O Eu Cuido não aciona emergência;
 *  fechamento: qualquer pessoa marca "Está tudo bem" ou "Precisou de ajuda" e o incidente é
 *  registrado como alarme falso ou real. Resposta tardia da pessoa cancela a escalada.
 */
import * as M from './messages';
import { btn, type QuickReply, type QuickReplyAction } from './messages';
import { planById } from './catalog';
import { toE164 } from './validation';
import type { Account, Contact, Pause, Reminder, Weekday } from './types';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
export const SUMMARY_TIME = '20:00';

export const PERSON_CHAT = 'pessoa';
/** Conversa com a pessoa de apoio quando ela não está na rede. */
export const RESPONSIBLE_CHAT = 'responsavel';

export interface ChatMessage {
  id: string;
  chatId: string;
  from: 'bot' | 'user';
  text: string;
  at: number;
  buttons?: QuickReply[];
  /** Lembrete em áudio: a UI mostra um player em vez do texto. */
  audioSeconds?: number;
  checkinId?: string;
  incidentId?: string;
  reminderOccId?: string;
  buttonsUsed?: boolean;
}

export type CheckinStatus = 'agendado' | 'aguardando' | 'respondido' | 'escalonado' | 'pulado-pausa' | 'sem-optin';

export interface CheckinOcc {
  id: string;
  scheduledAt: number;
  status: CheckinStatus;
  reminded: boolean;
  sobDemanda: boolean;
  respondedAt?: number;
  incidentId?: string;
}

export type IncidentOrigin = 'sem-resposta' | 'ajuda';
export type IncidentClass = 'falso' | 'real';

export interface Incident {
  id: string;
  origem: IncidentOrigin;
  checkinId?: string;
  abertoEm: number;
  /** Índice do próximo contato da rede a ser chamado. */
  proximoContato: number;
  contatosAlertados: string[];
  proximaEtapaEm: number | null;
  assumidoPor?: string;
  orientacaoFinalEm?: number;
  primeiraConfirmacaoHumanaEm?: number;
  status: 'aberto' | 'encerrado';
  classificacao?: IncidentClass;
  encerradoPor?: string;
  encerradoEm?: number;
}

export interface ReminderOcc {
  id: string;
  reminderId: string;
  at: number;
  ok: boolean;
}

export type OptInStatus = 'pendente' | 'aceito' | 'recusado' | 'parou';

export type LogType =
  | 'convite-enviado'
  | 'optin-aceito'
  | 'optin-recusado'
  | 'optout'
  | 'checkin-enviado'
  | 'checkin-pulado'
  | 'lembrete-checkin'
  | 'checkin-respondido'
  | 'resposta-tardia'
  | 'incidente-aberto'
  | 'contato-alertado'
  | 'contato-vai-ligar'
  | 'contato-nao-consegue'
  | 'orientacao-final'
  | 'incidente-encerrado'
  | 'pedido-ajuda'
  | 'lembrete-enviado'
  | 'lembrete-ok'
  | 'resumo-diario'
  | 'relatorio-semanal'
  | 'sugestao-ajuste'
  | 'pausa'
  | 'mensagem-livre';

export interface LogEntry {
  at: number;
  tipo: LogType;
  chatId: string;
  detalhe: string;
  incidentId?: string;
}

export interface SimState {
  account: Account;
  now: number;
  startedAt: number;
  lastScan: number;
  optIn: OptInStatus;
  messages: ChatMessage[];
  checkins: CheckinOcc[];
  incidents: Incident[];
  reminders: ReminderOcc[];
  log: LogEntry[];
  falsosSeguidos: number;
  ultimaRespostaEm?: number;
  pausaAtiva: boolean;
  seq: number;
}

// ------------------------------------------------------------------ agenda

function atTime(day: Date, h: string): number {
  const [hh, mm] = h.split(':').map(Number);
  const d = new Date(day);
  d.setHours(hh, mm, 0, 0);
  return d.getTime();
}

function eachDay(from: number, to: number, fn: (day: Date, wd: Weekday) => void) {
  const day = new Date(from);
  day.setHours(0, 0, 0, 0);
  while (day.getTime() <= to) {
    fn(new Date(day), day.getDay() as Weekday);
    day.setDate(day.getDate() + 1);
  }
}

/** Horários de check-in agendados em (from, to]. */
export function checkinTimesBetween(acc: Account, from: number, to: number): number[] {
  const c = acc.checkin;
  if (c.frequencia === 'atencao' || to <= from) return [];
  const horarios = c.horarios.slice(0, c.frequencia === '1x' ? 1 : 2);
  const out: number[] = [];
  eachDay(from, to, (day, wd) => {
    if (!c.dias.includes(wd)) return;
    for (const h of horarios) {
      const t = atTime(day, h);
      if (t > from && t <= to) out.push(t);
    }
  });
  return out.sort((a, b) => a - b);
}

export function reminderTimesBetween(reminders: Reminder[], from: number, to: number): { reminder: Reminder; at: number }[] {
  const out: { reminder: Reminder; at: number }[] = [];
  if (to <= from) return out;
  eachDay(from, to, (day, wd) => {
    for (const r of reminders) {
      if (!r.ativo || !r.dias.includes(wd)) continue;
      const t = atTime(day, r.horario);
      if (t > from && t <= to) out.push({ reminder: r, at: t });
    }
  });
  return out.sort((a, b) => a.at - b.at);
}

function summaryTimesBetween(from: number, to: number): number[] {
  const out: number[] = [];
  eachDay(from, to, (day) => {
    const t = atTime(day, SUMMARY_TIME);
    if (t > from && t <= to) out.push(t);
  });
  return out;
}

export function isPaused(acc: Account, t: number): boolean {
  if (!acc.pausa) return false;
  return t >= Date.parse(acc.pausa.inicio) && t < Date.parse(acc.pausa.fim);
}

// ------------------------------------------------------------------ helpers

function clone(s: SimState): SimState {
  return {
    ...s,
    messages: s.messages.map((m) => ({ ...m })),
    checkins: s.checkins.map((c) => ({ ...c })),
    incidents: s.incidents.map((i) => ({ ...i, contatosAlertados: [...i.contatosAlertados] })),
    reminders: s.reminders.map((r) => ({ ...r })),
    log: [...s.log],
  };
}

function push(s: SimState, msg: Omit<ChatMessage, 'id'>) {
  s.seq += 1;
  s.messages.push({ id: `m${s.seq}`, ...msg });
}

function log(s: SimState, e: LogEntry) {
  s.log.push(e);
}

const first = (n: string) => n.trim().split(/\s+/)[0] ?? n;

/** Chat da pessoa de apoio: o contato da rede com o mesmo telefone, ou um chat próprio. */
export function responsibleChatId(acc: Account): string {
  const tel = toE164(acc.responsavel.telefone);
  return acc.rede.find((c) => tel && toE164(c.telefone) === tel)?.id ?? RESPONSIBLE_CHAT;
}

export function chatName(acc: Account, chatId: string): string {
  if (chatId === PERSON_CHAT) return acc.pessoa.apelido || acc.pessoa.nome;
  if (chatId === RESPONSIBLE_CHAT) return acc.responsavel.nome;
  return acc.rede.find((c) => c.id === chatId)?.nome ?? chatId;
}

function disable(s: SimState, pred: (m: ChatMessage) => boolean) {
  s.messages.forEach((m) => {
    if (m.buttons && pred(m)) m.buttonsUsed = true;
  });
}

function contactById(s: SimState, id: string): Contact | undefined {
  return s.account.rede.find((c) => c.id === id);
}

function openIncident(s: SimState): Incident | undefined {
  return s.incidents.find((i) => i.status === 'aberto');
}

// ------------------------------------------------------------------ criação

export interface CreateOptions {
  /** Pula o convite e começa com opt-in aceito (útil para testes e demonstrações rápidas). */
  optInAceito?: boolean;
}

export function createSim(account: Account, startAt: number, opts: CreateOptions = {}): SimState {
  const s: SimState = {
    account,
    now: startAt,
    startedAt: startAt,
    lastScan: startAt,
    optIn: opts.optInAceito ? 'aceito' : 'pendente',
    messages: [],
    checkins: [],
    incidents: [],
    reminders: [],
    log: [],
    falsosSeguidos: 0,
    pausaAtiva: isPaused(account, startAt),
    seq: 0,
  };
  account.rede.forEach((c, i) => push(s, { chatId: c.id, from: 'bot', text: M.contactWelcome(account, c, i), at: startAt }));
  if (opts.optInAceito) {
    push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.inviteAcceptedReply(account), at: startAt });
  } else {
    push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.inviteMessage(account), at: startAt, buttons: btn('aceito', 'nao-quero') });
    log(s, { at: startAt, tipo: 'convite-enviado', chatId: PERSON_CHAT, detalhe: 'Convite de opt-in enviado' });
  }
  return s;
}

// ------------------------------------------------------------------ etapas

function sendCheckin(s: SimState, occ: CheckinOcc, at: number) {
  occ.status = 'aguardando';
  push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.checkinMessage(s.account, at, occ.sobDemanda), at, buttons: btn('estou-bem', 'ajuda'), checkinId: occ.id });
  log(s, { at, tipo: 'checkin-enviado', chatId: PERSON_CHAT, detalhe: occ.sobDemanda ? 'Check-in sob demanda' : `Check-in das ${M.hhmm(occ.scheduledAt)}` });
}

function alertNextContact(s: SimState, inc: Incident, at: number) {
  const rede = s.account.rede;
  const c = rede[inc.proximoContato];
  const checkin = s.checkins.find((x) => x.id === inc.checkinId);
  inc.assumidoPor = undefined;
  if (c) {
    const anteriores = inc.contatosAlertados.map((id) => first(contactById(s, id)?.nome ?? ''));
    push(s, {
      chatId: c.id,
      from: 'bot',
      text: M.noResponseAlert(s.account, c, { checkinAt: checkin?.scheduledAt ?? inc.abertoEm, ultimoContato: s.ultimaRespostaEm, anteriores }),
      at,
      buttons: btn('consegui-falar', 'vou-ligar', 'nao-consigo'),
      incidentId: inc.id,
    });
    inc.contatosAlertados.push(c.id);
    inc.proximoContato += 1;
    inc.proximaEtapaEm = at + s.account.checkin.intervaloContatosMin * MIN;
    log(s, { at, tipo: 'contato-alertado', chatId: c.id, detalhe: `${c.nome} (${inc.contatosAlertados.length}º da rede)`, incidentId: inc.id });
  } else {
    sendFinalOrientation(s, inc, at);
  }
}

function sendFinalOrientation(s: SimState, inc: Incident, at: number) {
  const alvo = s.account.checkin.orientacaoFinal === 'principal' ? s.account.rede.slice(0, 1) : s.account.rede;
  for (const c of alvo) {
    push(s, { chatId: c.id, from: 'bot', text: M.finalOrientation(s.account, c), at, buttons: btn('tudo-bem', 'precisou-ajuda'), incidentId: inc.id });
  }
  inc.orientacaoFinalEm = at;
  inc.proximaEtapaEm = null;
  log(s, { at, tipo: 'orientacao-final', chatId: alvo[0]?.id ?? PERSON_CHAT, detalhe: `Orientação 192/193 para ${alvo.map((c) => first(c.nome)).join(', ')}`, incidentId: inc.id });
}

function closeIncident(s: SimState, inc: Incident, at: number, por: string, classe: IncidentClass) {
  inc.status = 'encerrado';
  inc.classificacao = classe;
  inc.encerradoPor = por;
  inc.encerradoEm = at;
  inc.proximaEtapaEm = null;
  disable(s, (m) => m.incidentId === inc.id);
  const quem = por === PERSON_CHAT ? s.account.pessoa.apelido : first(contactById(s, por)?.nome ?? por);
  const avisar = new Set(inc.contatosAlertados.concat(inc.orientacaoFinalEm ? s.account.rede.map((c) => c.id) : []));
  for (const id of avisar) {
    if (id === por) continue;
    const c = contactById(s, id);
    if (!c) continue;
    push(s, { chatId: id, from: 'bot', text: por === PERSON_CHAT ? M.closedByPersonNotice(s.account, c) : M.closedByContactNotice(s.account, c, quem, classe === 'real'), at });
  }
  log(s, {
    at,
    tipo: 'incidente-encerrado',
    chatId: por,
    detalhe: `${classe === 'falso' ? 'Alarme falso' : 'Incidente real'} · encerrado por ${quem} · ${Math.round((at - inc.abertoEm) / MIN)} min`,
    incidentId: inc.id,
  });
  if (classe === 'falso' && inc.origem === 'sem-resposta') {
    s.falsosSeguidos += 1;
    if (s.falsosSeguidos === 2) {
      push(s, { chatId: responsibleChatId(s.account), from: 'bot', text: M.falseAlarmSuggestion(s.account), at });
      log(s, { at, tipo: 'sugestao-ajuste', chatId: responsibleChatId(s.account), detalhe: 'Dois alarmes falsos seguidos' });
    }
  } else if (classe === 'real') {
    s.falsosSeguidos = 0;
  }
}

function sendDailySummary(s: SimState, at: number) {
  if (s.account.resumo !== 'diario' || !planById(s.account.plano).resumoDiario || s.optIn !== 'aceito') return;
  const dayStart = new Date(at);
  dayStart.setHours(0, 0, 0, 0);
  const doDia = s.checkins.filter((c) => c.scheduledAt >= dayStart.getTime() && c.scheduledAt <= at && c.status !== 'agendado');
  const resp = doDia.filter((c) => c.status === 'respondido').length;
  const incs = s.incidents.filter((i) => i.abertoEm >= dayStart.getTime() && i.abertoEm <= at);
  const nome = s.account.pessoa.apelido;
  const linhaCheckins = doDia.length === 0 ? (s.pausaAtiva ? 'Modo pausa ativo.' : 'Sem check-ins hoje.') : `Respondeu ${resp} de ${doDia.length} check-in(s).`;
  const linhaInc = incs.length ? `\n${incs.length} alerta(s) hoje: ${incs.map((i) => (i.status === 'aberto' ? 'em aberto' : i.classificacao === 'falso' ? 'estava bem' : 'precisou de ajuda')).join(', ')}.` : '\nNenhum alerta hoje. ❤️';
  for (const c of s.account.rede.filter((x) => x.recebeResumo)) {
    push(s, { chatId: c.id, from: 'bot', text: `📋 Resumo de hoje, ${first(c.nome)}: ${nome}. ${linhaCheckins}${linhaInc}`, at });
  }
  log(s, { at, tipo: 'resumo-diario', chatId: s.account.rede[0]?.id ?? PERSON_CHAT, detalhe: linhaCheckins });
}

// ------------------------------------------------------------------ avanço do relógio

type Due = { at: number; order: number; run: () => void };

/** Avança o relógio simulado até `to`, executando as etapas vencidas em ordem cronológica. */
export function advance(state: SimState, to: number): SimState {
  if (to <= state.now) return state;
  const s = clone(state);
  const acc = s.account;

  for (const t of checkinTimesBetween(acc, s.lastScan, to)) {
    const id = `ck@${t}`;
    if (!s.checkins.some((c) => c.id === id)) s.checkins.push({ id, scheduledAt: t, status: 'agendado', reminded: false, sobDemanda: false });
  }
  const remindersDue = reminderTimesBetween(acc.lembretes, s.lastScan, to);
  const summariesDue = summaryTimesBetween(s.lastScan, to);
  s.lastScan = to;

  const done = new Set<string>();
  for (let guard = 0; guard < 10_000; guard++) {
    const dues: Due[] = [];
    const c = acc.checkin;

    // pausa: início/fim como eventos, para avisar a pessoa
    if (acc.pausa) {
      const fim = Date.parse(acc.pausa.fim);
      if (s.pausaAtiva && fim <= to && !done.has('pausa-fim')) {
        dues.push({
          at: fim,
          order: 0,
          run: () => {
            done.add('pausa-fim');
            s.pausaAtiva = false;
            if (s.optIn === 'aceito') push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.pauseEndedNotice(acc), at: fim });
            log(s, { at: fim, tipo: 'pausa', chatId: PERSON_CHAT, detalhe: 'Modo pausa encerrado' });
          },
        });
      }
    }

    for (const occ of s.checkins) {
      if (occ.status === 'agendado' && occ.scheduledAt <= to) {
        dues.push({
          at: occ.scheduledAt,
          order: 1,
          run: () => {
            if (s.optIn !== 'aceito') {
              occ.status = 'sem-optin';
              return;
            }
            if (isPaused(acc, occ.scheduledAt)) {
              occ.status = 'pulado-pausa';
              log(s, { at: occ.scheduledAt, tipo: 'checkin-pulado', chatId: PERSON_CHAT, detalhe: 'Modo pausa' });
              return;
            }
            sendCheckin(s, occ, occ.scheduledAt);
          },
        });
      }
      if (occ.status === 'aguardando') {
        const tRem = occ.scheduledAt + c.toleranciaMin * MIN;
        if (!occ.reminded && tRem <= to) {
          dues.push({
            at: tRem,
            order: 2,
            run: () => {
              occ.reminded = true;
              const audio = c.lembreteEmAudio && planById(acc.plano).id === 'familia-plus';
              push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.checkinReminderMessage(acc), at: tRem, buttons: btn('estou-bem', 'ajuda'), checkinId: occ.id, audioSeconds: audio ? M.AUDIO_REMINDER_SECONDS : undefined });
              log(s, { at: tRem, tipo: 'lembrete-checkin', chatId: PERSON_CHAT, detalhe: audio ? 'Lembrete em áudio' : 'Lembrete gentil' });
            },
          });
        }
        const tAlert = occ.scheduledAt + c.alertaAposMin * MIN;
        if (tAlert <= to && !openIncident(s)) {
          dues.push({
            at: tAlert,
            order: 3,
            run: () => {
              const inc: Incident = { id: `inc${s.incidents.length + 1}`, origem: 'sem-resposta', checkinId: occ.id, abertoEm: tAlert, proximoContato: 0, contatosAlertados: [], proximaEtapaEm: null, status: 'aberto' };
              s.incidents.push(inc);
              occ.status = 'escalonado';
              occ.incidentId = inc.id;
              log(s, { at: tAlert, tipo: 'incidente-aberto', chatId: PERSON_CHAT, detalhe: `Sem resposta ao check-in das ${M.hhmm(occ.scheduledAt)}`, incidentId: inc.id });
              alertNextContact(s, inc, tAlert);
            },
          });
        }
      }
    }

    for (const inc of s.incidents) {
      if (inc.status === 'aberto' && inc.proximaEtapaEm !== null && inc.proximaEtapaEm <= to) {
        const t = inc.proximaEtapaEm;
        dues.push({ at: t, order: 4, run: () => alertNextContact(s, inc, t) });
      }
    }

    for (const { reminder, at } of remindersDue) {
      const id = `${reminder.id}@${at}`;
      if (done.has(id)) continue;
      dues.push({
        at,
        order: 5,
        run: () => {
          done.add(id);
          if (s.optIn !== 'aceito' || isPaused(acc, at)) return;
          s.reminders.push({ id, reminderId: reminder.id, at, ok: false });
          push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.reminderMessage(reminder, acc), at, buttons: btn('lembrete-ok'), reminderOccId: id });
          log(s, { at, tipo: 'lembrete-enviado', chatId: PERSON_CHAT, detalhe: reminder.titulo });
        },
      });
    }

    for (const at of summariesDue) {
      const id = `resumo@${at}`;
      if (done.has(id)) continue;
      dues.push({ at, order: 6, run: () => { done.add(id); sendDailySummary(s, at); } });
    }

    if (dues.length === 0) break;
    dues.sort((a, b) => a.at - b.at || a.order - b.order);
    dues[0].run();
  }

  s.now = to;
  s.pausaAtiva = isPaused(acc, to);
  return s;
}

// ------------------------------------------------------------------ ações

function currentCheckin(s: SimState): CheckinOcc | undefined {
  return [...s.checkins].filter((c) => c.status === 'aguardando' || c.status === 'escalonado').sort((a, b) => b.scheduledAt - a.scheduledAt)[0];
}

/** Toque em um botão. `chatId` indica quem respondeu (pessoa cuidada ou contato da rede). */
export function respond(state: SimState, action: QuickReplyAction, chatId: string = PERSON_CHAT, opts: { messageId?: string; userText?: string } = {}): SimState {
  const s = clone(state);
  const at = s.now;
  const acc = s.account;
  const userBubble = (text?: string) => push(s, { chatId, from: 'user', text: opts.userText ?? text ?? M.BUTTONS[action], at });
  if (opts.messageId) disable(s, (m) => m.id === opts.messageId);

  if (chatId === PERSON_CHAT) {
    userBubble();
    s.ultimaRespostaEm = at;
    switch (action) {
      case 'aceito': {
        if (s.optIn === 'aceito') {
          push(s, { chatId, from: 'bot', text: M.noOpenCheckinReply(acc), at });
          break;
        }
        s.optIn = 'aceito';
        disable(s, (m) => m.chatId === PERSON_CHAT && !!m.buttons?.some((b) => b.action === 'aceito'));
        push(s, { chatId, from: 'bot', text: M.inviteAcceptedReply(acc), at });
        log(s, { at, tipo: 'optin-aceito', chatId, detalhe: 'Pessoa cuidada aceitou' });
        break;
      }
      case 'nao-quero': {
        s.optIn = 'recusado';
        disable(s, (m) => m.chatId === PERSON_CHAT && !!m.buttons?.some((b) => b.action === 'aceito'));
        push(s, { chatId, from: 'bot', text: M.inviteDeclinedReply(), at });
        push(s, { chatId: responsibleChatId(acc), from: 'bot', text: M.inviteDeclinedNotice(acc), at });
        log(s, { at, tipo: 'optin-recusado', chatId, detalhe: 'Pessoa cuidada recusou o convite' });
        break;
      }
      case 'estou-bem': {
        const occ = currentCheckin(s);
        if (!occ) {
          push(s, { chatId, from: 'bot', text: M.noOpenCheckinReply(acc), at });
          break;
        }
        const inc = occ.incidentId ? s.incidents.find((i) => i.id === occ.incidentId && i.status === 'aberto') : undefined;
        occ.status = 'respondido';
        occ.respondedAt = at;
        disable(s, (m) => m.checkinId === occ.id);
        if (inc) {
          push(s, { chatId, from: 'bot', text: M.wellLateReply(acc), at });
          log(s, { at, tipo: 'resposta-tardia', chatId, detalhe: `Respondeu ${Math.round((at - occ.scheduledAt) / MIN)} min após o check-in`, incidentId: inc.id });
          closeIncident(s, inc, at, PERSON_CHAT, 'falso');
        } else {
          push(s, { chatId, from: 'bot', text: M.wellReply(acc), at });
          log(s, { at, tipo: 'checkin-respondido', chatId, detalhe: `${Math.round((at - occ.scheduledAt) / MIN)} min após o envio` });
        }
        break;
      }
      case 'ajuda': {
        const occ = currentCheckin(s);
        if (occ) {
          occ.status = 'respondido';
          occ.respondedAt = at;
          disable(s, (m) => m.checkinId === occ.id);
        }
        let inc = openIncident(s);
        if (inc) {
          inc.origem = 'ajuda';
        } else {
          inc = { id: `inc${s.incidents.length + 1}`, origem: 'ajuda', abertoEm: at, proximoContato: 0, contatosAlertados: [], proximaEtapaEm: null, status: 'aberto' };
          s.incidents.push(inc);
        }
        // Pedido de ajuda: a rede inteira recebe na hora (PDF, caso de uso prioridade 2).
        for (const c of acc.rede) {
          push(s, { chatId: c.id, from: 'bot', text: M.helpAlert(acc, c, at), at, buttons: btn('consegui-falar', 'vou-ligar', 'nao-consigo'), incidentId: inc.id });
          if (!inc.contatosAlertados.includes(c.id)) inc.contatosAlertados.push(c.id);
        }
        inc.proximoContato = acc.rede.length;
        inc.proximaEtapaEm = at + acc.checkin.intervaloContatosMin * MIN;
        push(s, { chatId, from: 'bot', text: M.helpReplyToPerson(acc), at });
        log(s, { at, tipo: 'pedido-ajuda', chatId, detalhe: `Rede inteira avisada (${acc.rede.length})`, incidentId: inc.id });
        break;
      }
      case 'lembrete-ok': {
        const r = [...s.reminders].reverse().find((x) => !x.ok && (!opts.messageId || s.messages.find((m) => m.id === opts.messageId)?.reminderOccId === x.id));
        if (r) {
          r.ok = true;
          disable(s, (m) => m.reminderOccId === r.id);
          log(s, { at, tipo: 'lembrete-ok', chatId, detalhe: acc.lembretes.find((l) => l.id === r.reminderId)?.titulo ?? '' });
        }
        push(s, { chatId, from: 'bot', text: '👍 Anotado!', at });
        break;
      }
      default:
        push(s, { chatId, from: 'bot', text: M.menuReply(acc), at });
    }
    return s;
  }

  // ---- rede de apoio
  const contact = contactById(s, chatId);
  if (!contact) return state;
  userBubble();
  const msg = opts.messageId ? s.messages.find((m) => m.id === opts.messageId) : undefined;
  const inc = (msg?.incidentId && s.incidents.find((i) => i.id === msg.incidentId)) || openIncident(s);
  if (!inc || inc.status !== 'aberto') {
    push(s, { chatId, from: 'bot', text: `Obrigado, ${first(contact.nome)}. Esse alerta já foi encerrado. ❤️`, at });
    return s;
  }
  inc.primeiraConfirmacaoHumanaEm ??= at;
  switch (action) {
    case 'consegui-falar':
    case 'tudo-bem':
      push(s, { chatId, from: 'bot', text: M.closedThanksReply(contact, false), at });
      closeIncident(s, inc, at, chatId, 'falso');
      break;
    case 'precisou-ajuda':
      push(s, { chatId, from: 'bot', text: M.closedThanksReply(contact, true), at });
      closeIncident(s, inc, at, chatId, 'real');
      break;
    case 'vou-ligar': {
      inc.assumidoPor = chatId;
      if (!inc.orientacaoFinalEm) inc.proximaEtapaEm = at + acc.checkin.intervaloContatosMin * MIN;
      disable(s, (m) => m.chatId === chatId && m.incidentId === inc.id);
      push(s, { chatId, from: 'bot', text: M.willCallReply(contact, acc.checkin.intervaloContatosMin), at, buttons: btn('tudo-bem', 'precisou-ajuda', 'nao-consigo'), incidentId: inc.id });
      log(s, { at, tipo: 'contato-vai-ligar', chatId, detalhe: contact.nome, incidentId: inc.id });
      break;
    }
    case 'nao-consigo': {
      disable(s, (m) => m.chatId === chatId && m.incidentId === inc.id);
      log(s, { at, tipo: 'contato-nao-consegue', chatId, detalhe: contact.nome, incidentId: inc.id });
      if (inc.orientacaoFinalEm) {
        push(s, { chatId, from: 'bot', text: `Entendido, ${first(contact.nome)}. A orientação de emergência já foi enviada para a rede.`, at });
        break;
      }
      const proximo = acc.rede[inc.proximoContato];
      push(s, { chatId, from: 'bot', text: M.escalateNextReply(contact, proximo), at });
      alertNextContact(s, inc, at);
      break;
    }
    default:
      push(s, { chatId, from: 'bot', text: `Obrigado, ${first(contact.nome)}.`, at });
  }
  return s;
}

/** Interpreta texto livre da pessoa cuidada. */
export function interpretText(text: string): QuickReplyAction | 'parar' | null {
  const t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (/\b(ajuda|socorro|sos|emergencia|cai)\b/.test(t)) return 'ajuda';
  if (/\b(parar|pare|sair|cancelar|nao quero mais)\b/.test(t)) return 'parar';
  if (/\b(aceito|quero sim|pode mandar)\b/.test(t)) return 'aceito';
  if (/\b(bem|ok|sim|tudo certo|tranquil[oa]|otim[oa]|beleza|joia|to aqui|estou aqui)\b/.test(t)) return 'estou-bem';
  return null;
}

/** Mensagem digitada. Na conversa da pessoa cuidada, entende "estou bem", "AJUDA", "PARAR", "ACEITO". */
export function sendText(state: SimState, text: string, chatId: string = PERSON_CHAT): SimState {
  const trimmed = text.trim();
  if (!trimmed) return state;

  if (chatId !== PERSON_CHAT) {
    const s = clone(state);
    push(s, { chatId, from: 'user', text: trimmed, at: s.now });
    const t = trimmed.toLowerCase();
    const action: QuickReplyAction | null = /tudo bem|esta bem|está bem|falei/.test(t) ? 'tudo-bem' : /ligar|ligo/.test(t) ? 'vou-ligar' : null;
    if (action && openIncident(s)) return respond(state, action, chatId, { userText: trimmed });
    push(s, { chatId, from: 'bot', text: 'Mensagem recebida. Para alertas, use os botões da mensagem. ❤️', at: s.now });
    return s;
  }

  const action = interpretText(trimmed);
  if (action === 'parar') {
    const s = clone(state);
    push(s, { chatId, from: 'user', text: trimmed, at: s.now });
    s.optIn = 'parou';
    disable(s, (m) => m.chatId === PERSON_CHAT);
    push(s, { chatId, from: 'bot', text: M.optOutReply(), at: s.now });
    push(s, { chatId: responsibleChatId(s.account), from: 'bot', text: M.optOutNotice(s.account), at: s.now });
    log(s, { at: s.now, tipo: 'optout', chatId, detalhe: 'Pessoa cuidada escreveu PARAR' });
    return s;
  }
  if (action === 'aceito' && state.optIn === 'aceito') return respond(state, 'estou-bem', chatId, { userText: trimmed });
  if (action === 'estou-bem' && state.optIn === 'pendente') return respond(state, 'aceito', chatId, { userText: trimmed });
  if (action && (state.optIn === 'aceito' || action === 'aceito' || action === 'ajuda')) return respond(state, action, chatId, { userText: trimmed });

  const s = clone(state);
  push(s, { chatId, from: 'user', text: trimmed, at: s.now });
  push(s, { chatId, from: 'bot', text: M.menuReply(s.account), at: s.now });
  log(s, { at: s.now, tipo: 'mensagem-livre', chatId, detalhe: trimmed });
  return s;
}

/** Check-in pedido pela pessoa de apoio (modo "só em atenção" ou quando bate a preocupação). */
export function requestCheckin(state: SimState): SimState {
  if (state.optIn !== 'aceito') return state;
  const s = clone(state);
  const occ: CheckinOcc = { id: `ck@${s.now}#d${s.checkins.length}`, scheduledAt: s.now, status: 'agendado', reminded: false, sobDemanda: true };
  s.checkins.push(occ);
  sendCheckin(s, occ, s.now);
  return s;
}

/** Liga/desliga o modo pausa (viagem, hospital, dia sem celular). */
export function setPause(state: SimState, pausa: Pause | undefined): SimState {
  const s = clone(state);
  s.account = { ...s.account, pausa };
  s.pausaAtiva = !!pausa && isPaused(s.account, s.now);
  if (pausa && s.optIn === 'aceito') push(s, { chatId: PERSON_CHAT, from: 'bot', text: M.pauseNotice(s.account, Date.parse(pausa.fim), pausa.motivo), at: s.now });
  log(s, { at: s.now, tipo: 'pausa', chatId: PERSON_CHAT, detalhe: pausa ? `Pausa: ${pausa.motivo} até ${new Date(pausa.fim).toLocaleDateString('pt-BR')}` : 'Pausa removida' });
  return s;
}

/** Próximo instante em que algo acontece (para "avançar até o próximo evento"). */
export function nextEventAt(s: SimState): number | null {
  const c = s.account.checkin;
  const cand: number[] = [];
  for (const occ of s.checkins) {
    if (occ.status === 'agendado') cand.push(occ.scheduledAt);
    if (occ.status === 'aguardando') {
      if (!occ.reminded) cand.push(occ.scheduledAt + c.toleranciaMin * MIN);
      if (!openIncident(s)) cand.push(occ.scheduledAt + c.alertaAposMin * MIN);
    }
  }
  for (const inc of s.incidents) if (inc.status === 'aberto' && inc.proximaEtapaEm !== null) cand.push(inc.proximaEtapaEm);
  const horizon = s.now + 8 * DAY;
  const ck = checkinTimesBetween(s.account, s.lastScan, horizon)[0];
  if (ck) cand.push(ck);
  if (s.optIn === 'aceito') {
    const r = reminderTimesBetween(s.account.lembretes, s.lastScan, horizon)[0];
    if (r) cand.push(r.at);
  }
  const fut = cand.filter((t) => t > s.now);
  return fut.length ? Math.min(...fut) : null;
}

// ------------------------------------------------------------------ métricas

export interface Metrics {
  checkinsEnviados: number;
  checkinsRespondidos: number;
  taxaResposta: number | null;
  incidentes: number;
  falsos: number;
  reais: number;
  abertos: number;
  /** Alertas resolvidos como "estava bem" / alertas encerrados. */
  taxaAlarmeFalso: number | null;
  /** Do alerta à primeira resposta humana da rede (min). */
  tempoMedioConfirmacaoMin: number | null;
  pedidosAjuda: number;
}

export function metrics(s: SimState): Metrics {
  const enviados = s.checkins.filter((c) => ['aguardando', 'respondido', 'escalonado'].includes(c.status));
  const respondidos = enviados.filter((c) => c.status === 'respondido');
  const enc = s.incidents.filter((i) => i.status === 'encerrado');
  const falsos = enc.filter((i) => i.classificacao === 'falso').length;
  const tempos = s.incidents.filter((i) => i.primeiraConfirmacaoHumanaEm).map((i) => (i.primeiraConfirmacaoHumanaEm! - i.abertoEm) / MIN);
  return {
    checkinsEnviados: enviados.length,
    checkinsRespondidos: respondidos.length,
    taxaResposta: enviados.length ? Math.round((respondidos.length / enviados.length) * 100) : null,
    incidentes: s.incidents.length,
    falsos,
    reais: enc.length - falsos,
    abertos: s.incidents.length - enc.length,
    taxaAlarmeFalso: enc.length ? Math.round((falsos / enc.length) * 100) : null,
    tempoMedioConfirmacaoMin: tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : null,
    pedidosAjuda: s.incidents.filter((i) => i.origem === 'ajuda').length,
  };
}

/** Relatório semanal para a pessoa de apoio (anti-fadiga: mostra quantos alertas foram falsos). */
export function sendWeeklyReport(state: SimState): SimState {
  const s = clone(state);
  const m = metrics(s);
  const chat = responsibleChatId(s.account);
  const nome = s.account.pessoa.apelido;
  const text =
    `📊 *Relatório do período* · ${nome}\n` +
    `• Check-ins respondidos: ${m.checkinsRespondidos} de ${m.checkinsEnviados}${m.taxaResposta !== null ? ` (${m.taxaResposta}%)` : ''}\n` +
    `• Alertas à rede: ${m.incidentes} (${m.falsos} estava bem, ${m.reais} precisou de ajuda${m.abertos ? `, ${m.abertos} em aberto` : ''})\n` +
    `• Pedidos de AJUDA: ${m.pedidosAjuda}\n` +
    (m.tempoMedioConfirmacaoMin !== null ? `• Tempo médio até alguém da rede responder: ${m.tempoMedioConfirmacaoMin} min\n` : '') +
    (s.falsosSeguidos >= 2 ? `\n💡 ${s.falsosSeguidos} alarmes falsos seguidos: considere aumentar a tolerância ou mudar o horário.` : '');
  push(s, { chatId: chat, from: 'bot', text: text.trimEnd(), at: s.now });
  log(s, { at: s.now, tipo: 'relatorio-semanal', chatId: chat, detalhe: `Alarme falso: ${m.taxaAlarmeFalso ?? '-'}%` });
  return s;
}

/** Log do teste em CSV, para registrar evidências de validação (P04). */
export function logToCsv(s: SimState): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = s.log.map((l) => [new Date(l.at).toISOString(), l.tipo, chatName(s.account, l.chatId), l.incidentId ?? '', l.detalhe].map(esc).join(','));
  return ['data_hora,evento,conversa,incidente,detalhe', ...rows].join('\n');
}
