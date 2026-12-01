import type { CheckinConfig, PlanId, ProfileId, ReminderType, Weekday } from './types';

export const WEEKDAYS: { dia: Weekday; curto: string; longo: string }[] = [
  { dia: 0, curto: 'Dom', longo: 'Domingo' },
  { dia: 1, curto: 'Seg', longo: 'Segunda' },
  { dia: 2, curto: 'Ter', longo: 'Terça' },
  { dia: 3, curto: 'Qua', longo: 'Quarta' },
  { dia: 4, curto: 'Qui', longo: 'Quinta' },
  { dia: 5, curto: 'Sex', longo: 'Sexta' },
  { dia: 6, curto: 'Sáb', longo: 'Sábado' },
];

export const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const FREQUENCIES: { id: CheckinConfig['frequencia']; rotulo: string; descricao: string }[] = [
  { id: '1x', rotulo: '1× por dia', descricao: 'Um "está tudo bem?" por dia, no horário escolhido.' },
  { id: '2x', rotulo: '2× por dia', descricao: 'Manhã e noite. Mais atenção, mais mensagens.' },
  { id: 'atencao', rotulo: 'Só em atenção', descricao: 'Sem check-in diário. Vale o comando AJUDA e o check-in pedido por você.' },
];

/**
 * Perfis prontos para não cansar na configuração (jornada, etapa 3).
 * Tempos são exemplos para o piloto, ainda sem evidência (PDF, seção 03: "a validar").
 */
export const PROFILES: Record<Exclude<ProfileId, 'personalizado'>, { rotulo: string; descricao: string; checkin: CheckinConfig }> = {
  tranquilo: {
    rotulo: 'Tranquilo',
    descricao: '1 check-in por dia, mais tolerância antes de avisar a rede.',
    checkin: {
      frequencia: '1x',
      horarios: ['09:00'],
      dias: [...ALL_DAYS],
      toleranciaMin: 60,
      alertaAposMin: 120,
      intervaloContatosMin: 30,
      lembreteEmAudio: false,
      orientacaoFinal: 'todos',
    },
  },
  atento: {
    rotulo: 'Atento',
    descricao: '2 check-ins por dia e alerta mais rápido.',
    checkin: {
      frequencia: '2x',
      horarios: ['09:00', '19:00'],
      dias: [...ALL_DAYS],
      toleranciaMin: 30,
      alertaAposMin: 60,
      intervaloContatosMin: 20,
      lembreteEmAudio: false,
      orientacaoFinal: 'todos',
    },
  },
};

export const REMINDER_TYPES: Record<ReminderType, { rotulo: string; emoji: string; padrao: { titulo: string; horario: string } }> = {
  medicamento: { rotulo: 'Medicamento', emoji: '💊', padrao: { titulo: 'Remédio da pressão', horario: '08:00' } },
  consulta: { rotulo: 'Consulta', emoji: '🩺', padrao: { titulo: 'Consulta médica', horario: '07:30' } },
  personalizado: { rotulo: 'Outro', emoji: '🔔', padrao: { titulo: 'Lembrete', horario: '12:00' } },
};

export interface PlanInfo {
  id: PlanId;
  nome: string;
  /** Preços de teste do PDF (BMC, "Fontes de receita"): R$ 19,90, R$ 29,90 e R$ 49,90. */
  precoMensal: number;
  maxContatos: number;
  maxLembretes: number;
  resumoDiario: boolean;
  relatorioSemanal: boolean;
  destaques: string[];
}

export const PLANS: PlanInfo[] = [
  {
    id: 'essencial',
    nome: 'Essencial',
    precoMensal: 19.9,
    maxContatos: 2,
    maxLembretes: 2,
    resumoDiario: false,
    relatorioSemanal: true,
    destaques: ['Check-in pelo WhatsApp', 'Escalonamento para até 2 contatos', 'Comando AJUDA', 'Relatório semanal'],
  },
  {
    id: 'familia',
    nome: 'Família',
    precoMensal: 29.9,
    maxContatos: 5,
    maxLembretes: 6,
    resumoDiario: true,
    relatorioSemanal: true,
    destaques: ['Tudo do Essencial', 'Até 5 contatos na rede', 'Resumo diário para a família', 'Até 6 lembretes de remédio/consulta'],
  },
  {
    id: 'familia-plus',
    nome: 'Família+',
    precoMensal: 49.9,
    maxContatos: 8,
    maxLembretes: 20,
    resumoDiario: true,
    relatorioSemanal: true,
    destaques: ['Tudo do Família', 'Até 8 contatos na rede', 'Lembrete em áudio', 'Até 20 lembretes', 'Atendimento humano prioritário'],
  },
];

export function planById(id: PlanId): PlanInfo {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function formatPrice(v: number): string {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

/** Emergência: o Eu Cuido orienta, não aciona (limite do produto, PDF seção 01). */
export const EMERGENCY = { samu: '192', bombeiros: '193' } as const;
