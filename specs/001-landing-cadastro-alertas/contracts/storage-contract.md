# Contrato: persistência local compartilhada

Implementação: `packages/core/src/storage.ts`.

- **Chave**: `eu-cuido:account:v1` em `localStorage`.
- **Valor**: JSON de `Account` (ver data-model.md). Telefones em E.164.
- **Leitura**: `loadAccount()` devolve `null` se ausente, inválido ou se o storage estiver bloqueado.
  Validação estrutural mínima: `id`, `responsavel`, `pessoa`, `checkin`, `rede[]`, `lembretes[]`.
- **Escrita**: `saveAccount(acc)` atualiza `atualizadoEm` e notifica pelo `BroadcastChannel('eu-cuido')`
  (`{ type: 'account-updated' }`). Outras abas também recebem o evento `storage`.
- **Assinatura**: `onAccountChange(cb)` → função de cancelamento.
- **Exportar/importar**: `exportAccountJson` / `importAccountJson` (mesmo formato).
- **Versionamento**: mudança incompatível ⇒ nova chave (`:v2`) com migração explícita.
- **Publicação**: landing em `/` e simulador em `/simulador/` na mesma origem.
