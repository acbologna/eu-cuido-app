import type { StorageLike } from './storage';
import { isValidBrMobile, isValidEmail, onlyDigits, toE164, type Errors } from './validation';

/**
 * Plano Business (spec 004): a empresa contratante faz o papel de quem cuida e envia check-ups
 * pelo WhatsApp aos próprios clientes que autorizarem (opt-in individual, princípio III).
 * Preço a combinar: a página de cadastro empresarial coleta dados de contato comercial (CRUD local),
 * sem cobrança nem envio real (princípio VII).
 */

export const BUSINESS_PLAN = {
  nome: 'Business',
  preco: 'A combinar',
  destaques: [
    'Sua empresa é a cuidadora: envia check-ups aos clientes',
    'Só para clientes que autorizarem no WhatsApp',
    'Vários clientes em um só painel',
    'Escalonamento para a sua equipe e a família do cliente',
    'Relatórios de adesão e de alertas',
  ],
} as const;

export type BusinessSegment = 'saude' | 'cuidadores' | 'residencial' | 'seguros' | 'rh' | 'outro';

export const BUSINESS_SEGMENTS: { id: BusinessSegment; rotulo: string }[] = [
  { id: 'saude', rotulo: 'Clínica, hospital ou operadora de saúde' },
  { id: 'cuidadores', rotulo: 'Agência de cuidadores ou home care' },
  { id: 'residencial', rotulo: 'Condomínio ou residencial sênior' },
  { id: 'seguros', rotulo: 'Seguradora, banco ou assistência' },
  { id: 'rh', rotulo: 'RH: benefício para colaboradores' },
  { id: 'outro', rotulo: 'Outro' },
];

export const BUSINESS_SIZES = ['Até 50', '51 a 500', '501 a 5.000', 'Mais de 5.000'] as const;
export type BusinessSize = (typeof BUSINESS_SIZES)[number];

