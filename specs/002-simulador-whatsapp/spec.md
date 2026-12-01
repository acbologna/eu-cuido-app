# Especificação de Feature: Simulador de conversa no estilo WhatsApp

**Branch**: `002-simulador-whatsapp`  **Criada em**: 2026-12-01  **Status**: Implementada (protótipo)
**Entrada**: "Uma aplicação separada que imite a interface do WhatsApp para demonstrações e testes mockados."

## Contexto
O Eu Cuido acontece no WhatsApp: a pessoa cuidada recebe o convite, os check-ins e os lembretes; a rede de apoio
recebe os alertas. Antes da integração com a API oficial, o grupo precisa **demonstrar** o fluxo (pitch, P04) e
**testar** hipóteses com usuários sem enviar mensagens reais.

## Cenários de usuário e testes

### História 1 – Ver as duas pontas da conversa (P1)
Como apresentador, quero ver lado a lado o celular da pessoa cuidada e o celular de cada contato da rede.
**Cenários de aceite**:
1. **Dado** o simulador aberto, **Então** vejo o celular da pessoa cuidada com o convite de opt-in e o celular da rede
   com abas por contato (na ordem do escalonamento) e contador de não lidas.
2. **Dado** existe cadastro salvo pela landing, **Então** o simulador usa esse cadastro; senão usa dados de demonstração.

### História 2 – Roteiros de demonstração (P1)
Como apresentador, quero roteiros prontos que rodem passo a passo ou automaticamente.
Roteiros: Dia tranquilo · Silêncio e escalonamento completo · Resposta tardia (alarme falso) ·
Principal não consegue, vizinha resolve · Pedido de AJUDA · Convite recusado.
**Cenário**: cada roteiro mostra a hipótese do PDF que ele ajuda a validar e marca os passos concluídos.

### História 3 – Interação livre para testes com usuários (P1)
Como facilitador de teste, quero que a pessoa testada toque nos botões ou digite livremente.
**Cenários de aceite**:
1. "tô bem", "ok", "tudo certo" respondem o check-in; "AJUDA"/"socorro" avisam toda a rede na hora;
   "PARAR" interrompe os envios e avisa a pessoa de apoio; "ACEITO" ativa.
2. Nos contatos: "Consegui falar", "Vou ligar", "Não consigo", "Está tudo bem", "Precisou de ajuda".
3. Texto não reconhecido recebe o menu de ajuda.

### História 4 – Controle do tempo (P1)
Como apresentador, quero avançar o relógio (+5 min, +15 min, +1 h, próximo evento) ou acelerar (1 s = 1 min).

### História 5 – Evidências do teste (P2)
Como grupo, quero métricas (check-ins respondidos, alertas, taxa de alarme falso, tempo até a primeira resposta
humana), linha do tempo e exportação do log em CSV para registrar testes no P04.

### História 6 – Ações da pessoa de apoio (P2)
Pedir check-in agora, pausar hoje/retomar, gerar relatório semanal.

### Casos de borda
- Check-in antes do aceite: não é enviado.
- Resposta tardia durante a escalada: encerra como alarme falso e avisa quem já foi alertado.
- "Vou ligar": segura o próximo contato por um intervalo; sem fechamento, a escalada continua.
- Último contato sem confirmação: orientação 192/193 para a rede (ou só o principal).
- Dois alarmes falsos seguidos: sugestão de ajuste para a pessoa de apoio.
- Pausa: check-ins pulados e aviso quando a pausa termina.
- Cadastro alterado em outra aba: aviso com botão para reiniciar.

## Requisitos funcionais
- **RF-001**: Interface no estilo de mensageiro: cabeçalho verde, conta verificada, bolhas, horário, ✓✓, separador
  de dia, botões de resposta rápida, áudio para lembrete em áudio, campo de digitação.
- **RF-002**: Aviso visível: simulação, nada é enviado, sem vínculo com WhatsApp/Meta.
- **RF-003**: Toda regra de negócio vem do motor `@eu-cuido/core` (ver contracts/engine-contract.md).
- **RF-004**: Roteiros executáveis passo a passo e em reprodução automática.
- **RF-005**: Métricas e exportação CSV (`data_hora,evento,conversa,incidente,detalhe`).
- **RF-006**: Layout com abas no celular (≤ 760 px): Pessoa cuidada · Rede de apoio · Controles.

## Critérios de sucesso
- **CS-001**: Os 6 roteiros rodam do início ao fim sem erro (teste automatizado).
- **CS-002**: Uma demonstração completa do escalonamento cabe em menos de 2 minutos.
- **CS-003**: Um teste com usuário gera um CSV pronto para anexar como evidência.

## Fora de escopo
Integração real com a API do WhatsApp, autenticação, números verificados reais, áudio real.
