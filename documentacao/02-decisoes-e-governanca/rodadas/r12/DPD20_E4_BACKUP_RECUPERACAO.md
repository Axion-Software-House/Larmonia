# D-PD-20 · Etapa 4 · Backup e recuperação: RR-1 × RR-2 × RR-3 (E4)

Data: 17/11/2026. **RR-2 é a candidata preferencial de dimensionamento, não decisão.** As metas só valem depois de **comprovadas por ensaios cronometrados**. Ter uma cópia por hora não garante perda máxima de 1 h nem volta em 4 h. Valor-hora: R$ 110 a 170. Fator do dólar: 5,796.

| # | Item | RR-1 · Básica | **RR-2 · Intermediária** | RR-3 · Robusta |
| --- | --- | --- | --- | --- |
| | Objetivos candidatos | Perda até 24 h; volta em 1 dia útil | **Perda até 1 h; volta em 4 h** | Perda de minutos; volta em 1 h |
| 1 | Tecnologia | Cópia diária do banco gerenciado + exportação semanal externa | Cópia diária gerenciada + exportação lógica consistente a cada hora | Recuperação a um ponto no tempo do banco gerenciado + exportações externas |
| 2 | Armazenamento | Até 10 GB (gratuito na referência) | 48 horárias + 30 diárias + 12 mensais, comprimidas: estimativa de 20 a 100 GB | Retenção do complemento (7 dias) + exportações diárias |
| 3 | Frequência | Diária e semanal | Horária, diária e mensal | Contínua + diária |
| 4 | Integridade | Resumo criptográfico por arquivo | Resumo por arquivo; alerta se a última cópia tiver mais de 70 min; restauração automática semanal em ambiente isolado | Igual a RR-2 |
| 5 | Proteção | Cifragem; conta da escola | Cifragem antes de sair; chave no cofre com custódia da escola; proteção contra exclusão; acesso registrado | Igual a RR-2 |
| 6 | Ensaios | Semestral | Mensal nos 3 primeiros meses, depois trimestral, cronometrado | Igual a RR-2 |
| 7 | Ambiente de recuperação | Criado no ensaio | Banco temporário de ensaio (minutos ou horas de uso) | Igual |
| 8 | Trabalho profissional | Implantação 16 a 20 h; ≈ 0,5 h/mês | Implantação 24 a 32 h; 1 a 2 h/mês (ensaios e verificação) | Implantação 32 a 40 h; 1 a 2 h/mês |
| 9 | Custo inicial | R$ 1.760 a 3.400 | R$ 2.640 a 5.440 | R$ 3.520 a 6.800 |
| 10 | Custo recorrente de serviços | R$ 0 a 10/mês | R$ 10 a 30/mês (armazenamento) + banco de ensaio (centavos por hora) | ≈ R$ 580/mês (complemento de US$ 100) + R$ 10 a 30 |
| | Custo recorrente de trabalho | ≈ R$ 55 a 85/mês | ≈ R$ 110 a 340/mês (dentro da manutenção) | ≈ R$ 110 a 340/mês |
| 11 | Riscos residuais | Perda de até 1 dia de registros de aula; restauração pouco ensaiada | Exportação horária mais lenta à medida que o banco cresce (nesse caso, migrar para RR-3); falha silenciosa (mitigada por alerta); perda da chave (mitigada por custódia); falha simultânea dos fornecedores; localização das cópias (VJ-14) | Dependência maior do fornecedor; custo acima da referência de R$ 500 |

## Como comprovar

| Meta | Evidência |
| --- | --- |
| Perda máxima (RPO) | Idade da última cópia válida monitorada continuamente; no ensaio, diferença entre a hora simulada do incidente e a da cópia restaurada |
| Tempo de volta (RTO) | Ensaio cronometrado do acionamento ao serviço conferido, com registro |
| Critério | Três ensaios consecutivos dentro da meta antes da homologação (RQ-22). [Proposta] |

**Leitura:** a RR-2 custa ≈ R$ 10 a 30/mês em serviços, mais 1 a 2 h/mês de trabalho, e protege bem mais que a RR-1. A RR-3 só se justifica se a Direção exigir perda de minutos. **RPO e RTO continuam pendentes de decisão.**
