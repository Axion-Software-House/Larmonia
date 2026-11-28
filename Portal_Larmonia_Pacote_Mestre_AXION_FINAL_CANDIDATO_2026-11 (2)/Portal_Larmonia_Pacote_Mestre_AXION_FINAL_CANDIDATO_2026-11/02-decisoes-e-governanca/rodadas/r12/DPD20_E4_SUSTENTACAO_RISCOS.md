# D-PD-20 · Etapa 4 · Sustentação e riscos (E7)

Data: 17/11/2026. **Nenhuma contratação autorizada.** Em qualquer modelo, a escola mantém a titularidade das contas, dos acessos administrativos e da documentação. Valor-hora: R$ 110 a 170.

## 1. Modelos de manutenção

| Critério | M1 · Mensal contratada | M2 · Sob demanda | M3 · Combinado |
| --- | --- | --- | --- |
| Formato | 6 a 10 h/mês fixas | Paga só o que usar | 4 a 6 h/mês fixas (rotina) + demanda |
| Custo mensal | R$ 660 a 1.700, previsível | R$ 0 em meses calmos; estimativa média de R$ 220 a 1.360, imprevisível | R$ 440 a 1.020 fixos + até R$ 680 de demanda |
| Segurança e atualizações | Garantidas na rotina | **Dependem de alguém lembrar de pedir**; risco de defasagem | Garantidas na rotina |
| Monitoramento | Acompanhado | Só alertas automáticos | Acompanhado |
| Incidentes e tempo de resposta | Prazo em contrato | Conforme disponibilidade | Prazo em contrato para incidentes graves |
| Continuidade e disponibilidade | Alta | Baixa | Boa |
| Dependência técnica | De um prestador; mitigada pela documentação | De quem estiver disponível | De um prestador; mitigada pela documentação e pela titularidade da escola |
| Ensaios de restauração (RR-2) | Incluídos | Precisam ser pedidos | Incluídos |

[Inferência] **M3 é o mais proporcional.** Rotina mínima garantida (atualizações, verificação de cópias, ensaios, monitoramento) dentro da referência de R$ 1.000, sem pagar horas ociosas. M2 é o mais barato, mas deixa a segurança dependente de iniciativa.

**Rotina mínima em qualquer modelo:**

- atualizações de segurança mensais;
- verificação semanal das cópias (automatizada) e ensaios conforme a RR;
- revisão de alertas;
- renovação de certificados e segredos;
- documentação atualizada a cada mudança.

## 2. Operação e continuidade

| Responsabilidade | Escola | Prestador |
| --- | --- | --- |
| Titularidade de contas, domínios, banco, cópias, cofre | **Sim** | Acesso delegado e revogável |
| Decisões (despesas, contas de usuários, incidentes graves) | **Sim** | Recomenda |
| Execução técnica | Não | Sim |
| Documentação | Guarda | Produz e atualiza |
| Custódia da chave das cópias | **Sim** | Usa |

## 3. Matriz de riscos

**Escala:** probabilidade e impacto em Baixo, Médio ou Alto [Estimativa].

| Risco | Probabilidade | Impacto | Mitigação |
| --- | --- | --- | --- |
| Subestimação do desenvolvimento | Média | Alto | Faixas + 20% de contingência; contratação por fases com nova estimativa após a fase 1; fase 0 revela regras ocultas |
| Integração Emusys mais complexa | Média | Médio | Faixa de 128 a 280 h; simulador; autorizar o envio das perguntas logo |
| Escolha inadequada de autenticação | Baixa | Médio | AU-1 com biblioteca madura; serviço isolado, substituível |
| Custos de manutenção acima do previsto | Média | Médio | M3 com teto fixo; relatórios mensais de horas |
| Vulnerabilidades de segurança | Média | Alto | Testes negativos; avaliação independente (RQ-31); atualizações na rotina; duas camadas de autorização |
| Falhas de backup | Baixa | Alto | Alerta de idade da cópia; ensaios cronometrados; custódia da chave |
| Dependência de fornecedor | Média | Médio | Banco relacional de código aberto; AU-1; IN-2 portável |
| Dependência de um único profissional | **Alta** | Alto | Modelo combinado; contas da escola; documentação contratual; segundo profissional de referência |
| Requisitos jurídicos adicionais (VJ) | Média | Médio | Alternativas condicionadas; nada contratado antes da VJ-07 e da VJ-14 |
| Câmbio | Média | Baixo | ≈ 60% da infraestrutura do Cenário 2 em dólar; monitorar; IN-2 reduz a exposição |
| Renovação (fim de promoção) | Alta, se usar promoção | Baixo | Orçamento sempre pelo preço de renovação |
| Crescimento do volume de dados | Baixa | Médio | Medição na homologação; passar de RR-2 para RR-3 se a exportação horária ficar lenta |
| Retrabalho das telas | Média | Médio | Regressão visual; referências Stitch aprovadas antes da implementação; telas aprovadas congeladas |
