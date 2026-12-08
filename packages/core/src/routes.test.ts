import { describe, expect, it } from 'vitest';
import { parseRoute, routeHash } from './routes';

describe('rotas da landing', () => {
  it('tela inicial para hash vazio e âncoras da própria landing', () => {
    expect(parseRoute('')).toEqual({ page: 'inicio' });
    expect(parseRoute('#')).toEqual({ page: 'inicio' });
    expect(parseRoute('#planos')).toEqual({ page: 'inicio' });
    expect(parseRoute('#/qualquer-coisa')).toEqual({ page: 'inicio' });
  });

  it('cadastro com o plano escolhido, ignorando plano inválido', () => {
    expect(parseRoute('#/cadastro?plano=familia-plus')).toEqual({ page: 'cadastro', plano: 'familia-plus' });
    expect(parseRoute('#/cadastro/?plano=essencial')).toEqual({ page: 'cadastro', plano: 'essencial' });
    expect(parseRoute('#/cadastro?plano=ouro')).toEqual({ page: 'cadastro' });
    expect(parseRoute('#/cadastro')).toEqual({ page: 'cadastro' });
  });

  it('painel e ida e volta entre rota e hash', () => {
    expect(parseRoute('#/painel')).toEqual({ page: 'painel' });
    expect(parseRoute('#/empresas')).toEqual({ page: 'empresas' });
    for (const r of [{ page: 'inicio' }, { page: 'cadastro' }, { page: 'cadastro', plano: 'familia' }, { page: 'painel' }, { page: 'empresas' }] as const) {
      expect(parseRoute(routeHash(r))).toEqual(r);
    }
  });
});
