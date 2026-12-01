# Modelo de dados

Fonte da verdade no código: `packages/core/src/types.ts`.

## Account
| Campo | Tipo | Regras |
|---|---|---|
| id | string | gerado |
| responsavel | Responsible | obrigatório |
| pessoa | CaredPerson | obrigatório |
| rede | Contact[] | ≥ 1; ordem = ordem do escalonamento; ≤ limite do plano |
| perfil | 'tranquilo' \| 'atento' \| 'personalizado' | ajuste manual ⇒ personalizado |
| checkin | CheckinConfig | ver abaixo |
| lembretes | Reminder[] | ≤ limite do plano |
| resumo | 'diario' \| 'so-problemas' | diário só nos planos Família e Família+ |
| relatorioSemanal | boolean | |
| pausa? | Pause | modo pausa |
| plano | 'essencial' \| 'familia' \| 'familia-plus' | |
| consentimentoLGPD | boolean | deve ser `true` para concluir |
| conversouComPessoa | boolean | informativo (jornada, etapa 2) |
| criadoEm / atualizadoEm | ISO string | |
| demo? | boolean | dados de exemplo |

## Responsible (pessoa de apoio, pagante)
`nome` (≥ 2), `email` (válido), `telefone` (celular BR, E.164).

## CaredPerson (pessoa cuidada, usuária)
`nome`, `apelido` (como é chamada nas mensagens), `telefone` (E.164), `idade?` (0–120).

## Contact (rede de apoio)
`id`, `nome`, `telefone`, `parentesco`, `recebeResumo`.

## CheckinConfig
| Campo | Regras |
|---|---|
| frequencia | '1x' \| '2x' \| 'atencao' |
| horarios | 1 (1x) ou 2 (2x, crescentes) HH:MM; ignorado em 'atencao' |
| dias | Weekday[] (0 = domingo), ≥ 1 |
| toleranciaMin | ≥ 5 — etapa 1 (lembrete gentil) |
| alertaAposMin | > toleranciaMin — etapa 2 (contato principal), contado do check-in |
| intervaloContatosMin | ≥ 5 — etapa 3 (próximo contato) |
| lembreteEmAudio | só tem efeito no plano Família+ |
| orientacaoFinal | 'todos' \| 'principal' — etapa 4 (192/193) |

## Reminder (complemento)
`id`, `tipo` ('medicamento' \| 'consulta' \| 'personalizado'), `titulo`, `horario`, `dias`, `detalhe?`, `ativo`.
Não gera escalonamento.

## Pause
`inicio`, `fim` (ISO), `motivo`. Check-ins dentro do intervalo são pulados.

## Limites por plano
| Plano | Preço (teste) | Contatos | Lembretes | Resumo diário |
|---|---|---|---|---|
| Essencial | R$ 19,90 | 2 | 2 | não |
| Família | R$ 29,90 | 5 | 6 | sim |
| Família+ | R$ 49,90 | 8 | 20 | sim + áudio |
