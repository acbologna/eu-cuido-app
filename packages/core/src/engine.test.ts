import { describe, expect, it } from 'vitest';
import {
  advance,
  checkinTimesBetween,
  createSim,
  interpretText,
  logToCsv,
  metrics,
  nextEventAt,
  PERSON_CHAT,
  requestCheckin,
  respond,
  sendText,
  sendWeeklyReport,
  setPause,
  type SimState,
} from './engine';
import { demoAccount } from './mock';
import type { Account } from './types';

const MIN = 60_000;
// Segunda-feira, 7/12/2026, 07:00 local.
const BASE = new Date(2026, 11, 7, 7, 0, 0, 0).getTime();
const at = (h: number, m = 0, dayOffset = 0) => {
  const d = new Date(BASE);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};

/** Demo: check-in 09:00, tolerância 30, alerta em 60, intervalo 20; rede = Ana, Cida, João. */
function acc(patch: Partial<Account> = {}): Account {
  return { ...demoAccount(), lembretes: [], ...patch };
}
const start = (a = acc()) => createSim(a, BASE, { optInAceito: true });
const tipos = (s: SimState) => s.log.map((l) => l.tipo);
const lastIn = (s: SimState, chat: string) => s.messages.filter((m) => m.chatId === chat).at(-1)!;

describe('agenda', () => {
  it('gera check-ins 1x/2x por dia e nenhum em "só em atenção"', () => {
    const a = acc();
    expect(checkinTimesBetween(a, BASE, at(7, 0, 2))).toEqual([at(9), at(9, 0, 1)]);
    const dois = acc({ checkin: { ...a.checkin, frequencia: '2x', horarios: ['09:00', '19:00'] } });
    expect(checkinTimesBetween(dois, BASE, at(23))).toEqual([at(9), at(19)]);
    const atencao = acc({ checkin: { ...a.checkin, frequencia: 'atencao' } });
    expect(checkinTimesBetween(atencao, BASE, at(7, 0, 7))).toEqual([]);
  });
});

describe('convite e opt-in', () => {
  it('não envia check-in antes do aceite; depois do aceite, envia', () => {
    let s = createSim(acc(), BASE);
    expect(lastIn(s, PERSON_CHAT).buttons?.map((b) => b.action)).toEqual(['aceito', 'nao-quero']);
    s = advance(s, at(9, 5));
    expect(tipos(s)).not.toContain('checkin-enviado');
    s = respond(s, 'aceito');
    s = advance(s, at(9, 5, 1));
    expect(tipos(s)).toContain('checkin-enviado');
  });

  it('recusa avisa a pessoa de apoio com dica de conversa', () => {
    const s = respond(createSim(acc(), BASE), 'nao-quero');
    expect(lastIn(s, 'ct_ana').text).toContain('não é vigilância, é cuidado');
  });

  it('PARAR interrompe os check-ins e avisa a família', () => {
    let s = sendText(start(), 'quero PARAR');
    expect(s.optIn).toBe('parou');
    expect(lastIn(s, 'ct_ana').text).toContain('PARAR');
    s = advance(s, at(10));
    expect(tipos(s)).not.toContain('checkin-enviado');
  });
});

describe('escalonamento (fluxo-padrão)', () => {
  it('check-in → lembrete → contato principal → próximo → orientação final, na ordem', () => {
    const s = advance(start(), at(11));
    expect(tipos(s)).toEqual(['checkin-enviado', 'lembrete-checkin', 'incidente-aberto', 'contato-alertado', 'contato-alertado', 'contato-alertado', 'orientacao-final']);
    const alertas = s.log.filter((l) => l.tipo === 'contato-alertado');
    expect(alertas.map((l) => l.chatId)).toEqual(['ct_ana', 'ct_cida', 'ct_joao']);
    expect(alertas.map((l) => l.at)).toEqual([at(10), at(10, 20), at(10, 40)]);
    expect(s.log.at(-1)!.at).toBe(at(11));
    expect(lastIn(s, 'ct_cida').text).toContain('192');
    // Segundo alerta traz contexto de quem já foi avisado.
    expect(s.messages.find((m) => m.chatId === 'ct_cida' && m.text.startsWith('⚠️'))!.text).toContain('Já avisamos: Ana');
  });

  it('resposta antes do lembrete encerra o check-in sem alerta', () => {
    let s = advance(start(), at(9, 10));
    s = respond(s, 'estou-bem');
    s = advance(s, at(12));
    expect(tipos(s)).toEqual(['checkin-enviado', 'checkin-respondido']);
    expect(metrics(s).taxaResposta).toBe(100);
  });

  it('resposta tardia cancela a escalada e avisa quem já foi alertado (alarme falso)', () => {
    let s = advance(start(), at(10, 5));
    s = respond(s, 'estou-bem');
    expect(s.incidents[0]).toMatchObject({ status: 'encerrado', classificacao: 'falso', encerradoPor: PERSON_CHAT });
    expect(lastIn(s, 'ct_ana').text).toContain('está tudo bem');
    s = advance(s, at(12));
    expect(s.log.filter((l) => l.tipo === 'contato-alertado')).toHaveLength(1);
  });

  it('"Vou ligar" segura o próximo contato por um intervalo; "Está tudo bem" encerra', () => {
    let s = advance(start(), at(10, 2));
    s = respond(s, 'vou-ligar', 'ct_ana');
    s = advance(s, at(10, 20));
    expect(s.log.filter((l) => l.tipo === 'contato-alertado')).toHaveLength(1);
    s = respond(s, 'tudo-bem', 'ct_ana');
    expect(s.incidents[0]).toMatchObject({ status: 'encerrado', classificacao: 'falso', encerradoPor: 'ct_ana' });
    expect(metrics(s).tempoMedioConfirmacaoMin).toBe(2);
  });

  it('"Não consigo" chama o próximo contato na hora', () => {
    let s = advance(start(), at(10, 1));
    s = respond(s, 'nao-consigo', 'ct_ana');
    const alertas = s.log.filter((l) => l.tipo === 'contato-alertado');
    expect(alertas.map((l) => [l.chatId, l.at])).toEqual([
      ['ct_ana', at(10)],
      ['ct_cida', at(10, 1)],
    ]);
  });

  it('"Precisou de ajuda" registra incidente real', () => {
    let s = advance(start(), at(10, 30));
    s = respond(s, 'precisou-ajuda', 'ct_cida');
    expect(s.incidents[0].classificacao).toBe('real');
    expect(lastIn(s, 'ct_ana').text).toContain('precisou de ajuda');
    expect(metrics(s)).toMatchObject({ reais: 1, falsos: 0, taxaAlarmeFalso: 0 });
  });

  it('dois alarmes falsos seguidos geram sugestão de ajuste para a pessoa de apoio', () => {
    let s = advance(start(), at(10, 5));
    s = respond(s, 'estou-bem');
    s = advance(s, at(10, 5, 1));
    s = respond(s, 'estou-bem');
    expect(tipos(s)).toContain('sugestao-ajuste');
    expect(s.messages.some((m) => m.chatId === 'ct_ana' && m.text.includes('dois alarmes falsos seguidos'))).toBe(true);
  });
});

