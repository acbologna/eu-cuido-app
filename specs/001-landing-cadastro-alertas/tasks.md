# Tarefas: Landing page de cadastro e configuração dos alertas

**Entrada**: `specs/001-landing-cadastro-alertas/` · Formato `[ID] [P?] [História] descrição`

## Fase 1: Setup
- [x] T001 Criar monorepo npm workspaces (`package.json`, `tsconfig.base.json`, `vitest.config.ts`)
- [x] T002 [P] Criar `packages/core` com `package.json`/`tsconfig.json`
- [x] T003 [P] Criar `apps/landing` com Vite + React (`vite.config.ts`, `index.html`, `src/main.tsx`)

## Fase 2: Fundação (bloqueia as histórias)
- [x] T004 Tipos do domínio em `packages/core/src/types.ts`
- [x] T005 [P] Catálogo (perfis, frequências, planos, emergência) em `packages/core/src/catalog.ts`
- [x] T006 [P] Testes de validação em `packages/core/src/validation.test.ts`
- [x] T007 Validações em `packages/core/src/validation.ts`
- [x] T008 [P] Persistência e sincronização entre abas em `packages/core/src/storage.ts`
- [x] T009 [P] Dados de exemplo em `packages/core/src/mock.ts`

## Fase 3: US1 – Entender a proposta (P1) 🎯
- [x] T010 [US1] Seções hero, evidências, como funciona, anti-fadiga, comparação, limites, planos, FAQ em `apps/landing/src/App.tsx`
- [x] T011 [P] [US1] Estilos responsivos e tema escuro em `apps/landing/src/styles.css`

## Fase 4: US2 – Cadastro guiado (P1)
- [x] T012 [US2] Assistente de 6 etapas em `apps/landing/src/components/Signup.tsx`
- [x] T013 [P] [US2] Campos com máscara de telefone em `apps/landing/src/components/Fields.tsx`
- [x] T014 [P] [US2] Rede de apoio ordenável em `apps/landing/src/components/NetworkEditor.tsx`

## Fase 5: US3 – Check-in e escalonamento (P1)
- [x] T015 [US3] Perfis, frequência, regras e linha do tempo em `apps/landing/src/components/CheckinEditor.tsx`

## Fase 6: US4 – Lembretes (P2)
- [x] T016 [US4] Lista e editor de lembretes em `apps/landing/src/components/ReminderList.tsx`

## Fase 7: US5 – Painel (P2)
- [x] T017 [US5] Painel com modo pausa, exportar/importar e exclusão em `apps/landing/src/components/Dashboard.tsx`

## Fase 8: Polimento
- [x] T018 Roteiro E2E (Playwright) do cadastro completo até o simulador (ver quickstart.md)
- [ ] T019 Lista de espera/pré-venda com preço para validar disposição a pagar (próxima etapa)
- [ ] T020 Teste de usabilidade com 3–5 pessoas de apoio reais e registro dos aprendizados (P04)

## Dependências
Fase 2 bloqueia 3–7. US1 e US2 podem andar em paralelo; US3 depende de T014 (prévia usa a rede).
