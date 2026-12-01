# Constituição do Eu Cuido

<!--
Relatório de sincronização
Versão: 1.0.0 (ratificação inicial)
Princípios adicionados: I a VII
Templates verificados: .specify/templates/plan-template.md (Constitution Check), spec-template.md, tasks-template.md
-->

Base: Entregável Parcial 2 – EU CUIDO (Proposta de Valor e Business Model), MBA FIAP.
Proposta de valor: check-in diário pelo WhatsApp com alerta escalonado para a rede de apoio,
para filhos e familiares que não conseguem acompanhar de perto quem mora sozinho.

## Princípios

### I. Núcleo primeiro: check-in + escalonamento
O caso de uso prioritário é o check-in recorrente com escalonamento quando não há resposta
(19 de 26 valorizam a confirmação diária; 13 de 26, o aviso quando não responde). O pedido de
AJUDA é prioridade 2. Lembretes de medicamento e consulta são complemento e **não** podem ganhar
complexidade que concorra com o núcleo. Localização, smartwatch e conversa por IA estão fora de escopo.

### II. Limites do produto são requisitos (NÃO NEGOCIÁVEL)
O Eu Cuido não diagnostica, não substitui contato humano, não garante prevenção, não atende
emergência e não aciona terceiros sem consentimento e regras claras. Toda tela ou mensagem que
toca situação crítica orienta SAMU 192 / Bombeiros 193 e deixa explícito que o serviço não aciona
emergência.

### III. Consentimento e autonomia da pessoa cuidada (NÃO NEGOCIÁVEL)
Nada é enviado à pessoa cuidada antes do opt-in no WhatsApp. Ela vê quem pode ser avisado, pode
recusar e pode escrever PARAR a qualquer momento. O tom das mensagens é de cuidado, não de
controle. Consentimento LGPD da pessoa de apoio é obrigatório no cadastro.

### IV. Anti-fadiga de alarme
Todo fluxo de alerta precisa de: janela de tolerância configurável, cancelamento por resposta
tardia, modo pausa, fechamento do incidente (falso ou real) e medição da taxa de alarme falso e do
tempo até a primeira confirmação humana.

### V. Evidência × hipótese explícitas
Números de pesquisa aparecem como "n de N". Parâmetros sem evidência (tempos, preços R$ 19,90 /
29,90 / 49,90) são tratados como hipóteses de teste e marcados como tal na interface e na
documentação. O protótipo não apresenta respostas geradas por IA como validação de usuário.

### VI. Motor puro e testável
A regra de negócio (agenda, escalonamento, métricas) vive em `packages/core`, sem dependência de
UI, rede ou relógio real. Toda regra nova chega com teste automatizado (Vitest) antes de ir para
a interface.

### VII. Protótipo honesto e simples
Sem backend nem envio real: dados ficam no navegador (localStorage), o simulador imita a interface
de um mensageiro e declara que não tem vínculo com o WhatsApp/Meta. Segurança: orientar a confiar
só no número verificado; variar o texto do check-in.

## Restrições técnicas
- TypeScript estrito, React 19, Vite 6, npm workspaces.
- Landing publicada em `/` e simulador em `/simulador/` na mesma origem.
- Acessibilidade: rótulos em todos os campos, foco visível, contraste AA, layout funcional em 360 px.
- Idioma da interface: português do Brasil.

## Fluxo de desenvolvimento (Spec-Driven, spec-kit)
`/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` → `/speckit.implement`.
Cada feature vive em `specs/NNN-nome/` com `spec.md`, `plan.md`, `tasks.md` e artefatos de apoio.
Mudanças que contrariem um princípio exigem emenda desta constituição.

## Governança
Esta constituição prevalece sobre outras práticas do repositório. Emendas: PR com justificativa,
incremento de versão (MAJOR remove/redefine princípio, MINOR adiciona, PATCH esclarece) e
atualização dos templates afetados.

**Versão**: 1.0.0 | **Ratificada**: 2026-12-01 | **Última emenda**: 2026-12-01
