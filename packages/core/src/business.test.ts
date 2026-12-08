import { describe, expect, it } from 'vitest';
import {
  deleteBusinessLead,
  emptyBusinessLead,
  formatCnpj,
  isValidBrPhone,
  isValidCnpj,
  loadBusinessLeads,
  saveBusinessLead,
  validateBusinessLead,
  type BusinessLead,
} from './business';
import type { StorageLike } from './storage';

const memStorage = (): StorageLike => {
  const mem = new Map<string, string>();
  return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
};

const validLead = (): BusinessLead => ({
  ...emptyBusinessLead(),
  empresa: 'Clínica Bem Viver',
  cnpj: '11222333000181',
  segmento: 'saude',
  clientesEstimados: '51 a 500',
  contatoNome: 'Ana Souza',
  cargo: 'Coordenadora de cuidado',
  email: ' Ana@BemViver.com.br ',
  telefone: '(11) 3456-7890',
  consentimentoLGPD: true,
});

describe('CNPJ e telefone comercial', () => {
  it('valida dígitos verificadores e formata', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
    expect(isValidCnpj('00000000000000')).toBe(false);
    expect(isValidCnpj('123')).toBe(false);
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('aceita fixo e celular com DDD', () => {
    expect(isValidBrPhone('(11) 3456-7890')).toBe(true);
    expect(isValidBrPhone('(11) 98765-4321')).toBe(true);
    expect(isValidBrPhone('3456-7890')).toBe(false);
  });
});

describe('validação do cadastro empresarial', () => {
  it('um cadastro completo é válido', () => {
    expect(validateBusinessLead(validLead())).toEqual({});
  });

  it('exige empresa, CNPJ, contato e autorização LGPD', () => {
    const e = validateBusinessLead(emptyBusinessLead());
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['empresa', 'cnpj', 'contatoNome', 'cargo', 'email', 'telefone', 'consentimentoLGPD']));
  });
});

describe('CRUD local das solicitações', () => {
  it('cria, lista, atualiza e exclui', () => {
    const storage = memStorage();
    let t = 0;
    const opts = { storage, now: () => new Date(Date.UTC(2026, 11, 8, 12, t++)), newId: () => 'emp-1' };

    const created = saveBusinessLead(validLead(), opts);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.lead.id).toBe('emp-1');
    expect(created.lead.cnpj).toBe('11.222.333/0001-81');
    expect(created.lead.email).toBe('ana@bemviver.com.br');
    expect(created.lead.telefone).toBe('+551134567890');
    expect(loadBusinessLeads(storage)).toHaveLength(1);

    const updated = saveBusinessLead({ ...created.lead, cargo: 'Diretora' }, opts);
    expect(updated.ok && updated.lead.cargo).toBe('Diretora');
    expect(updated.ok && updated.lead.criadoEm).toBe(created.lead.criadoEm);
    expect(updated.ok && updated.lead.atualizadoEm).not.toBe(created.lead.criadoEm);
    expect(loadBusinessLeads(storage)).toHaveLength(1);

    expect(deleteBusinessLead('emp-1', storage)).toBe(true);
    expect(deleteBusinessLead('emp-1', storage)).toBe(false);
    expect(loadBusinessLeads(storage)).toEqual([]);
  });

  it('modalidade benefício guarda o critério; modalidade direta descarta', () => {
    const storage = memStorage();
    const criterio = 'Clientes do plano Sênior com familiar de 60+ morando sozinho';
    const beneficio = saveBusinessLead({ ...validLead(), modalidade: 'beneficio', criterioElegibilidade: ` ${criterio} ` }, { storage, newId: () => 'a' });
    expect(beneficio.ok && beneficio.lead.criterioElegibilidade).toBe(criterio);
    const direto = saveBusinessLead({ ...validLead(), modalidade: 'direto', criterioElegibilidade: criterio }, { storage, newId: () => 'b' });
    expect(direto.ok && direto.lead.criterioElegibilidade).toBe('');
    expect(validateBusinessLead({ ...validLead(), modalidade: 'x' as never }).modalidade).toBeDefined();
  });

  it('completa campos novos em solicitações salvas antes da modalidade', () => {
    const storage = memStorage();
    storage.setItem('eu-cuido:business-leads:v1', JSON.stringify([{ id: 'old', empresa: 'Antiga', email: 'a@b.com' }]));
    const [old] = loadBusinessLeads(storage);
    expect(old.modalidade).toBe('beneficio');
    expect(old.criterioElegibilidade).toBe('');
  });

  it('não salva cadastro inválido e ignora lixo no armazenamento', () => {
    const storage = memStorage();
    const r = saveBusinessLead({ ...validLead(), consentimentoLGPD: false }, { storage });
    expect(r.ok).toBe(false);
    storage.setItem('eu-cuido:business-leads:v1', '{quebrado');
    expect(loadBusinessLeads(storage)).toEqual([]);
  });
});
