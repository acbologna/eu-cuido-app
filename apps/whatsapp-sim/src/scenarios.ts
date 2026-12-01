/**
 * Roteiros de demonstração (dados mockados). Cada passo é uma ação sobre o motor do core.
 * Ver specs/002-simulador-whatsapp/spec.md (US2).
 */
import { advance, createSim, PERSON_CHAT, respond, sendText, type SimState } from '@eu-cuido/core';
import type { Account } from '@eu-cuido/core';

const MIN = 60_000;

export interface Step {
  label: string;
  run: (s: SimState) => SimState;
}

export interface Scenario {
  id: string;
  titulo: string;
  descricao: string;
  /** Hipótese do PDF que o roteiro ajuda a validar. */
  hipotese: string;
  steps: (acc: Account) => Step[];
}

/** Primeiro check-in do dia em ms, a partir de `day`. */
export function firstCheckinAt(acc: Account, day: Date): number {
  const [h, m] = (acc.checkin.frequencia === 'atencao' ? '09:00' : acc.checkin.horarios[0]).split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/** Início da simulação: hoje, 10 min antes do primeiro check-in. */
export function startTime(acc: Account, day = new Date()): number {
  return firstCheckinAt(acc, day) - 10 * MIN;
}

export function initialState(acc: Account, day = new Date(), optInAceito = false): SimState {
  return createSim(acc, startTime(acc, day), { optInAceito });
}

const at = (acc: Account, s: SimState, offsetMin: number) => firstCheckinAt(acc, new Date(s.startedAt)) + offsetMin * MIN;
const contact = (acc: Account, i: number) => acc.rede[Math.min(i, acc.rede.length - 1)]?.id ?? PERSON_CHAT;
const nome = (acc: Account, i: number) => acc.rede[Math.min(i, acc.rede.length - 1)]?.nome.split(' ')[0] ?? 'contato';

const aceitar: Step = { label: 'Pessoa cuidada aceita o convite', run: (s) => respond(s, 'aceito') };

export const SCENARIOS: Scenario[] = [
  {
    id: 'tranquilo',
    titulo: 'Dia tranquilo',
    descricao: 'Convite aceito, check-in respondido em poucos minutos e resumo à noite.',
    hipotese: 'A pessoa cuidada responde com um toque, sem se sentir vigiada.',
    steps: (acc) => [
      aceitar,
      { label: 'Chega o horário do check-in', run: (s) => advance(s, at(acc, s, 0)) },
      { label: 'Responde "Estou bem" após 4 min', run: (s) => respond(advance(s, at(acc, s, 4)), 'estou-bem') },
      { label: 'Resumo diário às 20h', run: (s) => advance(s, new Date(s.now).setHours(20, 1, 0, 0)) },
    ],
  },
  {
    id: 'silencio',
    titulo: 'Silêncio e escalonamento completo',
    descricao: 'Ninguém responde: lembrete, contato principal, próximos contatos e orientação de emergência.',
    hipotese: 'O silêncio vira um alerta organizado, em ordem e com contexto.',
    steps: (acc) => {
      const c = acc.checkin;
      const steps: Step[] = [
        aceitar,
        { label: 'Check-in enviado', run: (s) => advance(s, at(acc, s, 0)) },
        { label: `Sem resposta em ${c.toleranciaMin} min: lembrete gentil`, run: (s) => advance(s, at(acc, s, c.toleranciaMin)) },
        { label: `Em ${c.alertaAposMin} min: alerta a ${nome(acc, 0)}`, run: (s) => advance(s, at(acc, s, c.alertaAposMin)) },
      ];
      for (let i = 1; i < acc.rede.length; i++) {
        steps.push({ label: `Sem confirmação: alerta a ${nome(acc, i)}`, run: (s) => advance(s, at(acc, s, c.alertaAposMin + i * c.intervaloContatosMin)) });
      }
      steps.push({ label: 'Ninguém confirmou: orientação 192/193', run: (s) => advance(s, at(acc, s, c.alertaAposMin + acc.rede.length * c.intervaloContatosMin)) });
      return steps;
    },
  },
  {
    id: 'tardia',
    titulo: 'Resposta tardia (alarme falso)',
    descricao: 'O contato principal é alertado, mas a pessoa responde em seguida e a escalada é cancelada.',
    hipotese: 'Resposta tardia cancela a escalada e reduz o desgaste do alarme falso.',
    steps: (acc) => [
      aceitar,
      { label: 'Check-in enviado', run: (s) => advance(s, at(acc, s, 0)) },
      { label: `Alerta a ${nome(acc, 0)}`, run: (s) => advance(s, at(acc, s, acc.checkin.alertaAposMin)) },
      { label: 'Pessoa responde "estou bem" (digitando)', run: (s) => sendText(advance(s, at(acc, s, acc.checkin.alertaAposMin + 3)), 'Tô bem sim, estava no banho 😅') },
    ],
  },
  {
    id: 'vizinha',
    titulo: 'Principal não consegue, vizinha resolve',
    descricao: 'O contato principal está em reunião; o próximo da rede liga e confirma que está tudo bem.',
    hipotese: 'Acionar alguém próximo quando quem paga está longe.',
    steps: (acc) => [
      aceitar,
      { label: 'Check-in sem resposta', run: (s) => advance(s, at(acc, s, acc.checkin.alertaAposMin)) },
      { label: `${nome(acc, 0)} toca "Não consigo"`, run: (s) => respond(advance(s, at(acc, s, acc.checkin.alertaAposMin + 2)), 'nao-consigo', contact(acc, 0)) },
      { label: `${nome(acc, 1)} toca "Vou ligar"`, run: (s) => respond(advance(s, at(acc, s, acc.checkin.alertaAposMin + 5)), 'vou-ligar', contact(acc, 1)) },
      { label: `${nome(acc, 1)} confirma "Está tudo bem"`, run: (s) => respond(advance(s, at(acc, s, acc.checkin.alertaAposMin + 12)), 'tudo-bem', contact(acc, 1)) },
    ],
  },
  {
    id: 'ajuda',
    titulo: 'Pedido de AJUDA',
    descricao: 'A pessoa escreve "AJUDA" e toda a rede recebe na hora; alguém assume.',
    hipotese: 'Alerta quando pede ajuda é a função mais valorizada (22 de 26).',
    steps: (acc) => [
      aceitar,
      { label: 'Pessoa escreve AJUDA às 15h', run: (s) => sendText(advance(s, new Date(s.now).setHours(15, 0, 0, 0)), 'AJUDA, caí na cozinha') },
      { label: `${nome(acc, 0)} toca "Vou ligar"`, run: (s) => respond(advance(s, s.now + 2 * MIN), 'vou-ligar', contact(acc, 0)) },
      { label: `${nome(acc, 0)} informa "Precisou de ajuda"`, run: (s) => respond(advance(s, s.now + 10 * MIN), 'precisou-ajuda', contact(acc, 0)) },
    ],
  },
  {
    id: 'recusa',
    titulo: 'Convite recusado',
    descricao: 'A pessoa cuidada ainda não aceita; a pessoa de apoio recebe a dica de conversa.',
    hipotese: 'Consentimento é a maior fricção da jornada.',
    steps: () => [{ label: 'Pessoa toca "Agora não"', run: (s) => respond(s, 'nao-quero') }],
  },
];
