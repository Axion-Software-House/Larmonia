# Plano de adequação funcional · v1.1

Data: 11/11/2026. **Plano não executado.** Cada etapa depende de autorização própria da Direção. Base: commit `e099e59`; achados da Auditoria Integrada P + C + D (PCD-01 a PCD-17) e pendências AUD da Auditoria P + C; regras da Governança Oficial v1.1.

Princípios para todas as etapas:

- não reescrever registros históricos;
- não criar rankings nem indicadores individuais;
- não simular no navegador proteções que só o backend garante;
- QA integrado em cada etapa, com dados fictícios.

## 1. Matriz de pendências funcionais

| ID | Pendência | Regra v1.1 | Etapa | Tipo |
| --- | --- | --- | --- | --- |
| PCD-01 | Orientação da Direção rotulada como da Coordenação; situação e próximo passo incoerentes na P-12 | DI-03 | B | Funcional |
| PCD-02 | Decisão e encaminhamento da Direção não chegam à Coordenação | DI-02 | B | Funcional e domínio |
| PCD-03 | Atos da Direção na C-03 sem natureza nem vínculo com a decisão da D-02 | DI-01, DI-03 | B | Funcional e domínio |
| PCD-04 | Concessão vencida "Encerrada" na D-03 e "Ativo" na C-14 | DI-06, DI-07 | A | Localizada |
| PCD-05 | Orientação aceita em pedido encerrado | DI-04 | B | Funcional |
| PCD-06 / AUD-22 | Titular como autor na C-07, na C-01 (relatório) e na C-08 Evolução | DI-09 | A | Localizada |
| PCD-07 | Identidade pelo endereço | DI-01, DI-10 | D | Backend |
| PCD-08 | Modelo `access:<nome>` | DI-07 | C | Domínio e backend |
| PCD-09 | Exportações da C-12 sem autorização nem registro | DI-10; pendência 4 | D | Backend e política |
| PCD-10 | Guia Funcional desatualizado | Todas | Tratado nesta consolidação (`GUIA_FUNCIONAL_ATUALIZADO.md`), sem alterar o arquivo versionado | Documentação |
| PCD-11 | D-01 chama de "concluídas" as tarefas de relatório aprovadas | Aprovação ≠ entrega | A | Localizada |
| PCD-12 | Salto de título h1 → h3 na D-03 | Acessibilidade | A | Localizada |
| PCD-13 | Busca das telas D sem indicador de foco no próprio campo | AUD-13 | A | Localizada |
| PCD-14 | C-01 rotula o autor do pedido como "Docente" | DI-09 | A | Localizada |
| PCD-15 | Código sem uso com autoria e edição fixas (`ExperienceList`) | DI-09 | A | Técnica |
| PCD-16 | Carimbos pelo relógio do navegador | DI-10 | D | Backend |
| PCD-17 | Troca programada limitada ao calendário fictício | Emusys | E | Integração |
| Sem ID | Situações sensíveis por critério S1 a S5; "Em acompanhamento institucional" | DI-05 | B | Funcional e domínio |
| Sem ID | Solicitação de concessão a partir da C-14 ou da Direção | DI-06 | C | Funcional e domínio |
| Sem ID | Natureza e competência exibidas nos atos | DI-01 | B | Apresentação e domínio |
| AUD-07 | Telas P abrem Jornadas de outro titular pelo endereço | DI-08 | D | Backend |
| AUD-08 | Público do mural pelo cadastro | | E | Integração |
| AUD-09 | C-04 com desenvolvimento docente fixo | | A | Localizada |
| AUD-10, 11, 12 | Campo único nas experiências; nomenclatura de núcleos e níveis | Pendência complementar 8 | Decisão institucional antes | |
| AUD-13 | Contraste e ARIA | Pendência complementar 8 | A | Localizada |
| AUD-14 | Jornada completa da C-05 com visual anterior | | A | Visual |
| AUD-15 | Restrições só na interface; sessão em texto simples | DI-08 | D | Backend |
| AUD-16 | Sementes c04 a c14 com datas relativas | | A | Técnica (testes) |
| AUD-19 | Contrato de backend e Emusys ausente | Pendência complementar 7 | E | Documentação técnica |
| AUD-20 | Professor identificado só pelo nome | DI-07, DI-09 | D, E | Backend e integração |
| AUD-21 | Edição do Recital fixa em 2026 | Pendência complementar 8 | A, depois de decisão | Localizada |
| Teste | Falha conhecida do `qa_p04_06` | | A | Ajuste do próprio teste, com autorização |

