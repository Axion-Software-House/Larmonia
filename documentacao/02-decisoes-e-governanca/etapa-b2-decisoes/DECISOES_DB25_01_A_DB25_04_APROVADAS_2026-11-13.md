# Decisões DB25-01 a DB25-04 · aprovadas pela Direção

**Deliberação:** autorização oficial da Direção "Etapa B2.5.1 · Consolidação dos fluxos de continuidade", recebida em 13/11/2026.

**Marco técnico de referência:** `3bcd06b` (`etapa-b2-b25-2026-11-13`), também de 13/11/2026.

A aprovação não foi retroagida: as duas datas coincidem.

| Decisão | Assunto | Situação |
| --- | --- | --- |
| **DB25-01** | Pedidos de complemento: modelo integrado | **Aprovada** |
| **DB25-02** | Motivo obrigatório da reabertura também no domínio | **Aprovada** |
| **DB25-03** | Visibilidade do motivo da reabertura | **Aprovada** |
| **DB25-04** | Mensagem para encaminhamento devolvido à Direção | **Aprovada** |

## DB25-01 · Pedidos de complemento

O pedido de complemento passa a ser uma pendência própria, que exige devolutiva, com o mecanismo de identificação e vínculo do B2.4.

**Natureza de cada registro** (são atos distintos):

| Registro | O que é |
| --- | --- |
| Orientação pedagógica | Direciona a prática docente |
| Pedido de complemento | Solicita informações adicionais |
| Resposta à orientação | Devolutiva sobre o direcionamento recebido |
| Envio de complemento | As informações adicionais solicitadas |

**Modelo:**

- reutiliza `Support`, `LogEntry`, `inReplyTo`, os identificadores do B2.1 e o mecanismo do B2.4;
- o pedido de complemento mantém o tipo próprio e não vira orientação;
- as solicitações novas registram `expectsReply: true` e `replyTo: "coordenacao"`.

**Situação calculada:** "Pendente" ou "Atendido". Não é gravada e não vira estado do pedido.

**Registros antigos:** sem vínculo retroativo.

**Próximo ator:** fica com o professor enquanto houver qualquer pendência e volta à Coordenação no fim, sem encerrar o pedido.

## DB25-02 · Motivo obrigatório no domínio

- Toda reabertura nova exige motivo válido, qualquer que seja a tela.
- Sem motivo, ou com motivo só de espaços, a reabertura é recusada.
- Reaberturas antigas sem `reason` continuam válidas, sem migração.
- Fica autorizada a adequação pontual do teste histórico que fazia uma reabertura nova sem motivo.

## DB25-03 · Visibilidade do motivo

- O motivo continua compartilhável com o professor.
- A ajuda junto ao campo diz: "Este motivo poderá ser consultado pelo professor. Registre uma justificativa adequada ao acompanhamento pedagógico, sem informações restritas."
- Não há nova categoria de informação, e a DI-08 fica preservada.

## DB25-04 · Encaminhamento devolvido

| Encaminhamento (pedido encerrado) | Aviso na C-03 |
| --- | --- |
| Enviado, Recebido ou Em andamento | "Este pedido está encerrado, mas existe um encaminhamento institucional em acompanhamento." |
| Devolvido à Direção | "Este pedido está encerrado, mas o encaminhamento foi devolvido à Direção. O próximo passo depende de uma decisão da Direção." |
| Concluído | Sem aviso |

O ajuste é só de apresentação.

## Decisão complementar · DB25-05

**APROVADA** pela autorização complementar de 13/11/2026: adequação localizada do cenário 28 do `qa_b2_5.py` à DB25-01. Os detalhes estão em `B2_5_1_DB25_05_AUTORIZACAO_AJUSTE_TESTE.md`. A decisão autoriza só a atualização desse teste.

## Pendência registrada · PA-B26-01

**Pertinência de pendências anteriores depois da reabertura de um pedido.** O comportamento atual fica preservado: uma orientação ou um complemento sem resposta no encerramento volta a aparecer depois da reabertura. O tema será tratado no planejamento do B2.6.