describe('AJUDA, pausa e check-in sob demanda', () => {
  it('AJUDA avisa a rede inteira na hora, mesmo sem check-in aberto', () => {
    const s = sendText(start(), 'socorro, caí');
    expect(tipos(s)).toEqual(['pedido-ajuda']);
    for (const id of ['ct_ana', 'ct_cida', 'ct_joao']) expect(lastIn(s, id).text).toContain('AJUDA');
    expect(lastIn(s, PERSON_CHAT).text).toContain('192');
  });

  it('modo pausa pula check-ins e avisa a pessoa quando termina', () => {
    let s = start();
    s = setPause(s, { inicio: new Date(BASE).toISOString(), fim: new Date(at(12, 0, 1)).toISOString(), motivo: 'viagem' });
    s = advance(s, at(9, 30, 2));
    expect(s.checkins.filter((c) => c.status === 'pulado-pausa')).toHaveLength(2);
    expect(tipos(s)).toContain('checkin-enviado');
    expect(s.messages.some((m) => m.text.includes('modo pausa terminou'))).toBe(true);
  });

  it('check-in sob demanda funciona no modo "só em atenção"', () => {
    const a = acc();
    let s = start(acc({ checkin: { ...a.checkin, frequencia: 'atencao' } }));
    s = advance(s, at(15));
    expect(tipos(s)).toEqual([]);
    s = requestCheckin(s);
    expect(lastIn(s, PERSON_CHAT).text).toContain('pediu para saber');
    s = advance(s, s.now + 60 * MIN);
    expect(tipos(s)).toContain('incidente-aberto');
  });
});

describe('lembretes, resumo e relatórios', () => {
  it('lembrete de remédio é enviado e não gera escalonamento', () => {
    let s = start(demoAccount());
    s = advance(s, at(8, 1));
    expect(lastIn(s, PERSON_CHAT).text).toContain('Losartana');
    s = respond(s, 'lembrete-ok', PERSON_CHAT, { messageId: lastIn(s, PERSON_CHAT).id });
    expect(tipos(s)).toEqual(['lembrete-enviado', 'lembrete-ok']);
  });

  it('resumo diário às 20h para quem recebe resumo', () => {
    let s = advance(start(), at(9, 5));
    s = respond(s, 'estou-bem');
    s = advance(s, at(20, 1));
    expect(lastIn(s, 'ct_ana').text).toContain('Respondeu 1 de 1');
    expect(s.messages.some((m) => m.chatId === 'ct_cida' && m.text.startsWith('📋'))).toBe(false);
  });

  it('relatório semanal e CSV do log', () => {
    let s = advance(start(), at(10, 5));
    s = respond(s, 'estou-bem');
    s = sendWeeklyReport(s);
    expect(lastIn(s, 'ct_ana').text).toContain('1 estava bem');
    const csv = logToCsv(s).split('\n');
    expect(csv[0]).toBe('data_hora,evento,conversa,incidente,detalhe');
    expect(csv.length).toBe(s.log.length + 1);
  });

  it('nextEventAt aponta a próxima etapa', () => {
    let s = start();
    expect(nextEventAt(s)).toBe(at(9));
    s = advance(s, at(9));
    expect(nextEventAt(s)).toBe(at(9, 30));
  });
});

describe('texto livre', () => {
  it('interpreta respostas comuns', () => {
    expect(interpretText('Tô bem, obrigada')).toBe('estou-bem');
    expect(interpretText('AJUDA')).toBe('ajuda');
    expect(interpretText('parar')).toBe('parar');
    expect(interpretText('Aceito')).toBe('aceito');
    expect(interpretText('qual a previsão do tempo?')).toBeNull();
  });

  it('"estou bem" digitado responde o check-in com a bolha do texto original', () => {
    let s = advance(start(), at(9, 3));
    s = sendText(s, 'Estou bem sim!');
    expect(tipos(s).at(-1)).toBe('checkin-respondido');
    expect(s.messages.filter((m) => m.from === 'user').map((m) => m.text)).toEqual(['Estou bem sim!']);
  });
});
