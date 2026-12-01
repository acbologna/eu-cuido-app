# Tarefas: Simulador de conversa no estilo WhatsApp

## Fase 1: Setup
- [x] T001 Criar `apps/whatsapp-sim` (Vite, base `/simulador/` no dev e `./` no build, saída `dist/simulador`)

## Fase 2: Fundação – motor (bloqueia as histórias)
- [x] T002 [P] Testes do motor em `packages/core/src/engine.test.ts` (opt-in, escalonamento, tardia, vou ligar, não consigo, AJUDA, pausa, 2 falsos, resumo, CSV)
- [x] T003 Agenda de check-ins/lembretes e laço cronológico em `packages/core/src/engine.ts`
- [x] T004 Ações `respond`, `sendText`, `requestCheckin`, `setPause`, `sendWeeklyReport` em `engine.ts`
- [x] T005 [P] Textos com variação diária e tom de cuidado em `packages/core/src/messages.ts`
- [x] T006 [P] Formatação *negrito*/_itálico_ em `packages/core/src/richText.ts`

## Fase 3: US1 – Duas pontas da conversa (P1) 🎯
- [x] T007 [US1] Componente de celular estilo mensageiro em `apps/whatsapp-sim/src/components/Phone.tsx`
- [x] T008 [US1] Layout com pessoa cuidada + rede com abas e não lidas em `apps/whatsapp-sim/src/App.tsx`

## Fase 4: US2 – Roteiros (P1)
- [x] T009 [P] [US2] Testes dos roteiros em `apps/whatsapp-sim/src/scenarios.test.ts`
- [x] T010 [US2] Seis roteiros em `apps/whatsapp-sim/src/scenarios.ts` e reprodução passo a passo/automática

## Fase 5: US3/US4 – Interação livre e relógio (P1)
- [x] T011 [US3] Botões e texto livre ligados ao motor
- [x] T012 [US4] Controles +5/+15/+1h, próximo evento e tempo acelerado

## Fase 6: US5/US6 – Evidências e ações da pessoa de apoio (P2)
- [x] T013 [US5] Métricas, linha do tempo e exportação CSV
- [x] T014 [US6] Pedir check-in, pausar/retomar, relatório semanal

## Fase 7: Polimento
- [x] T015 Abas responsivas no celular e tema escuro em `apps/whatsapp-sim/src/styles.css`
- [ ] T016 Gravar vídeo curto da demonstração para o Vídeo Pitch (entrega final)
- [ ] T017 Integração real com a API oficial do WhatsApp (fora do protótipo)