## 2. Etapas

### A. Correções localizadas (protótipo, sem domínio novo)

1. Autoria (AUD-22, PCD-06, PCD-14): C-07, C-01 e C-08 Evolução sem titular presumido; rótulo do pedido na C-01.
2. Situação temporal da concessão na C-14 pela mesma regra da D-03 (PCD-04).
3. Rótulo da D-01 para relatórios aprovados (PCD-11).
4. Acessibilidade: títulos da D-03, foco da busca D, contraste e ARIA conhecidos (PCD-12, PCD-13, AUD-13).
5. Remoção do código sem uso (PCD-15).
6. Rótulo "Orientação da Direção" na P-12 e na P-06. Pode vir já nesta etapa, por ser textual e de origem (parte do PCD-01).

**Critério de aceite:**

- QA P + C + D completo sem regressão;
- regressão visual de pixels nas telas não afetadas;
- cenários C8 e C4-6 da auditoria repetidos.

### B. Evoluções funcionais (protótipo, domínio novo)

1. **Encaminhamento institucional** (DI-02): objeto, bloco na C-03, item na C-01, marca na C-02, confirmação de recebimento, estados, providências, acompanhamento na D-02.
2. **Comunicação com professores** (DI-03): origem, situação, responsável pelo próximo passo e destinatário da resposta; tratamento de orientações simultâneas depois do detalhamento pendente.
3. **Pedidos encerrados** (DI-04): decisão histórica, reabertura com motivo, novo encaminhamento vinculado; bloqueio de orientação que exija resposta sem fluxo.
4. **Situações sensíveis** (DI-05): sinalização, encaminhamento com S1 a S5, abertura direta pela Direção, encerramento institucional, "Em acompanhamento institucional" e comunicação neutra.
5. **Natureza e competência** (DI-01): exibição nos atos; vínculo dos atos da C-03 com a decisão da D-02.

**Critério de aceite:**

- cenários 1 a 12 da auditoria refeitos com o resultado esperado da v1.1;
- dados fictícios;
- sessão demonstrativa compatível (migração de formato se necessário, sem perda).

### C. Governança de acessos

1. Solicitação de concessão pela Coordenação ou pela Direção (DI-06).
2. Concessão como objeto próprio (DI-07): identificador, beneficiário, finalidade, justificativa restrita, escopo, operações, vigência, solicitante, aprovador, versões; concessões simultâneas; homônimos separados.
3. Segregação entre solicitante e aprovador e conflitos de interesse: **depois do detalhamento pendente** (pendências 2 e 3).

**No protótipo, continua registro demonstrativo.** A aplicação real fica na etapa D.

### D. Backend

1. Autenticação individual; múltiplas funções por pessoa.
2. Autorização no servidor por função, operação e objeto; competência transversal da Direção; exclusões fixas.
3. Persistência (banco de dados) dos objetos atuais e dos novos.
4. Autoria e carimbos do servidor (fecha PCD-07 e PCD-16).
5. Política de informação por categoria (DI-08), com registro de leitura e finalidade.
6. Trilha de auditoria protegida (DI-10).
7. Exportações conforme política (PCD-09, pendência 4).
8. Testes negativos de acesso (AUD-07, AUD-15).

Pré-requisitos: contrato de backend e Emusys (AUD-19); especificação técnica com estados e transições (pendência 5); schema, **não criado nesta etapa**.

### E. Integração Emusys

Conforme a disponibilidade **confirmada** da API:

- identificadores de pessoa e matrícula;
- vínculo professor-turma e cadastro docente (AUD-20);
- agenda e ocorrências (PCD-17);
- situação da matrícula;
- público do mural (AUD-08).

Nada é presumido antes do contrato técnico.

## 3. Ordem recomendada

A → B → C (protótipo) em paralelo com a especificação de D; E depois do contrato técnico. A D-05 e os perfis S, A, T e F só depois de A e B.