/** Solicitação de contato comercial do plano Business. */
export interface BusinessLead {
  id: string;
  empresa: string;
  cnpj: string;
  segmento: BusinessSegment;
  /** Quantos clientes a empresa pretende acompanhar. */
  clientesEstimados: BusinessSize;
  contatoNome: string;
  cargo: string;
  email: string;
  telefone: string;
  cidade: string;
  mensagem: string;
  consentimentoLGPD: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export function emptyBusinessLead(): BusinessLead {
  return {
    id: '',
    empresa: '',
    cnpj: '',
    segmento: 'saude',
    clientesEstimados: 'Até 50',
    contatoNome: '',
    cargo: '',
    email: '',
    telefone: '',
    cidade: '',
    mensagem: '',
    consentimentoLGPD: false,
    criadoEm: '',
    atualizadoEm: '',
  };
}

/** CNPJ com dígitos verificadores (aceita com ou sem máscara). */
export function isValidCnpj(value: string): boolean {
  const d = onlyDigits(value);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + Number(d[i]) * w, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

/** 00.000.000/0000-00 */
export function formatCnpj(value: string): string {
  const d = onlyDigits(value).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

/** Telefone comercial: celular ou fixo brasileiro com DDD. */
export function isValidBrPhone(value: string): boolean {
  if (isValidBrMobile(value)) return true;
  let d = onlyDigits(value);
  if (d.length === 12 && d.startsWith('55')) d = d.slice(2);
  return /^[1-9]{2}[2-5]\d{7}$/.test(d);
}

export function validateBusinessLead(l: BusinessLead): Errors {
  const e: Errors = {};
  if (l.empresa.trim().length < 2) e.empresa = 'Informe o nome da empresa.';
  if (!isValidCnpj(l.cnpj)) e.cnpj = 'Informe um CNPJ válido, ex.: 11.222.333/0001-81.';
  if (!BUSINESS_SEGMENTS.some((s) => s.id === l.segmento)) e.segmento = 'Escolha o segmento.';
  if (!BUSINESS_SIZES.includes(l.clientesEstimados)) e.clientesEstimados = 'Escolha uma faixa.';
  if (l.contatoNome.trim().length < 2) e.contatoNome = 'Informe o nome de quem vamos procurar.';
  if (l.cargo.trim().length < 2) e.cargo = 'Informe o cargo.';
  if (!isValidEmail(l.email)) e.email = 'Informe um e-mail válido.';
  if (!isValidBrPhone(l.telefone)) e.telefone = 'Informe um telefone com DDD, ex.: (11) 3456-7890.';
  if (l.mensagem.length > 1000) e.mensagem = 'Use até 1.000 caracteres.';
  if (!l.consentimentoLGPD) e.consentimentoLGPD = 'É preciso autorizar o contato comercial.';
  return e;
}

/** Normaliza antes de salvar: CNPJ só com dígitos formatados e telefone em E.164 quando celular. */
function normalizeLead(l: BusinessLead): BusinessLead {
  const tel = toE164(l.telefone);
  let fixo = onlyDigits(l.telefone);
  if (fixo.length === 10) fixo = '55' + fixo;
  return {
    ...l,
    empresa: l.empresa.trim(),
    cnpj: formatCnpj(l.cnpj),
    contatoNome: l.contatoNome.trim(),
    cargo: l.cargo.trim(),
    email: l.email.trim().toLowerCase(),
    telefone: tel || '+' + fixo,
    cidade: l.cidade.trim(),
    mensagem: l.mensagem.trim(),
  };
}

// ---------------------------------------------------------------------------
// Persistência local (protótipo sem backend). O relógio e o gerador de id são injetáveis para teste.
// ---------------------------------------------------------------------------

export const BUSINESS_STORAGE_KEY = 'eu-cuido:business-leads:v1';

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function isLead(v: unknown): v is BusinessLead {
  if (!v || typeof v !== 'object') return false;
  const l = v as Partial<BusinessLead>;
  return typeof l.id === 'string' && typeof l.empresa === 'string' && typeof l.email === 'string';
}

export function loadBusinessLeads(storage: StorageLike | null = defaultStorage()): BusinessLead[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(BUSINESS_STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isLead) : [];
  } catch {
    return [];
  }
}

function writeLeads(leads: BusinessLead[], storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(BUSINESS_STORAGE_KEY, JSON.stringify(leads));
    return true;
  } catch {
    return false;
  }
}

export interface SaveLeadOptions {
  storage?: StorageLike | null;
  now?: () => Date;
  newId?: () => string;
}

/** Cria (id vazio) ou atualiza (id existente) uma solicitação. Retorna a versão salva ou os erros. */
export function saveBusinessLead(
  lead: BusinessLead,
  { storage = defaultStorage(), now = () => new Date(), newId = () => `emp-${Math.random().toString(36).slice(2, 10)}` }: SaveLeadOptions = {},
): { ok: true; lead: BusinessLead } | { ok: false; errors: Errors } {
  const errors = validateBusinessLead(lead);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const leads = loadBusinessLeads(storage);
  const stamp = now().toISOString();
  const existing = lead.id ? leads.find((l) => l.id === lead.id) : undefined;
  const saved: BusinessLead = existing
    ? { ...normalizeLead(lead), criadoEm: existing.criadoEm, atualizadoEm: stamp }
    : { ...normalizeLead(lead), id: newId(), criadoEm: stamp, atualizadoEm: stamp };
  const next = existing ? leads.map((l) => (l.id === saved.id ? saved : l)) : [...leads, saved];
  if (!writeLeads(next, storage)) return { ok: false, errors: { geral: 'Não foi possível salvar neste navegador.' } };
  return { ok: true, lead: saved };
}

export function deleteBusinessLead(id: string, storage: StorageLike | null = defaultStorage()): boolean {
  const leads = loadBusinessLeads(storage);
  const next = leads.filter((l) => l.id !== id);
  if (next.length === leads.length) return false;
  return writeLeads(next, storage);
}
