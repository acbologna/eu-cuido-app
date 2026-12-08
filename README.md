# Eu Cuido

Check-in diário pelo WhatsApp com alerta escalonado para a rede de apoio de quem mora sozinho.
Protótipo do projeto **EU CUIDO** (MBA FIAP · Empreendedorismo e Inovação / Startup One), construído a partir do
Entregável Parcial 2 (Proposta de Valor e Business Model) e organizado com **[spec-kit](https://github.com/github/spec-kit)**
(Spec-Driven Development).

**Acesse online:** [landing](https://acbologna.github.io/eu-cuido-app/) · [simulador de conversa](https://acbologna.github.io/eu-cuido-app/simulador/)

| App | Caminho | Para quê |
|---|---|---|
| Landing page | `apps/landing` → `/` | Proposta de valor e planos. Ao escolher um plano abre a página de **cadastro/configuração dos alertas** (`#/cadastro?plano=…`; pessoa cuidada, rede de apoio, check-in, escalonamento, lembretes) e, depois, o painel (`#/painel`, modo pausa, exportar/excluir). |
| Simulador de conversa | `apps/whatsapp-sim` → `/simulador/` | Interface no estilo WhatsApp para **demonstrações e testes com dados mockados**: as duas pontas da conversa, roteiros prontos, relógio simulado, métricas e log CSV. |
| Núcleo | `packages/core` | Modelo de dados, validações, persistência e o **motor de check-in e escalonamento** (puro e testado). |

> Protótipo: nenhuma mensagem real é enviada, não há backend e os dados ficam no navegador. O simulador não tem vínculo
> com o WhatsApp/Meta.

## Como rodar

Requer Node 20+.

```bash
npm install
npm test                 # testes do core e dos roteiros (Vitest)
npm run build            # gera dist/ (landing) e dist/simulador/
npm run preview          # http://localhost:4173  (landing e simulador na mesma origem)
```

Desenvolvimento com recarga automática (dois terminais):

```bash
npm run dev:simulador    # porta 5174
npm run dev:landing      # http://localhost:5173 (encaminha /simulador para a 5174)
```

A landing e o simulador compartilham o cadastro pelo `localStorage` (chave `eu-cuido:account:v1`) porque são servidos
na mesma origem. Sem cadastro salvo, o simulador usa dados de demonstração (Dona Maria, 78 anos; rede: filha, vizinha,
filho).

## O fluxo implementado (PDF, seção 03)

1. Check-in no horário escolhido (1×/dia, 2×/dia ou só em atenção), com "Estou bem" / "Preciso de ajuda".
2. Sem resposta após a tolerância: lembrete gentil (texto ou áudio no Família+).
3. Sem resposta até o tempo de alerta: contato principal, com "Consegui falar", "Vou ligar", "Não consigo".
4. Sem confirmação: próximo contato da rede, com contexto, a cada intervalo.
5. Ninguém confirma: orientação para ligar 192 (SAMU) / 193 (Bombeiros). O Eu Cuido não aciona emergência.
6. Fechamento: resposta tardia da pessoa ou "Está tudo bem"/"Precisou de ajuda" da rede encerram e registram alarme falso ou real.

Também: convite com opt-in e PARAR, comando AJUDA (rede inteira na hora), modo pausa, resumo diário, relatório semanal com
taxa de alarme falso e sugestão de ajuste após dois alarmes falsos seguidos.

## spec-kit

```
.specify/memory/constitution.md         princípios do projeto
.specify/templates/                     modelos de spec, plano e tarefas
specs/001-landing-cadastro-alertas/     spec, plan, research, data-model, contracts, quickstart, tasks
specs/002-simulador-whatsapp/           spec, plan, data-model, contracts, quickstart, tasks
specs/003-pagina-cadastro/              spec, tasks (cadastro em página própria)
specs/004-layout-plano-business/        spec, tasks (apresentação, dados oficiais e plano Business)
specs/005-business-beneficio/           spec, tasks (Business como benefício para pessoas cuidadoras)
specs/006-logo/                         spec, tasks (logo de coração com sorriso)
brand/                                  logo oficial (SVG) e notas da marca
```

Para usar os comandos `/speckit.*` no seu agente, instale o CLI e inicialize no repositório (mantém os arquivos acima):

```bash
uvx --from git+https://github.com/github/spec-kit.git specify init --here --ai claude
```

Próximas features seguem o fluxo `/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` → `/speckit.implement`,
criando `specs/003-...`.

## Publicação

O app está publicado no GitHub Pages:

- Landing: https://acbologna.github.io/eu-cuido-app/
- Simulador: https://acbologna.github.io/eu-cuido-app/simulador/

O workflow `.github/workflows/pages.yml` gera o build e publica `dist/` automaticamente a cada push na `main`; não é
preciso fazer nada manualmente. Também dá para publicar de novo pela aba *Actions → Publicar no GitHub Pages → Run
workflow*. Acompanhe as execuções em [Actions](https://github.com/acbologna/eu-cuido-app/actions/workflows/pages.yml).

Configuração do repositório (já feita):

- *Settings → Pages → Source*: **GitHub Actions**.
- Branch padrão: **main**.
- *Settings → Environments → github-pages*: regra de deploy liberando a branch **main**.
