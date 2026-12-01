# Especificação de Feature: Landing page de cadastro e configuração dos alertas

**Branch**: `001-landing-cadastro-alertas`  **Criada em**: 2026-12-01  **Status**: Implementada (protótipo)
**Entrada**: "Uma landing page para cadastramento e configuração dos alertas" do Eu Cuido, com base no
Entregável Parcial 2 (Proposta de Valor e Business Model).

## Contexto
A pessoa de apoio (cliente pagante, 30–59 anos, 13 de 26 moram em outra cidade) usa um site para assinar,
criar a conta, cadastrar a pessoa cuidada e a rede de apoio, definir a frequência do check-in, os lembretes
e as regras de escalonamento. A pessoa cuidada só interage pelo WhatsApp (feature 002 simula isso).

## Cenários de usuário e testes

### História 1 – Entender a proposta e confiar (P1)
Como pessoa de apoio, quero entender em poucos segundos o que o Eu Cuido faz, o que **não** faz e por que é
diferente do grupo da família, para decidir testar.
**Por que P1**: a jornada começa com desconfiança ("funciona mesmo?"); a oportunidade é explicação
transparente dos limites e prova social.
**Teste independente**: abrir `/` e verificar hero, evidências "n de N", passo a passo do escalonamento,
comparação com alternativas, limites do produto, planos e FAQ.
**Cenários de aceite**:
1. **Dado** um visitante, **Quando** abre a landing, **Então** vê a proposta "transformar o silêncio em um alerta
   organizado", um CTA para configurar e um CTA para a demonstração.
2. **Dado** a seção de limites, **Então** está escrito que o serviço não diagnostica, não atende emergência e orienta
   ligar 192/193.

### História 2 – Cadastro guiado com consentimento (P1)
Como pessoa de apoio, quero cadastrar meus dados, a pessoa cuidada e a rede de apoio em etapas curtas.
**Teste independente**: completar o assistente com dados válidos e ver o painel.
**Cenários de aceite**:
1. **Dado** o passo "Você", **Quando** informo e-mail ou celular inválido, **Então** vejo o erro no campo e não avanço.
2. **Dado** o passo "Quem você cuida", **Então** vejo a dica de conversa ("não é vigilância, é cuidado") e posso marcar
   que já conversei.
3. **Dado** o passo "Rede de apoio", **Quando** não há contatos, **Então** não avanço; **Quando** reordeno, **Então** o
   primeiro vira "contato principal".
4. **Dado** o passo final, **Quando** não aceito o termo LGPD, **Então** o cadastro não é concluído.

### História 3 – Configurar check-in e escalonamento (P1)
Como pessoa de apoio, quero escolher um perfil pronto ("Tranquilo" ou "Atento") e ajustar horário, frequência,
tolerância, tempo até alertar e intervalo entre contatos, vendo uma prévia de como o escalonamento vai acontecer.
**Por que P1**: é o núcleo da proposta (seção 03 do PDF) e "configurar demais cansa".
**Cenários de aceite**:
1. **Dado** o perfil "Atento", **Então** a frequência é 2×/dia (09:00 e 19:00), tolerância 30 min, alerta em 60 min.
2. **Dado** tolerância ≥ tempo até alertar, **Então** vejo erro "O alerta à rede deve vir depois do lembrete".
3. **Dado** qualquer configuração, **Então** a linha do tempo mostra horário do check-in, do lembrete, de cada contato
   na ordem e da orientação final 192/193.
4. **Dado** frequência "Só em atenção", **Então** não há horário de check-in e a prévia usa "T + n min".

### História 4 – Lembretes opcionais (P2)
Como pessoa de apoio, quero adicionar lembretes de remédio ou consulta, sabendo que são complemento.
**Cenário**: o passo pode ser pulado; o plano limita a quantidade.

### História 5 – Painel e ajustes contínuos (P2)
Como pessoa de apoio, depois do cadastro quero ver um resumo, ajustar regras, ativar o **modo pausa**
(hoje, 3 dias, 7 dias), exportar/importar a configuração, excluir tudo e abrir o simulador.

### Casos de borda
- localStorage indisponível (aba anônima/bloqueio): a página funciona, só não persiste.
- Telefone com ou sem +55, com máscara: normalizado para E.164.
- Plano Essencial com mais de 2 contatos: bloqueia a conclusão com mensagem do limite.
- Edição em outra aba: a landing e o simulador recebem a atualização (BroadcastChannel/`storage`).

## Requisitos

### Requisitos funcionais
- **RF-001**: A landing DEVE apresentar proposta, evidências da pesquisa como "n de N", funcionamento, medidas
  anti-fadiga, comparação com alternativas, limites do produto, planos (R$ 19,90 / 29,90 / 49,90, marcados como
  preços em teste) e FAQ (golpe, identidade da resposta, LGPD).
- **RF-002**: O cadastro DEVE ter 6 etapas: Você, Quem você cuida, Rede de apoio, Check-in e alertas, Lembretes, Plano.
- **RF-003**: Validar nome, e-mail, celular brasileiro com DDD, horários HH:MM, dias, tempos (tolerância ≥ 5,
  alerta > tolerância, intervalo ≥ 5) e limites do plano.
- **RF-004**: A rede de apoio DEVE ser ordenável; a ordem define o escalonamento; o primeiro é o contato principal.
- **RF-005**: Frequência configurável: 1×/dia, 2×/dia ou só em atenção.
- **RF-006**: Perfis padrão "Tranquilo" e "Atento"; qualquer ajuste muda o perfil para "Personalizado".
- **RF-007**: Lembrete em áudio só no plano Família+; orientação final para toda a rede ou só o principal.
- **RF-008**: Resumo para a família: diário (20h) ou só quando houver problema.
- **RF-009**: Consentimento LGPD obrigatório, com texto dos limites do produto.
- **RF-010**: Persistir a conta no navegador sob a chave `eu-cuido:account:v1` (ver contracts/storage-contract.md).
- **RF-011**: Painel com modo pausa, edição, exportar/importar JSON, exclusão e link para o simulador.
- **RF-012**: Botão "Preencher com dados de exemplo" para demonstrações.

### Entidades-chave
Ver [data-model.md](./data-model.md): Account, Responsible, CaredPerson, Contact, CheckinConfig, Reminder, Pause.

## Critérios de sucesso
- **CS-001**: Uma pessoa de apoio conclui o cadastro com perfil pronto em menos de 3 minutos.
- **CS-002**: 100% das regras de validação têm teste automatizado.
- **CS-003**: Layout sem rolagem horizontal em 360 px.
- **CS-004**: A configuração salva é lida pelo simulador sem passos manuais (mesma origem).

## Premissas e pontos em aberto
- Tempos de escalonamento são exemplos do piloto, **a validar**.
- Preços em teste; a validação real é lista de espera/pré-venda (fora deste protótipo).
- Sem pagamento, autenticação ou backend nesta etapa.
