# Relatório executivo · D-PD-20 · Etapa 4 (E9)

Data: 17/11/2026. Para a Direção e a Lari. **Estimativas para decisão; não são proposta comercial, orçamento aprovado nem autorização de despesa.** A D-PD-20 continua "Em planejamento autorizado". A Etapa 5 não foi iniciada.

## 1. Investimento inicial estimado

| | Faixa | Referência central (Cenário 2) |
| --- | --- | --- |
| Desenvolvimento, visual, implantação e gestão | 1.877 a 3.118 h | ≈ 2.500 h |
| **Total inicial com 20% de contingência** | **≈ R$ 250 mil a R$ 640 mil** | **≈ R$ 420 mil** |
| Avaliação de segurança independente (RQ-31), à parte | R$ 5 mil a 15 mil [Estimativa] | |

Premissas:

- valor-hora de R$ 110 a 170, faixa de mercado e não cotação;
- 37 operações estimadas pela complexidade de cada regra, e não por tela;
- fase 0 incluída, com os testes das 28 operações.

**O custo de hospedagem não é o custo do Portal: o desenvolvimento é cerca de 95% do primeiro ano.**

## 2. Custo recorrente estimado (Cenário 2)

| Item | Mensal |
| --- | --- |
| Infraestrutura (inclui autenticação, cópias RR-2 e monitoramento) | ≈ R$ 333 a 363 (referência: R$ 500) |
| Manutenção M3 | R$ 440 a 1.020 fixos + até R$ 680 sob demanda (referência: R$ 1.000) |
| **Total** | **≈ R$ 773 a 2.063** (central ≈ R$ 1.418) |
| Anos seguintes | ≈ R$ 9.300 a 24.800 por ano |

## 3. Cenário recomendado

**Cenário 2 · Equilibrado:** IN-2, AU-1 com segundo fator para a Direção, LF-01B, RR-2, monitoramento básico pago e manutenção M3.

- Mantém infraestrutura e manutenção fixa dentro das referências.
- Protege os registros com baixo custo.
- Tem portabilidade e evita o custo de IP fixo do Emusys.

Os três cenários têm o mesmo investimento inicial, porque as funcionalidades e a segurança são as mesmas. Eles diferem no recorrente:

| Cenário | Recorrente mensal |
| --- | --- |
| 1 · Essencial | R$ 483 a 1.633 (variável) |
| 2 · Equilibrado | R$ 773 a 2.063 |
| 3 · Robusto | R$ 1.966 a 3.016 (acima das referências) |

## 4. Principais riscos

- Subestimação do desenvolvimento.
- Dependência de um único profissional (probabilidade alta).
- Vulnerabilidades de segurança.
- Integração com o Emusys mais complexa.

Mitigações: contratação por fases com nova estimativa após a fase 1; modelo combinado com contas da escola; avaliação independente; simulador e envio imediato das perguntas ao fornecedor (E7).

## 5. Dependências abertas

D-PD-15; PDV-03; D-PD-16; D-PD-18; D-PD-04, 08, 09 e 19; PS-06 C1 e C2; PDV-04; PDV-06; canais da R5; RPO e RTO; tetos definitivos; respostas do Emusys; VJ-07, VJ-14 e demais validações jurídicas; confirmações visuais.

## 6. Custos condicionados ao Emusys

| Item | Valor |
| --- | --- |
| Integração | 128 a 280 h (R$ 14 mil a 48 mil), conforme as respostas sobre identificadores, histórico, consulta incremental e ambiente de testes |
| IP fixo, se o limite for por IP e a infraestrutura for IN-1 | ≈ R$ 580/mês |

## 7. Custos dependentes de fornecedores

- Banco gerenciado: US$ 35/mês (produção e homologação).
- Plataforma de aplicação (IN-1): US$ 20.
- Provedor de identidade (AU-2b): US$ 25 a 35.
- Recuperação a um ponto no tempo (RR-3): US$ 100.
- Monitoramento pago.
- E-mail transacional: gratuito até 3.000/mês.

Todos têm risco cambial e IOF de 3,5%. Os preços foram consultados em 17/11/2026, no valor de renovação.

## 8. Próximas decisões da Direção (E8)

1. **Ratificar em bloco os 7 casos técnicos.**
2. Gestão de contas: LF-01B (recomendação da Lari) ou LF-01A.
3. Linha do tempo: LT-1 ampliada, com a lista de acontecimentos.
4. Telas: confirmar A01 a A03; autorizar as referências Stitch das telas S.
5. Segundo fator para a Direção.
6. Cenário de referência (recomendado: Cenário 2).
7. Modelo de manutenção (recomendado: M3).
8. RPO e RTO (candidata: RR-2).
9. Envio das comunicações ao Emusys e ao advogado.

## 9. Condições para a aprovação definitiva da arquitetura

1. Respostas documentadas da VJ-07 e da VJ-14, antes de escolher a infraestrutura e de contratar.
2. Decisões da D-PD-15 e da PDV-03.
3. Respostas do Emusys ou decisão expressa sobre como proceder sem elas.
4. Atos da PS-06 (C1 e C2).
5. RPO e RTO decididos.
6. Tetos definitivos e orçamento inicial aprovados, de preferência após cotações.
7. Avaliação da Lari e decisão expressa da Direção na Etapa 5.

## 10. Correção registrada

A Etapa 3 atribuiu os eventos de atividade à linha do tempo. Na verdade, a P-13 já deriva de registros persistentes, e os eventos alimentam a D-04 (E8, seção 1.1).

## 11. Verificação de qualidade (seção 24)

| Pergunta | Resposta |
| --- | --- |
| Serviços indispensáveis? | Sim (fundações, conector, cópias, monitoramento, configurações) |
| Custos separados por natureza? | Sim |
| V1.0 × POS-V1? | Sim; POS-V1 à parte (216 a 360 h) |
| Horas justificadas? | Sim, por componente e por operação, com evidência |
| Faixas onde há incerteza? | Sim |
| Preços verificáveis ou marcados como premissa? | Sim, com fonte e data |
| Renovação considerada? | Sim; nenhum promocional como permanente |
| Gestão de contas incluída? | Sim (LF-01A e LF-01B) |
| Testes das 28 operações? | Sim (fase 0: 84 a 140 h) |
| Emusys como dependência? | Sim, com faixas |
| C1, C2 e C3 protegidos? | Sim (política, auditoria sem conteúdo, situações sensíveis) |
| Recuperação não garantida sem ensaio? | Sim |
| Manutenção não presumida como contrato obrigatório? | Sim (M1, M2, M3 comparados) |
| Sustentabilidade sem comprometer a identidade? | Sim: nada pedagógico foi simplificado |

## 12. Escopo preservado

- Código só lido (marco `71796a1`).
- Nenhuma alteração, serviço, banco, SQL, autenticação, integração, contratação, despesa, implantação, homologação ou envio.
- Mantidos: 38 entidades; matriz das 24 D-PD; Governança v1.1; Requisitos de backend v1.1; MIL; telas Stitch; B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; parecer B; H1 a H5 não homologados.
