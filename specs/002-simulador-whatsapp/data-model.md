# Modelo de dados do simulador

Usa `Account` da feature 001 ([data-model](../001-landing-cadastro-alertas/data-model.md)) e acrescenta o estado
da simulação (`packages/core/src/engine.ts`).

## SimState
`account`, `now`, `startedAt`, `lastScan`, `optIn` ('pendente' | 'aceito' | 'recusado' | 'parou'), `messages`,
`checkins`, `incidents`, `reminders`, `log`, `falsosSeguidos`, `ultimaRespostaEm?`, `pausaAtiva`.

## ChatMessage
`id`, `chatId` ('pessoa' | id do contato | 'responsavel'), `from` ('bot' | 'user'), `text`, `at`, `buttons?`,
`buttonsUsed?`, `audioSeconds?`, `checkinId?`, `incidentId?`, `reminderOccId?`.

## CheckinOcc
`id`, `scheduledAt`, `status` ('agendado' → 'aguardando' → 'respondido' | 'escalonado'; ou 'pulado-pausa' |
'sem-optin'), `reminded`, `sobDemanda`, `respondedAt?`, `incidentId?`.

## Incident
`id`, `origem` ('sem-resposta' | 'ajuda'), `checkinId?`, `abertoEm`, `proximoContato`, `contatosAlertados`,
`proximaEtapaEm`, `assumidoPor?`, `orientacaoFinalEm?`, `primeiraConfirmacaoHumanaEm?`, `status`
('aberto' | 'encerrado'), `classificacao?` ('falso' | 'real'), `encerradoPor?`, `encerradoEm?`.

## Máquina de estados do incidente
```
check-in ──(tolerância)──► lembrete ──(alertaApós)──► ABERTO: contato 1
ABERTO ──(intervalo / "Não consigo")──► contato n+1 ──…──► orientação final 192/193
ABERTO ──"Vou ligar"──► adia próximo contato 1 intervalo
ABERTO ──resposta da pessoa / "Consegui falar" / "Está tudo bem"──► ENCERRADO (falso)
ABERTO ──"Precisou de ajuda"──► ENCERRADO (real)
AJUDA ──► ABERTO com toda a rede alertada ──(intervalo)──► orientação final
```
