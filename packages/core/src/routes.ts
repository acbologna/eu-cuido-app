import { PLANS } from './catalog';
import type { PlanId } from './types';

/**
 * Rotas da landing por hash (`#/cadastro`, `#/painel`, `#/empresas`). Hash routing funciona no GitHub Pages
 * (base `/eu-cuido-app/`) e ao recarregar a página direto pelo link, sem configuração no servidor.
 * Âncoras comuns da landing (`#planos`, `#faq`) não começam com `#/` e continuam sendo a tela inicial.
 */
export type Route = { page: 'inicio' } | { page: 'cadastro'; plano?: PlanId } | { page: 'painel' } | { page: 'empresas' };

const isPlanId = (v: string | null): v is PlanId => PLANS.some((p) => p.id === v);

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#/, '');
  if (!h.startsWith('/')) return { page: 'inicio' };
  const [path, query = ''] = h.slice(1).split('?');
  const name = path.replace(/\/+$/, '').toLowerCase();
  if (name === 'cadastro') {
    const plano = new URLSearchParams(query).get('plano');
    return isPlanId(plano) ? { page: 'cadastro', plano } : { page: 'cadastro' };
  }
  if (name === 'painel') return { page: 'painel' };
  if (name === 'empresas') return { page: 'empresas' };
  return { page: 'inicio' };
}

export function routeHash(route: Route): string {
  switch (route.page) {
    case 'cadastro':
      return route.plano ? `#/cadastro?plano=${route.plano}` : '#/cadastro';
    case 'painel':
      return '#/painel';
    case 'empresas':
      return '#/empresas';
    default:
      return '';
  }
}
