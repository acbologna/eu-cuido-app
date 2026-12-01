# Pesquisa (fase 0): decisões e alternativas

## D1. Onde guardar o cadastro no protótipo
- **Decisão**: localStorage na mesma origem da landing e do simulador.
- **Por quê**: protótipo sem backend (princípio VII); o simulador lê a configuração automaticamente.
- **Alternativas**: backend (fora de escopo); passar a configuração por URL (fica enorme e expõe dados).

## D2. Tempos padrão do escalonamento
- **Decisão**: perfis "Tranquilo" (1×/dia, tolerância 60, alerta 120, intervalo 30) e "Atento" (2×/dia, 30/60/20).
- **Fonte**: tabela "O desenho do escalonamento" do PDF (exemplos: tolerância 30 min, alerta 60 min), marcada
  "a validar". A frequência é configurável porque não houve consenso (2×/dia 3 de 9; 1×/dia 2 de 9; só em atenção 3 de 9).

## D3. "Tempo até alertar" é contado a partir do check-in
- **Decisão**: `alertaAposMin` é absoluto em relação ao horário do check-in e deve ser maior que a tolerância.
- **Por quê**: mais fácil de explicar na linha do tempo ("09:00 check-in, 10:00 alerta").

## D4. Planos e preços
- **Decisão**: Essencial R$ 19,90, Família R$ 29,90, Família+ R$ 49,90, exibidos como "preços em teste".
- **Fonte**: BMC, fontes de receita ("valores a testar"). Sensibilidade: 0 de 24 acham R$ 19,90 caro; 8 de 24 acham R$ 49,90.

## D5. "Só em atenção"
- **Decisão**: sem check-in agendado; continuam valendo o comando AJUDA e o check-in pedido pela pessoa de apoio.

## D6. Interface do simulador
- **Decisão**: imitar a aparência de um mensageiro (estilo WhatsApp) com aviso de que não há vínculo com WhatsApp/Meta
  e que nada é enviado.
