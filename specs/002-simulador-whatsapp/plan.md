# Plano de implementação: Simulador de conversa

**Branch**: `002-simulador-whatsapp` | **Data**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

## Resumo
App React separado publicado em `/simulador/`. Um motor puro (`packages/core/src/engine.ts`) recebe a conta e um
relógio simulado e devolve um novo estado imutável com mensagens por conversa, ocorrências de check-in, incidentes,
métricas e log. A UI só renderiza o estado e chama `advance`, `respond`, `sendText`, `requestCheckin`, `setPause`
e `sendWeeklyReport`.

## Contexto técnico
TypeScript 5.9 · React 19 · Vite 6 · Vitest 3 · sem backend · lê `eu-cuido:account:v1` (mesma origem).

## Constitution Check
| Princípio | Atende? | Observação |
|---|---|---|
| I. Núcleo primeiro | Sim | Roteiros focam check-in, escalonamento e AJUDA. |
| II. Limites | Sim | Orientação 192/193 e "não acionamos emergência" nas mensagens. |
| III. Consentimento | Sim | Convite com opt-in, "Agora não" e PARAR. |
| IV. Anti-fadiga | Sim | Resposta tardia cancela, pausa, fechamento falso/real, sugestão após 2 falsos, métricas. |
| V. Evidência × hipótese | Sim | Cada roteiro mostra a hipótese; métricas exportáveis. |
| VI. Motor puro | Sim | `engine.ts` sem UI/relógio; 20 testes de motor + testes dos roteiros. |
| VII. Honesto | Sim | Aviso de simulação e sem vínculo com a Meta. |

## Estrutura
```
packages/core/src/engine.ts      agenda, escalonamento, ações, métricas, CSV
packages/core/src/messages.ts    textos (variação diária do check-in)
packages/core/src/richText.ts    *negrito* _itálico_
apps/whatsapp-sim/src/App.tsx            layout, controles, métricas, log
apps/whatsapp-sim/src/components/Phone.tsx   celular estilo mensageiro
apps/whatsapp-sim/src/scenarios.ts       roteiros de demonstração (+ testes)
```

## Decisões
- Estado imutável (clone por ação) para facilitar desfazer/reiniciar e testar.
- Processamento cronológico: `advance` recalcula o próximo evento vencido em laço, garantindo ordem correta mesmo
  ao pular horas.
- "Tempo até alertar" contado do check-in; "Vou ligar" adia o próximo contato por um intervalo.
