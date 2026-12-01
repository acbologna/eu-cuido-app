import { planById } from './catalog';
import type { Account, CaredPerson, CheckinConfig, Contact, Reminder, Responsible } from './types';

export type Errors = Record<string, string>;

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Celular brasileiro com DDD, com ou sem +55. Ex.: (11) 98765-4321. */
export function isValidBrMobile(value: string): boolean {
  let d = onlyDigits(value);
  if (d.length === 13 && d.startsWith('55')) d = d.slice(2);
  return /^[1-9]{2}9\d{8}$/.test(d);
}

/** Normaliza para E.164 (+55DDXXXXXXXXX). Retorna string vazia se inválido. */
export function toE164(value: string): string {
  if (!isValidBrMobile(value)) return '';
  let d = onlyDigits(value);
  if (d.length === 11) d = '55' + d;
  return '+' + d;
}

/** +55 (11) 98765-4321 */
export function formatPhone(value: string): string {
  const e = toE164(value);
  if (!e) return value;
  const d = e.slice(3);
  return `+55 (${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function validateResponsible(r: Responsible): Errors {
  const e: Errors = {};
  if (r.nome.trim().length < 2) e.nome = 'Informe seu nome.';
  if (!isValidEmail(r.email)) e.email = 'Informe um e-mail válido.';
  if (!isValidBrMobile(r.telefone)) e.telefone = 'Informe um celular com DDD, ex.: (11) 98765-4321.';
  return e;
}

export function validatePerson(p: CaredPerson): Errors {
  const e: Errors = {};
  if (p.nome.trim().length < 2) e.nome = 'Informe o nome de quem você cuida.';
  if (p.apelido.trim().length < 2) e.apelido = 'Como ela gosta de ser chamada?';
  if (!isValidBrMobile(p.telefone)) e.telefone = 'Informe o WhatsApp com DDD, ex.: (11) 98765-4321.';
  if (p.idade !== undefined && (p.idade < 0 || p.idade > 120)) e.idade = 'Idade inválida.';
  return e;
}

export function validateContact(c: Contact): Errors {
  const e: Errors = {};
  if (c.nome.trim().length < 2) e.nome = 'Informe o nome.';
  if (!isValidBrMobile(c.telefone)) e.telefone = 'Celular inválido.';
  if (c.parentesco.trim().length < 2) e.parentesco = 'Informe o vínculo.';
  return e;
}

export function validateCheckin(c: CheckinConfig): Errors {
  const e: Errors = {};
  if (c.frequencia !== 'atencao') {
    const n = c.frequencia === '1x' ? 1 : 2;
    if (c.horarios.length !== n || c.horarios.some((h) => !isValidTime(h))) e.horarios = 'Informe o(s) horário(s) do check-in.';
    else if (n === 2 && c.horarios[0] >= c.horarios[1]) e.horarios = 'O segundo check-in deve ser depois do primeiro.';
    if (c.dias.length === 0) e.dias = 'Escolha pelo menos um dia.';
  }
  if (c.toleranciaMin < 5) e.toleranciaMin = 'Tolerância mínima de 5 minutos.';
  if (c.alertaAposMin <= c.toleranciaMin) e.alertaAposMin = 'O alerta à rede deve vir depois do lembrete.';
  if (c.intervaloContatosMin < 5) e.intervaloContatosMin = 'Intervalo mínimo de 5 minutos.';
  return e;
}

export function validateReminder(r: Reminder): Errors {
  const e: Errors = {};
  if (r.titulo.trim().length < 2) e.titulo = 'Dê um nome ao lembrete.';
  if (!isValidTime(r.horario)) e.horario = 'Horário inválido.';
  if (r.dias.length === 0) e.dias = 'Escolha pelo menos um dia.';
  return e;
}

/** Validação completa da conta, incluindo limites do plano. */
export function validateAccount(acc: Account): Errors {
  const e: Errors = {};
  const prefix = (p: string, errs: Errors) => Object.entries(errs).forEach(([k, v]) => (e[`${p}.${k}`] = v));
  prefix('responsavel', validateResponsible(acc.responsavel));
  prefix('pessoa', validatePerson(acc.pessoa));
  acc.rede.forEach((c, i) => prefix(`rede.${i}`, validateContact(c)));
  if (acc.rede.length === 0) e.rede = 'Cadastre pelo menos um contato na rede de apoio.';
  prefix('checkin', validateCheckin(acc.checkin));
  acc.lembretes.forEach((r, i) => prefix(`lembretes.${i}`, validateReminder(r)));
  if (!acc.consentimentoLGPD) e.consentimentoLGPD = 'É preciso aceitar o uso dos dados para enviar as mensagens.';
  const plan = planById(acc.plano);
  if (acc.rede.length > plan.maxContatos) e.plano = `O plano ${plan.nome} permite até ${plan.maxContatos} contatos na rede.`;
  else if (acc.lembretes.length > plan.maxLembretes) e.plano = `O plano ${plan.nome} permite até ${plan.maxLembretes} lembretes.`;
  return e;
}

export function hasErrors(e: Errors): boolean {
  return Object.keys(e).length > 0;
}
