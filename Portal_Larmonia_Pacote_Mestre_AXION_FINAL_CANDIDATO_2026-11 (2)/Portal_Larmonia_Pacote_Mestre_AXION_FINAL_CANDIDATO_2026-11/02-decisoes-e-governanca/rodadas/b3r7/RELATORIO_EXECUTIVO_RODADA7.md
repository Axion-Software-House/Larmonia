# Relatório executivo · Rodada 7 (E6)

Data: 17/11/2026. Para a Lari e a Direção. **Nenhuma decisão foi registrada nesta rodada.**

## 1. O que foi corrigido

- **Contagem das 24 D-PD (E1).** Agora há um estado principal por decisão e as dependências ficam à parte. A D-PD-22 deixou de ser contada duas vezes; a D-PD-20 entrou na contagem; a D-PD-23 passou a ser contada pelo seu estado real. **Nenhum estado mudou.**
- **Advogado (E5).** O documento deixa para depois a VJ-07, a VJ-13 e a VJ-14, necessárias antes de contratar fornecedores, de escolher a infraestrutura e (recomendável) de decidir as exportações. Isso não estava sinalizado nas rodadas anteriores.

| Estado principal | Qtde |
| --- | --- |
| Concluída documentalmente | 4 |
| Aprovada | 2 |
| Aprovada com condicionantes | 1 |
| Em planejamento autorizado | 1 |
| Parcialmente encaminhada | 1 |
| Pendente de deliberação | 13 |
| Dependente de outra decisão | 2 |
| **Total** | **24** |

## 2. Decisões prontas para a Direção

| # | Decisão | Documento | Recomendação |
| --- | --- | --- | --- |
| 1 | **D-PD-21:** tetos (infraestrutura mensal, manutenção mensal, investimento inicial), modelo de contratação, perda máxima de dados aceitável | E2 | Cenário B (≈ R$ 314/mês de infraestrutura; ≈ R$ 914/mês com manutenção de referência) com modelo combinado |
| 2 | **Condição de início da D-PD-20:** mover D-PD-15 e PDV-03 para antes da aprovação definitiva | E3 | Favorável (parecer da Lari) |
| 3 | **Fluxo de risco:** alternativa R5 (acionamento imediato fora do Portal + registro no ramo direto) | E4 | R5 |
| 4 | **Envio ao Emusys** e indicação de remetente e e-mail de resposta | E5 | Autorizar |
| 5 | **Envio ao advogado**, com ou sem a VJ-07, a VJ-13 e a VJ-14 | E5 | Autorizar, incluindo as três |

Também ficam com a Direção os atos internos da PS-06 (C1 e depois C2) e, se a R5 for aprovada, a definição do meio de acionamento imediato.

## 3. Principais achados do estudo financeiro

- O cenário A tem a infraestrutura mais barata (R$ 73 a 138/mês), mas **o maior custo total**, porque exige mais horas de manutenção e concentra segurança e cópias em uma pessoa.
- No cenário B, o banco fica em São Paulo, com backups diários e autenticação gerenciados.
- O cenário C só se justifica se a Direção exigir perda máxima de dados menor que 24 horas.
- A promoção da Hostinger exige 24 meses pagos à vista e sobe de 80 a 100% na renovação.
- **Desenvolvimento não foi estimado:** depende da D-PD-20.

## 4. Dependências que permanecem

| Dependência | Afeta |
| --- | --- |
| Respostas do Emusys | D-PD-18, PDV-02, D-PD-22 |
| Respostas do advogado (incluindo VJ-07, VJ-14, VJ-16) | D-PD-16, RI-S4-02, escolha de fornecedores |
| Atos C1 e C2 da PS-06 | D-PD-13 |
| D-PD-04, 08, 09, 19 | Banco definitivo |
| PDV-06 | Configurações no servidor |
| H3-06 (tom de voz) | Textos neutros e de apoio |

## 5. O que impede o início da D-PD-20

1. Autorização expressa da Direção.
2. D-PD-21 decidida.
3. D-PD-15 e PDV-03, **a menos que** a Direção aprove a proposta do E3.

## 6. Sequência recomendada

1. **Agora:** decidir a D-PD-21 e a proposta do E3; autorizar os dois envios externos.
2. **Em paralelo, aguardando terceiros:** atos C1 e C2; decisão sobre a R5; bloco B1 (Frente A); preparação da D-PD-15 e da PDV-03; PDV-04 a 06; H3-06.
3. **Com D-PD-21 decidida e as condições cumpridas:** autorização expressa para iniciar a D-PD-20.
4. **Antes da aprovação definitiva da D-PD-20:** respostas do Emusys e do advogado; D-PD-15 e PDV-03; atos da PS-06; operacionalização da RI-S4-02; D-PD-04, 08, 09, 19 antes do banco.

## 7. Escopo preservado

- Nenhuma alteração de código, telas, permissões, entidades ou testes; nenhum SQL; nenhuma contratação, chamada à API, dado real, homologação, implantação ou envio externo.
- D-PD-20 não iniciada. B28-S01 e B28-CON em P2. Inventário: P0 = 0, P1 = 0, P2 = 9, P3 = 12. Parecer B da B2.8; H1 a H5 não homologados.
