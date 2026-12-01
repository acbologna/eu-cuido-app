import { describe, expect, it } from 'vitest';
import { demoAccount } from './mock';
import { formatPhone, isValidBrMobile, toE164, validateAccount, validateCheckin } from './validation';
import { importAccountJson, exportAccountJson, loadAccount, saveAccount, type StorageLike } from './storage';

describe('telefone', () => {
  it('aceita celulares brasileiros com e sem +55', () => {
    expect(isValidBrMobile('(11) 98765-4321')).toBe(true);
    expect(isValidBrMobile('+55 11 98765-4321')).toBe(true);
    expect(isValidBrMobile('11 8765-4321')).toBe(false);
    expect(toE164('11987654321')).toBe('+5511987654321');
    expect(formatPhone('+5511987654321')).toBe('+55 (11) 98765-4321');
  });
});

describe('validação', () => {
  it('a conta demo é válida', () => {
    expect(validateAccount(demoAccount())).toEqual({});
  });

  it('exige consentimento LGPD, rede de apoio e respeita limites do plano', () => {
    const acc = { ...demoAccount(), consentimentoLGPD: false, plano: 'essencial' as const };
    const e = validateAccount(acc);
    expect(e.consentimentoLGPD).toBeDefined();
    expect(e.plano).toContain('até 2 contatos');
    expect(validateAccount({ ...demoAccount(), rede: [] }).rede).toBeDefined();
  });

  it('o alerta à rede deve vir depois do lembrete e o 2º horário depois do 1º', () => {
    const c = demoAccount().checkin;
    expect(validateCheckin({ ...c, toleranciaMin: 60, alertaAposMin: 30 }).alertaAposMin).toBeDefined();
    expect(validateCheckin({ ...c, frequencia: '2x', horarios: ['19:00', '09:00'] }).horarios).toBeDefined();
    expect(validateCheckin({ ...c, frequencia: 'atencao', horarios: [] })).toEqual({});
  });
});

describe('storage', () => {
  it('salva, carrega e importa/exporta JSON', () => {
    const mem = new Map<string, string>();
    const storage: StorageLike = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
    const acc = demoAccount();
    expect(saveAccount(acc, storage)).toBe(true);
    expect(loadAccount(storage)?.pessoa.apelido).toBe('Dona Maria');
    expect(importAccountJson(exportAccountJson(acc))?.id).toBe(acc.id);
    expect(importAccountJson('{"x":1}')).toBeNull();
  });
});

import { parseRichLine } from './richText';
describe('richText', () => {
  it('separa negrito e itálico', () => {
    expect(parseRichLine('Tome *Losartana* _agora_')).toEqual([
      { text: 'Tome ' },
      { text: 'Losartana', bold: true, italic: false, strike: false },
      { text: ' ' },
      { text: 'agora', bold: false, italic: true, strike: false },
    ]);
  });
});
