# D-PD-18 · Titularidade das Jornadas

Data: 16/11/2026. Autorização de continuidade, seção 8.

**Conclusão.** A titularidade continua **pendente de decisão** (PDV-02). A documentação pública não mostra como a API do Emusys representa professor, turma e histórico. Por isso nenhuma alternativa foi aprovada. A recomendação abaixo é preliminar e condicionada.

## 1. O que o Portal já exige (regras aprovadas)

| Regra | Fonte |
| --- | --- |
| Professor titular por Jornada e período; troca definitiva a partir da data efetiva | Requisitos de backend, seção 1; `responsibility.ts` (`currentTeacher`, `teacherOn`) |
| Substituição por Jornada, período e aulas, sem transferir titularidade | DI-06; C-14; P-10 |
| Troca habitual conduzida pela Coordenação; Direção pode conduzir | DI-06 |
| Acesso além da função, da Jornada ou do período exige concessão da Direção | DI-06; DI-07 |
| Professor só acessa Jornadas em que é titular ou substituto | Requisitos de backend, seção 3, item 5 (AUD-07) |
| Autoria não é titularidade; o titular atual não é presumido autor de registros antigos | DI-09 |

## 2. Investigação

| Pergunta | Resultado | Classificação |
| --- | --- | --- |
| Como o Emusys representa vínculos aluno-professor? | No sistema, a turma tem "o professor responsável" e o aluno é matriculado na turma (F3, F5) | Confirmado no manual do sistema; **não confirmado na API** |
| Existe professor por matrícula, modalidade ou instrumento? | Não informado | Não confirmado |
| Como são representadas mudanças de professor? | Turma: "Alterar Professor / Dia e Horário"; aluno: "Alterar turma" | Confirmado no manual; efeitos e datas não informados |
| Existe histórico de vínculos? | Não informado | Não confirmado (LQ-05) |
| Substituições temporárias no Emusys? | Não informado | Não confirmado (LQ-06) |
| Como o Portal preserva a continuidade? | Regras de titularidade por período, testadas (`qa_titularidade.py`, `verify_titularity.cjs`) | Comprovado no protótipo |
| Como controlar acesso por titularidade? | No servidor, pela titularidade vigente na data (AZ-03) | Requisito aprovado |
| Como preservar a autoria histórica? | Autor gravado em cada registro; nunca inferido do titular | Requisito aprovado e comprovado |

**Observação relevante:** se o professor estiver ligado à **turma** no Emusys, mudar o professor da turma muda o vínculo de todos os alunos ao mesmo tempo. No Portal, a titularidade é **por Jornada e por período**. As duas representações podem não coincidir.

## 3. Alternativas

| Alternativa | Como funciona | Modelagem | Permissões | Integração | Riscos |
| --- | --- | --- | --- | --- | --- |
| **A · Emusys como fonte** | O Portal só lê o professor da turma ou matrícula | Titularidade derivada; histórico depende do Emusys | Acesso muda quando o Emusys muda; sem data efetiva confirmada | Exige leitura frequente ou webhook (limite de 60 por minuto) | Perda do histórico por período; C-14 perde função; substituição sem fonte |
| **B · Portal como fonte** | A Coordenação registra a titularidade no Portal (C-14) | EN-08 completo, com períodos | Totalmente controlado no servidor | Nenhuma para a titularidade | Duplicação do vínculo já existente no Emusys; divergência sem conciliação |
| **C · Modelo combinado** | O Emusys fornece o vínculo cadastral (turma, professor). O Portal mantém a titularidade institucional por período, iniciada a partir dele e conduzida na C-14. Divergências viram inconsistência (C-10) | EN-08 com referência ao vínculo do Emusys e data efetiva | Controladas pelo Portal | Leitura do vínculo, quando disponível | Exige regra de conciliação; depende de LQ-04 e LQ-05 |

## 4. Recomendação preliminar (condicionada)

**Alternativa C**, se o fornecedor confirmar a leitura de turma e professor (LQ-04). Motivos:

- preserva as regras aprovadas: titularidade por período, C-14, substituição sem transferência e acesso por titularidade;
- usa o Emusys como referência cadastral (DO-03);
- não depende de histórico no Emusys, que não está confirmado.

**Se a API não fornecer o vínculo:** a alternativa B passa a ser a única viável sem integração. O Emusys continua como referência conferida manualmente.

**Decisão necessária:** PDV-02, depois das respostas LQ-04 e LQ-05.

## 5. Impactos para a futura equipe

| Área | Impacto, em qualquer alternativa |
| --- | --- |
| Modelagem | EN-08 com Jornada, professor, início e fim de vigência, origem do registro e autor |
| Permissões | Regra AZ-03 avaliada pela titularidade vigente na data da requisição |
| Integração | Na alternativa C, conciliação: o Emusys sugere e o Portal confirma |
| Auditoria | Toda mudança de titularidade é evento (DI-10) |
| Testes | `qa_titularidade.py` e `verify_titularity.cjs` como especificação; TN-08 (titular anterior sem acesso) |
