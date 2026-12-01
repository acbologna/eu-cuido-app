# Contrato: motor de check-in e escalonamento

Módulo: `@eu-cuido/core` (`packages/core/src/engine.ts`). Funções puras: nunca alteram o estado recebido.

| Função | Entrada | Efeito |
|---|---|---|
| `createSim(account, startAt, { optInAceito? })` | conta, instante | Boas-vindas à rede; convite com botões Aceito/Agora não (ou ativo direto). |
| `advance(state, to)` | instante futuro | Executa em ordem: fim de pausa, check-ins, lembretes gentis, abertura de incidente, próximos contatos, lembretes de remédio, resumo das 20h. |
| `respond(state, action, chatId?, { messageId?, userText? })` | botão | Pessoa: aceito, nao-quero, estou-bem, ajuda, lembrete-ok. Rede: consegui-falar, vou-ligar, nao-consigo, tudo-bem, precisou-ajuda. |
| `sendText(state, text, chatId?)` | texto livre | Interpreta "estou bem", "AJUDA", "PARAR", "ACEITO"; senão, menu. |
| `requestCheckin(state)` | — | Check-in sob demanda (exige opt-in). |
| `setPause(state, pause \| undefined)` | pausa | Liga/desliga o modo pausa e avisa a pessoa. |
| `sendWeeklyReport(state)` | — | Relatório para a pessoa de apoio com taxa de alarme falso. |
| `nextEventAt(state)` | — | Próximo instante com algo a acontecer. |
| `metrics(state)` | — | checkins enviados/respondidos, incidentes, falsos, reais, taxa de alarme falso, tempo até 1ª resposta humana. |
| `logToCsv(state)` | — | CSV `data_hora,evento,conversa,incidente,detalhe`. |

## Garantias testadas (`engine.test.ts`)
- Sem opt-in, nenhum check-in é enviado; PARAR interrompe e avisa a pessoa de apoio.
- Sequência padrão: check-in → lembrete (T+tolerância) → contato 1 (T+alerta) → contatos seguintes a cada intervalo → orientação final.
- Resposta tardia encerra como falso e avisa quem foi alertado; escalada para.
- "Vou ligar" segura o próximo contato; "Não consigo" chama o próximo na hora.
- AJUDA avisa toda a rede na hora, mesmo sem check-in aberto.
- Pausa pula check-ins; 2 falsos seguidos geram sugestão de ajuste.
