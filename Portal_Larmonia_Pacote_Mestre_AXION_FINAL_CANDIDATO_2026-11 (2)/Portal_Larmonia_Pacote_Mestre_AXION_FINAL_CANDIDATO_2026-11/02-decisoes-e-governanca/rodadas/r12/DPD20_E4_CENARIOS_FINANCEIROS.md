# D-PD-20 · Etapa 4 · Cenários financeiros (E6)

Data: 17/11/2026. **Estimativas em faixas, não proposta comercial nem orçamento aprovado.** As referências da D-PD-21 (R$ 500 de infraestrutura e R$ 1.000 de manutenção por mês) não são tetos nem autorizam despesas. Valor-hora de R$ 110 a 170; contingência de 20%; câmbio com IOF (fator 5,796). **Os três cenários têm as mesmas funcionalidades obrigatórias da V1.0 e a mesma segurança.** Eles diferem em infraestrutura, autenticação, recuperação, monitoramento e modelo de manutenção.

## 1. Composição

| Elemento | Cenário 1 · Essencial | **Cenário 2 · Equilibrado** | Cenário 3 · Robusto |
| --- | --- | --- | --- |
| Infraestrutura | IN-2 | **IN-2** | IN-1 (+ IP fixo, se necessário) |
| Autenticação | AU-1 (e-mail no plano gratuito) | **AU-1 + segundo fator para a Direção** | AU-2b (provedor dedicado com segundo fator) |
| Gestão de contas | LF-01B | **LF-01B** | LF-01A |
| Recuperação | RR-1 | **RR-2** | RR-3 |
| Monitoramento | Planos gratuitos | **Gratuito para erros + disponibilidade paga (≈ R$ 60 a 70/mês, estimativa: € 9 a 10, sem câmbio do euro consultado)** | Pagos (erros US$ 29 + disponibilidade) |
| Manutenção | M2 · sob demanda | **M3 · combinado** | M1 · mensal |

## 2. Valores
| Categoria | Cenário 1 · Essencial | **Cenário 2 · Equilibrado** | Cenário 3 · Robusto |
| --- | --- | --- | --- |
| Horas (desenvolvimento, visual, implantação, gestão) | 1868 a 3105 h | 1877 a 3118 h | 1886 a 3123 h |
| Desenvolvimento inicial (inclui fase 0 e gestão) | R$ 192.280 a R$ 491.810 | R$ 192.390 a R$ 491.980 | R$ 192.500 a R$ 491.470 |
| Adaptação visual (telas S) | R$ 6.160 a R$ 19.040 | R$ 6.160 a R$ 19.040 | R$ 6.160 a R$ 19.040 |
| Implantação (custo único) | R$ 7.040 a R$ 17.000 | R$ 7.920 a R$ 19.040 | R$ 8.800 a R$ 20.400 |
| Contingência (20%) | R$ 41.096 a R$ 105.570 | R$ 41.294 a R$ 106.012 | R$ 41.492 a R$ 106.182 |
| Infraestrutura durante o desenvolvimento (ambientes de teste e homologação, 6 a 10 meses) | R$ 1.600 a R$ 2.700 | R$ 2.000 a R$ 3.600 | R$ 4.000 a R$ 8.000 |
| **Total inicial** | **R$ 248.176 a R$ 636.120** | **R$ 249.764 a R$ 639.672** | **R$ 252.952 a R$ 645.092** |
| Avaliação de segurança independente antes da produção (RQ-31) [Estimativa, à parte] | R$ 5.000 a R$ 15.000 | R$ 5.000 a R$ 15.000 | R$ 5.000 a R$ 15.000 |
| Infraestrutura mensal (inclui autenticação, cópias e monitoramento) | R$ 263 a R$ 273 | R$ 333 a R$ 363 | R$ 1.306 a R$ 1.316 |
| Infraestrutura anual | R$ 3.156 a R$ 3.276 | R$ 3.996 a R$ 4.356 | R$ 15.672 a R$ 15.792 |
| Manutenção profissional mensal | R$ 220 a R$ 1.360 | R$ 440 a R$ 1.700 | R$ 660 a R$ 1.700 |
| **Total recorrente mensal** | **R$ 483 a R$ 1.633** | **R$ 773 a R$ 2.063** | **R$ 1.966 a R$ 3.016** |
| **Primeiro ano de operação** (inicial + 12 meses recorrentes) | **R$ 253.972 a R$ 655.716** | **R$ 259.040 a R$ 664.428** | **R$ 276.544 a R$ 681.284** |
| **Anos seguintes** | **R$ 5.796 a R$ 19.596** | **R$ 9.276 a R$ 24.756** | **R$ 23.592 a R$ 36.192** |

