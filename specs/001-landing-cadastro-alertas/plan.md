# Plano de implementação: Landing page de cadastro e configuração dos alertas

**Branch**: `001-landing-cadastro-alertas` | **Data**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

## Resumo
SPA em React + Vite publicada na raiz. Assistente de 6 etapas e painel. Regras de validação, catálogo
(perfis, planos, frequências) e persistência ficam no pacote compartilhado `@eu-cuido/core`, também usado
pelo simulador (feature 002).

## Contexto técnico
**Linguagem/Versão**: TypeScript 5.9 (strict) · **Dependências**: React 19, Vite 6 · **Armazenamento**:
localStorage (`eu-cuido:account:v1`) · **Testes**: Vitest 3 (core) + roteiro E2E manual/Playwright ·
**Plataforma**: navegador moderno, site estático · **Restrições**: sem backend; mesma origem do simulador.

## Constitution Check
| Princípio | Atende? | Observação |
|---|---|---|
| I. Núcleo primeiro | Sim | Etapa de check-in/escalonamento antes dos lembretes; lembretes opcionais. |
| II. Limites do produto | Sim | Seção "O que o Eu Cuido não faz", termo de consentimento e orientação 192/193. |
| III. Consentimento | Sim | Dica de conversa, LGPD obrigatório, convite/opt-in explicado. |
| IV. Anti-fadiga | Sim | Tolerância, modo pausa, resumo e relatório semanal configuráveis. |
| V. Evidência × hipótese | Sim | "n de N" na landing; preços e tempos marcados como teste. |
| VI. Motor puro | Sim | Validação e catálogo em `packages/core` com testes. |
| VII. Protótipo honesto | Sim | Faixa "protótipo acadêmico", dados só no navegador. |

## Estrutura
```
packages/core/src/      types.ts catalog.ts validation.ts mock.ts storage.ts
apps/landing/
  index.html  vite.config.ts
  src/App.tsx                 seções da landing + alternância cadastro/painel
  src/components/Signup.tsx   assistente de 6 etapas
  src/components/NetworkEditor.tsx  rede ordenável
  src/components/CheckinEditor.tsx  perfis, frequência, regras e linha do tempo
  src/components/ReminderList.tsx   lembretes opcionais
  src/components/Dashboard.tsx      painel (pausa, export/import, exclusão)
```

## Decisões (ver research.md)
- Monorepo npm workspaces; core consumido como fonte TypeScript (sem build intermediário).
- `base: './'` no build para funcionar em qualquer subcaminho (GitHub Pages).
- Em desenvolvimento, a landing faz proxy de `/simulador` para o servidor do simulador (porta 5174) para
  compartilhar a origem.

## Complexidade justificada
Nenhuma violação.
