# Tarefas: Cadastro e alertas em página própria

- [x] T001 [P] Testes do parser de rotas em `packages/core/src/routes.test.ts`
- [x] T002 Parser `parseRoute`/`routeHash` em `packages/core/src/routes.ts`
- [x] T003 [US1] Página `apps/landing/src/AccountPage.tsx` (cadastro com plano pré-selecionado e painel)
- [x] T004 [US1] Botões "Escolher <plano>" e CTAs da landing levam a `#/cadastro?plano=<id>` / `#planos` em `apps/landing/src/App.tsx`
- [x] T005 [US2][US3] Concluir ou desistir volta à tela inicial (com aviso ao concluir)
- [x] T006 [US4] "Meu painel" leva a `#/painel`; excluir volta à tela inicial
- [x] T007 Verificação manual com Playwright servindo `dist/` em `/eu-cuido-app/` (escolher plano, recarregar, desistir, concluir, painel, excluir)
