# Feature: Plano Business como benefício para pessoas cuidadoras

**Status**: implementada · **Pedido**: Alexandre, 2026-12-08 · **Base**: spec 004

## Contexto
Além de cuidar diretamente dos próprios clientes, a empresa contratante pode contratar o plano Business e
disponibilizá-lo, pelos critérios dela, a pessoas cuidadoras responsáveis por 1 ou mais pessoas, como serviço ou
benefício aos seus clientes (ou colaboradores, associados).

## Histórias
- **US1 (P1)**: A página `#/empresas` apresenta as duas formas de uso: benefício para pessoas cuidadoras e empresa como
  cuidadora, e deixa claro que, nas duas, a pessoa cuidada decide pelo opt-in no WhatsApp (princípio III).
- **US2 (P1)**: No cadastro empresarial, a empresa escolhe a forma de uso (benefício, direto ou as duas) e, quando há
  benefício, descreve o critério de quem terá direito (opcional, até 500 caracteres).
- **US3 (P2)**: A lista de solicitações mostra a forma de uso e o critério.

## Requisitos
- FR-001 `BusinessLead` ganha `modalidade` ('beneficio' | 'direto' | 'ambos', padrão 'beneficio') e `criterioElegibilidade`.
- FR-002 Na modalidade 'direto' o critério é descartado ao salvar.
- FR-003 Solicitações salvas antes desta spec são completadas com os valores padrão ao carregar.
- FR-004 A faixa de tamanho passa a contar pessoas cuidadas atendidas (pelas pessoas cuidadoras ou diretamente).
- FR-005 Na modalidade benefício a empresa vê adesão e uso, sem acesso às conversas.
