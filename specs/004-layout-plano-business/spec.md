# Feature: Ajustes de layout da landing e plano Business

**Status**: implementada · **Pedido**: Alexandre, 2026-12-08

## Contexto
A landing precisa explicar melhor o que o Eu Cuido faz, apoiar o problema com dados públicos (no lugar dos depoimentos
da pesquisa exploratória) e abrir um canal para empresas: no plano Business a empresa contratante é quem cuida e envia
check-ups aos próprios clientes que autorizarem.

## Histórias
- **US1 (P1)**: O topo da landing não tem mais o botão "Começar"; "Meu painel" aparece só para quem já tem cadastro.
- **US2 (P1)**: Logo após o hero, a seção "O que o Eu Cuido faz por vocês" explica as funções (check-in, escalonamento,
  AJUDA, lembretes, painel/relatório, pausa), as principais vantagens e, no mesmo bloco, os limites do produto
  (princípio II), substituindo a seção separada "O que o Eu Cuido não faz".
- **US3 (P1)**: A seção "O que ouvimos de quem cuida" dá lugar a "Por que isso importa: os números oficiais", com fonte
  e link em cada número (IBGE Censo 2022, ELSI-Brasil/Ministério da Saúde, Ministério da Saúde).
- **US4 (P1)**: A grade de planos ganha o card Business, "A combinar", que leva a `#/empresas`.
- **US5 (P1)**: A página `#/empresas` apresenta o plano para empresas (a empresa é a cuidadora; o cliente autoriza no
  WhatsApp, vê quem é avisado e pode escrever PARAR) e traz o cadastro empresarial: criar, listar, editar e excluir
  solicitações de contato comercial, salvas só no navegador.

## Requisitos
- FR-001 Cadastro empresarial com empresa, CNPJ (dígitos verificadores), segmento, faixa de clientes, cidade (opcional),
  nome e cargo do contato, e-mail, telefone fixo ou celular com DDD, mensagem (até 1.000 caracteres) e autorização LGPD.
- FR-002 Regra, validação e CRUD em `packages/core/src/business.ts`, com relógio e gerador de id injetáveis e teste Vitest.
- FR-003 Persistência em `localStorage` na chave `eu-cuido:business-leads:v1`, separada da conta familiar.
- FR-004 O texto do consentimento deixa claro que os check-ups só vão a clientes com opt-in individual (princípio III).
- FR-005 Nenhum contato real é feito (princípio VII); a página diz isso.

## Fontes dos números (consultadas em 2026-12-08)
- 32,1 milhões de pessoas 60+ (15,8%): IBGE, Censo 2022, via Agência Gov/MDHC.
- 5,7 milhões de pessoas 60+ morando sozinhas: IBGE, Censo 2022 (divulgado em out/2024), via Estadão/IstoÉ.
- 20,9% de pessoas 60+ com queda no último ano; 39% delas com mais de uma: ELSI-Brasil, via Agência Gov (jun/2026).
- 9.592 mortes de idosos por queda em 2022 (4.816 em 2013): Ministério da Saúde, via BBC/Correio Braziliense.
