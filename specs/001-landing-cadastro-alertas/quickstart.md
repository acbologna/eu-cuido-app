# Quickstart: landing

```bash
npm install
npm run dev:simulador   # terminal 1 (porta 5174)
npm run dev:landing     # terminal 2 → http://localhost:5173 (proxy de /simulador)
```

Roteiro de validação manual:
1. Abrir `/`, rolar até "Cadastro e configuração dos alertas".
2. Preencher com dados válidos (ou "Preencher com dados de exemplo").
3. Na etapa "Rede de apoio", usar "+ Eu como contato principal" e adicionar um vizinho; reordenar com ▲▼.
4. Na etapa "Check-in e alertas", escolher "Atento" e conferir a linha do tempo.
5. Tentar concluir sem o consentimento LGPD (deve bloquear); marcar e concluir.
6. No painel, ativar "3 dias (viagem)" no modo pausa e depois "Retomar agora".
7. Clicar "Testar no simulador": o simulador mostra "Cadastro da landing".

Build de demonstração: `npm run build && npm run preview` → http://localhost:4173
