# Feature: Cadastro e alertas em página própria

**Status**: implementada · **Pedido**: Alexandre, 2026-12-03

## Contexto
O assistente de cadastro e configuração dos alertas ficava no meio da landing page. A landing deve focar na proposta de
valor e levar a pessoa de apoio ao cadastro pela escolha do plano.

## Histórias
- **US1 (P1)**: Como pessoa de apoio, ao clicar em "Escolher <plano>" na landing, abro uma página só de cadastro com esse
  plano já marcado (posso trocar na última etapa).
- **US2 (P1)**: Ao concluir o cadastro, volto à tela inicial com um aviso de que o convite foi enviado e o Eu Cuido só
  começa depois do aceite (princípio III, consentimento).
- **US3 (P1)**: Ao desistir ("Desistir", "← Voltar ao início" ou a marca no topo), confirmo e volto à tela inicial sem salvar nada.
- **US4 (P2)**: Quem já tem cadastro acessa o painel por "Meu painel" no topo da landing; excluir o cadastro volta à tela inicial.

## Requisitos
- FR-001 Rotas por hash: `#/cadastro?plano=<id>` e `#/painel`; qualquer outro hash (âncoras `#planos`, `#faq`) é a tela inicial.
- FR-002 Funciona no GitHub Pages (`/eu-cuido-app/`) e ao recarregar a página direto pelo link, sem configuração de servidor.
- FR-003 Plano inválido na URL é ignorado (o assistente usa o padrão).
- FR-004 O parser de rotas fica em `packages/core/src/routes.ts`, com teste Vitest.
