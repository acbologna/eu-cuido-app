import { ALL_DAYS, PROFILES, REMINDER_TYPES } from './catalog';
import type { Account, Contact, Reminder, ReminderType } from './types';

let counter = 0;
export function newId(prefix = 'id'): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function newContact(overrides: Partial<Contact> = {}): Contact {
  return { id: newId('ct'), nome: '', telefone: '', parentesco: '', recebeResumo: true, ...overrides };
}

export function newReminder(tipo: ReminderType, overrides: Partial<Reminder> = {}): Reminder {
  const p = REMINDER_TYPES[tipo].padrao;
  return { id: newId('lb'), tipo, titulo: p.titulo, horario: p.horario, dias: [...ALL_DAYS], ativo: true, ...overrides };
}

export function emptyAccount(): Account {
  const now = new Date().toISOString();
  return {
    id: newId('acc'),
    responsavel: { nome: '', email: '', telefone: '' },
    pessoa: { nome: '', apelido: '', telefone: '' },
    rede: [],
    perfil: 'tranquilo',
    checkin: structuredClone(PROFILES.tranquilo.checkin),
    lembretes: [],
    resumo: 'diario',
    relatorioSemanal: true,
    plano: 'familia',
    consentimentoLGPD: false,
    conversouComPessoa: false,
    criadoEm: now,
    atualizadoEm: now,
  };
}

/**
 * Conta de demonstração (dados fictícios), coerente com as personas do PDF:
 * filha de 40–49 anos em outra cidade, mãe de 78 anos que mora sozinha, vizinha na rede.
 */
export function demoAccount(): Account {
  const now = new Date().toISOString();
  return {
    id: 'acc_demo',
    demo: true,
    responsavel: { nome: 'Ana Souza', email: 'ana.souza@exemplo.com', telefone: '+5511987654321' },
    pessoa: { nome: 'Maria Aparecida Souza', apelido: 'Dona Maria', telefone: '+5531912345678', idade: 78 },
    rede: [
      { id: 'ct_ana', nome: 'Ana Souza', telefone: '+5511987654321', parentesco: 'Filha', recebeResumo: true },
      { id: 'ct_cida', nome: 'Cida Ramos', telefone: '+5531998877665', parentesco: 'Vizinha', recebeResumo: false },
      { id: 'ct_joao', nome: 'João Souza', telefone: '+5521991112233', parentesco: 'Filho', recebeResumo: true },
    ],
    perfil: 'personalizado',
    checkin: {
      frequencia: '1x',
      horarios: ['09:00'],
      dias: [...ALL_DAYS],
      toleranciaMin: 30,
      alertaAposMin: 60,
      intervaloContatosMin: 20,
      lembreteEmAudio: false,
      orientacaoFinal: 'todos',
    },
    lembretes: [
      { id: 'lb_losartana', tipo: 'medicamento', titulo: 'Losartana 50mg', detalhe: '1 comprimido em jejum', horario: '08:00', dias: [...ALL_DAYS], ativo: true },
      { id: 'lb_cardio', tipo: 'consulta', titulo: 'Cardiologista', detalhe: 'Clínica Vida, 14h. Levar exames.', horario: '10:00', dias: [4], ativo: true },
    ],
    resumo: 'diario',
    relatorioSemanal: true,
    plano: 'familia',
    consentimentoLGPD: true,
    conversouComPessoa: true,
    criadoEm: now,
    atualizadoEm: now,
  };
}
