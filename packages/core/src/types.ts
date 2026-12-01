/**
 * Modelo de dados compartilhado entre a landing page e o simulador.
 * Fonte da verdade: specs/001-landing-cadastro-alertas/data-model.md
 *
 * Base: Entregável Parcial 2 – EU CUIDO (Proposta de Valor e Business Model).
 * Núcleo do produto = check-in recorrente pelo WhatsApp + escalonamento para a rede de apoio
 * quando não há resposta. Lembretes de medicamento/consulta são complemento.
 */

/** 0 = domingo ... 6 = sábado (mesma convenção de Date#getDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Pessoa de apoio que assina e configura (cliente pagante). */
export interface Responsible {
  nome: string;
  email: string;
  telefone: string;
}

/** Pessoa cuidada: 60+ que mora sozinha e responde pelo WhatsApp (usuária). */
export interface CaredPerson {
  nome: string;
  /** Como a pessoa gosta de ser chamada nas mensagens (ex.: "Dona Maria"). */
  apelido: string;
  telefone: string;
  idade?: number;
}

/** Integrante da rede de apoio. A ordem da lista define a ordem do escalonamento. */
export interface Contact {
  id: string;
  nome: string;
  telefone: string;
  parentesco: string;
  /** Recebe o resumo diário de confirmações. */
  recebeResumo: boolean;
}

/** 1×/dia, 2×/dia ou só em atenção (sem check-in agendado; apenas AJUDA e check-in sob demanda). */
export type CheckinFrequency = '1x' | '2x' | 'atencao';

export type ProfileId = 'tranquilo' | 'atento' | 'personalizado';

export interface CheckinConfig {
  frequencia: CheckinFrequency;
  /** Horários HH:MM. Usa 1 para "1x" e 2 para "2x". */
  horarios: string[];
  dias: Weekday[];
  /** Etapa 1: minutos sem resposta até o lembrete gentil. */
  toleranciaMin: number;
  /** Etapa 2: minutos (contados do check-in) até alertar o contato principal. */
  alertaAposMin: number;
  /** Etapa 3: minutos entre um contato da rede e o próximo. */
  intervaloContatosMin: number;
  /** Etapa 1 opcional: lembrete em áudio. */
  lembreteEmAudio: boolean;
  /** Etapa 4: quem recebe a orientação final (SAMU 192 / Bombeiros 193). */
  orientacaoFinal: 'todos' | 'principal';
}

export type ReminderType = 'medicamento' | 'consulta' | 'personalizado';

/** Lembrete simples (complemento). Não gera escalonamento. */
export interface Reminder {
  id: string;
  tipo: ReminderType;
  titulo: string;
  horario: string;
  dias: Weekday[];
  detalhe?: string;
  ativo: boolean;
}

export type SummaryMode = 'diario' | 'so-problemas';

export interface Pause {
  /** ISO. */
  inicio: string;
  /** ISO. */
  fim: string;
  motivo: string;
}

export type PlanId = 'essencial' | 'familia' | 'familia-plus';

export interface Account {
  id: string;
  responsavel: Responsible;
  pessoa: CaredPerson;
  rede: Contact[];
  perfil: ProfileId;
  checkin: CheckinConfig;
  lembretes: Reminder[];
  resumo: SummaryMode;
  relatorioSemanal: boolean;
  pausa?: Pause;
  plano: PlanId;
  consentimentoLGPD: boolean;
  /** Conversa com a pessoa cuidada sobre o serviço (etapa 2 da jornada). */
  conversouComPessoa: boolean;
  criadoEm: string;
  atualizadoEm: string;
  /** true quando os dados vieram do seed de demonstração. */
  demo?: boolean;
}
