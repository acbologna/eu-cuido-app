import { demoAccount, metrics } from '@eu-cuido/core';
import { describe, expect, it } from 'vitest';
import { initialState, SCENARIOS } from './scenarios';

const DAY = new Date(2026, 11, 7);

describe('roteiros de demonstração', () => {
  for (const sc of SCENARIOS) {
    it(`"${sc.titulo}" roda do início ao fim sem erro`, () => {
      const acc = demoAccount();
      let s = initialState(acc, DAY);
      for (const step of sc.steps(acc)) s = step.run(s);
      expect(s.messages.length).toBeGreaterThan(3);
    });
  }

  it('resultados esperados', () => {
    const acc = demoAccount();
    const run = (id: string) => SCENARIOS.find((x) => x.id === id)!.steps(acc).reduce((s, st) => st.run(s), initialState(acc, DAY));
    expect(metrics(run('tranquilo'))).toMatchObject({ checkinsRespondidos: 1, incidentes: 0 });
    expect(run('silencio').log.at(-1)!.tipo).toBe('orientacao-final');
    expect(metrics(run('tardia'))).toMatchObject({ falsos: 1, taxaAlarmeFalso: 100 });
    expect(run('vizinha').incidents[0]).toMatchObject({ encerradoPor: 'ct_cida', classificacao: 'falso' });
    expect(metrics(run('ajuda'))).toMatchObject({ pedidosAjuda: 1, reais: 1 });
    expect(run('recusa').optIn).toBe('recusado');
  });
});
