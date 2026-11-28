# AFI-01 · E9 · Relatório de prontidão (versão 1.4)

Versão 1.4 (23/11/2026, Encerramento da consolidação funcional). As versões anteriores estão preservadas.

## 1. Parecer

**O Pacote Mestre está documentalmente apto à transferência à AXION, com ressalvas.**

- Não há contradição funcional executável: para cada comportamento, existe uma única regra executável.
- Não há tela vermelha.
- A AXION encontra a especificação operacional de cada regra (E4C).

**Ressalvas que acompanham o recebimento:**

1. **Lacuna L-01:** o encerramento administrativo da situação "Decisão pendente de encaminhamento institucional" não tem regra. A AXION não o implementa.
2. **Condição de ativação L-02:** o fluxo de comunicação sensível que menciona uma diretora é implementado com a regra de acesso da GOV-02, mas fica desativado até:
   - a manifestação inequívoca da Direção sobre o item da alternativa B não revogado;
   - a coerência dos textos exibidos a quem comunica.
3. **A manifestação da Direção sobre acesso não é parecer jurídico.** As obrigações legais continuam sob responsabilidade da Larmonia.
4. **Validações pendentes:**
   - pedagógicas: Nível 3, MISA, nomes dos níveis, MIL;
   - legais: fluxos sensíveis já previstos e D-PD-16;
   - visuais: telas de sistema e controles novos;
   - Emusys.
5. **Ato PS-06 C1** e decisões D-PD ainda abertas.
6. **Estado técnico:**
   - V1.0 não implementada nem homologada (o Portal existe só como protótipo no navegador);
   - F1.2 não validada pela AXION;
   - F1.3 não autorizada.

A aprovação do pacote e a autorização da transferência cabem à Direção.

## 2. Respostas do relatório final (seção 8 do comando)

| Nº  | Pergunta                             | Resposta                                                                                                                                                                 |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Decisões incorporadas                | CF-23 (marco consolidado); P-R2 (núcleos confirmados, recusa, falta de resposta, confirmação tardia); GOV-02 como orientação vigente; P-R5 (registro conferido na PS-06) |
| 2   | Conflitos resolvidos documentalmente | CF-23; P-R2-r; CF-22 (GOV-02 executável, com condição de ativação para o fluxo afetado); CF-24 (perda de acesso da PS-06 superada para as diretoras)                     |
| 3   | Contradição funcional                | Nenhuma executável. Resta uma ambiguidade contida: item da alternativa B não revogado de forma inequívoca (L-02)                                                         |
| 4   | Telas condicionadas                  | 29 amarelas (E3 v1.4, seção 2): P-02, P-03, P-04, P-06, P-07, P-08, P-09, P-13, P-16; C-02, C-03, C-05, C-07, C-09, C-11, C-12, C-13; D-02, D-03; S-01 a S-10            |
| 5   | Dependem da Direção                  | L-01 a L-06 (E8 v1.4)                                                                                                                                                    |
| 6   | Dependem só da AXION ou de terceiros | AXION: T-01 a T-06. Coordenação Pedagógica: P-01 a P-05. Jurídico: J-01, J-02. Emusys: X-01                                                                              |
| 7   | Liberadas para implementação         | Seção 3                                                                                                                                                                  |
| 8   | Dependem de validação                | Seção 3                                                                                                                                                                  |
| 9   | Apto à transferência                 | Sim, com as ressalvas da seção 1                                                                                                                                         |
| 10  | Ressalvas do recebimento             | Seção 1; Checklist v3, itens 14 e 21 a 24                                                                                                                                |

## 3. Liberado e condicionado

| Situação                                                             | Funcionalidades                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Liberadas** (na fase autorizada)                                   | Política de acesso com a GOV-02; atribuições e devolução (PROC-01, CT-18); demandas (CT-06, CT-07); indicações (CT-01); ofertas e respostas de núcleo (CT-02, CT-16); disponibilidade, confirmação e sinalização (CT-03 a CT-05, CT-17); Recital e retificação (CT-11); marco consolidado (CT-12); retificação de relatório (CT-19); demais operações das 42 |
| **Implementar só depois da validação pedagógica**                    | Nível 3 e especializado (CT-08 a CT-10); MISA (CT-13); nomes dos níveis                                                                                                                                                                                                                                                                                      |
| **Implementar, mas ativar só depois da validação legal já prevista** | Fluxos sensíveis (S4, HOI, CT-14, CT-15)                                                                                                                                                                                                                                                                                                                     |
| **Implementar desativado até a condição L-02**                       | Comunicação sensível que menciona uma diretora                                                                                                                                                                                                                                                                                                               |
| **Não implementar até a regra**                                      | Encerramento administrativo da situação pendente (L-01)                                                                                                                                                                                                                                                                                                      |
| **Interface só com referência visual aprovada**                      | Telas de sistema e controles novos                                                                                                                                                                                                                                                                                                                           |
| **Integração só depois das respostas**                               | Emusys                                                                                                                                                                                                                                                                                                                                                       |

## 4. Números

| Item                            | Quantidade                                                            |
| ------------------------------- | --------------------------------------------------------------------- |
| Telas                           | 17 verdes, 29 amarelas, 0 vermelhas, 19 fora da V1.0                  |
| Contratos                       | 20 (CT v1.4; 5 alterados nesta rodada)                                |
| Pendências                      | 23 (Direção 6, Coordenação 5, legais 2, visuais 3, Emusys 1, AXION 6) |
| Conflitos tratados nesta rodada | 4 (CF-22, CF-23, CF-24, P-R2-r)                                       |
