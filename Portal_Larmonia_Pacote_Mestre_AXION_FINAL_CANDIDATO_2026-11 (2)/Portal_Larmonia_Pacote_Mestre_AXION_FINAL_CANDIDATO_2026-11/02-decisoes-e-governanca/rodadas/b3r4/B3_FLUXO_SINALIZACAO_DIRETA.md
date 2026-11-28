# Bloco B3 · Proposta de fluxo da sinalização direta à Direção (E3)

Data: 17/11/2026. **Exclusivamente documental.** Nada é implementado; nenhuma tela é criada.

Este fluxo depende das decisões Q1 (alternativa A), Q2 (B), Q3 (B) e Q4 (B) de `B3_DELIBERACAO_S4.md`. Se alguma for diferente, o fluxo será ajustado.

**Base aprovada:** princípio da sinalização direta (S2); PS-06 (impedimento); PS-04 (visibilidade na abertura pela Direção); PS-01 (estados); DI-05; DI-09; DI-10.

## 1. Passo a passo

| Passo | Quem | O que acontece | Regra |
| --- | --- | --- | --- |
| 1 | Professor | Na P-06, escolhe "comunicação institucional", em vez de pedido pedagógico | Q1 · A [Proposta] |
| 2 | Professor | Escreve a comunicação, com o mínimo indispensável e sem anexos. Destinatário padrão: Coordenação. Marca "a situação envolve a Coordenação" para enviar à Direção, sem precisar justificar | Q3 · B [Proposta]; S4: sem anexos [Regra] |
| 3 | Sistema | Cria o registro próprio da situação no estado **"Sinalizada"**, com autor, data do servidor e destinatário. Vínculo com Jornada só se houver | PS-01 [Regra]; ajuste da PS-08 [Proposta] |
| 4 | Sistema | Visibilidade inicial: **só a Direção e o autor** (este vê o que escreveu). Conteúdo em C2. Coordenação **sem acesso** | Q2 · B [Proposta]; PS-04 [Regra] |
| 5 | Sistema | Confirmação de recebimento ao autor, com texto neutro | Q4 · B [Proposta] |
| 6 | Direção | Avalia, com a competência transversal (DI-01), e registra o **impedimento** das pessoas da Coordenação envolvidas, com motivo | PS-06 [Regra] |
| 7 | Direção | Segue o ciclo aprovado: Em avaliação → Em acompanhamento institucional → Decidida → Encerrada. **Não usa "Devolvida à Coordenação"** quando a Coordenação estiver impedida | PS-01; PS-06 [Regra]; restrição da devolução [Inferência] |
| 8 | Direção | Se um integrante da Direção estiver envolvido, decide outro integrante não impedido; a pessoa impedida não escolhe quem decide | PS-06 [Regra] |
| 9 | Direção | Compartilha com a Coordenação só o que decidir (providências, decisão compartilhável), sem a comunicação original nem a identidade de quem comunicou, salvo decisão expressa | PS-04 [Regra]; proteção de quem comunica [Inferência] |
| 10 | Direção | Retorno ao professor, quando houver algo a compartilhar, como "Orientação da Direção" | DI-03 [Regra] |

## 2. Garantias

| Garantia | Como |
| --- | --- |
| Confidencialidade | C2 desde a origem |
| Proteção de quem comunica | Autoria registrada (sem anonimato), visível só à Direção; não compartilhada com a Coordenação sem decisão |
| Proteção das pessoas envolvidas | Classificação da situação, nunca da pessoa (DI-05); impedimento sem acesso; mínimo indispensável |
| Rastreabilidade | Todos os atos e leituras na trilha, com data do servidor (DI-10) |
| Restrição de acesso | Pessoa impedida sem acesso, mesmo com competência habitual (PS-06) |
| Separação | Nenhum pedido pedagógico criado; nenhum registro pedagógico na situação (S3, condição 3) |
| Continuidade | Pedidos e Jornadas seguem normalmente; nenhuma marca ao professor da Jornada (Q4) |

## 3. O que este fluxo não resolve

- Proteção contra retaliação fora do sistema: é tema institucional, não técnico.
- Requisitos jurídicos sobre registros de conduta de profissionais: **VJ-16**, a encaminhar ao advogado.
- Implementação, testes e aceite de B28-S01.