**Referência central do Cenário 2** (ponto médio das horas × R$ 140/h + 20%): ≈ R$ 419.580 de investimento inicial. Recorrente: ≈ R$ 1.418/mês.

## 3. Detalhe do recorrente

| Item mensal | Cenário 1 | Cenário 2 | Cenário 3 |
| --- | --- | --- | --- |
| Aplicação | VPS R$ 59,99 | VPS R$ 59,99 | Plataforma US$ 20 (≈ R$ 116) |
| Banco (produção + homologação) | US$ 35 (≈ R$ 203) | US$ 35 (≈ R$ 203) | US$ 40, com instância maior (≈ R$ 232) |
| Recuperação | R$ 0 a 10 | R$ 10 a 30 | US$ 100 (≈ R$ 580) |
| Autenticação | R$ 0 (e-mail gratuito) | R$ 0 (e-mail gratuito) | US$ 25 (≈ R$ 145) |
| Monitoramento | R$ 0 | ≈ R$ 60 a 70 | ≈ R$ 228 a 238 |
| Manutenção | R$ 220 a 1.360, variável | R$ 440 a 1.020 fixos + até R$ 680 sob demanda | R$ 660 a 1.700 fixos |

## 4. Comparação com as referências da D-PD-21

| Cenário | Infraestrutura × R$ 500 | Manutenção × R$ 1.000 |
| --- | --- | --- |
| 1 | Abaixo | Variável; pode ficar abaixo ou acima, sem previsibilidade |
| 2 | Abaixo (≈ R$ 333 a 363) | Parte fixa dentro (R$ 440 a 1.020); com demanda, até R$ 1.700 |
| 3 | **Acima** (≈ R$ 1.306 a 1.316), por causa da recuperação a um ponto no tempo, do provedor de identidade e do monitoramento pago. Com IP fixo, ≈ R$ 1.890 | Pode passar (até R$ 1.700) |

## 5. Investimento inicial × referências

**O investimento inicial não tinha referência aprovada.** A D-PD-21 tratou só do recorrente.

- Faixa ampla: R$ 250 mil a R$ 640 mil.
- Referência central do Cenário 2: ≈ R$ 420 mil.

O que define a faixa: valor-hora, respostas do Emusys e decisões pendentes. Ela pode ser estreitada assim:

1. Cotações com prestadores, usando os contratos das operações e as fases como escopo.
2. Contratação por fases: fase 0 e fase 1 primeiro, com nova estimativa ao fim delas.
3. Valor-hora regional.
4. Ganhos de produtividade com ferramentas de apoio sob revisão profissional (não presumidos aqui).

**Nenhuma dessas medidas reduz requisitos de segurança ou funcionalidades pedagógicas.**

## 6. Recomendação

**Cenário 2 · Equilibrado.**

- Fica dentro da referência de infraestrutura e, na parte fixa, dentro da de manutenção.
- A RR-2 protege os registros de aula com custo baixo.
- O AU-1 tem portabilidade e custo recorrente quase nulo.
- O IP próprio da IN-2 evita o risco do Emusys.
- O modelo combinado mantém a autonomia institucional.

**Não é aprovação:** a escolha do cenário, os tetos definitivos e o orçamento inicial são da Direção.

## 7. POS-V1 (fora do orçamento obrigatório)

Formação MIL, telas T, S-11, A-01 e interface D-05: 216 a 360 h (R$ 23.760 a 61.200), detalhados no E1, seção 7.
