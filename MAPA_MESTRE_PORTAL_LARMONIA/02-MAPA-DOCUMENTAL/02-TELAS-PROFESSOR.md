# MMA-01B · Fichas das telas · Professor

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

18 tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.

### P-01 · Início
**Cor documental:** Verde. **Finalidade:** Reunir o dia e as ações que precisam de atenção.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M10 |
| Rota no protótipo | /nova/professor/inicio/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01, F09 (sem definição documental localizada) |
| Código da tela | `features/professor/overview.tsx` → `ProfessorHome`, `organisms/today-lessons.tsx`, `organisms/mural.tsx` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Agenda por ocorrência com dia/data, organização, participantes e cancelamentos; pendências espelhadas; Mural com ciclos, comunicados, disponibilidade e alunos confirmados no Recital.

Regras exibidas no catálogo: A agenda vem do Emusys. Não há meta de registros ou indicador de desempenho docente.

Ações (operações do protótipo):

- ESC-15: Registrar disponibilidade do professor para oferta (Comprovada (duas implementações))

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-15: Nenhuma

**3. Navegação**

Entrada principal (TR01): Login (S-01), menu. Saídas principais (TR01): Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural.

Entradas: S-01 (TR01).

Saídas: P-03 (TR01), P-04 (TR01), P-10 (TR01), P-11 (TR01), P-12 (TR01), P-18 (TR01), P-02 (TR01).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-15: Professor (Próprio professor) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M10 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-02 · Meus alunos
**Cor documental:** Amarelo. **Finalidade:** Encontrar os vínculos sob responsabilidade do professor.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M2 |
| Rota no protótipo | /nova/professor/alunos/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01 (sem definição documental localizada) |
| Código da tela | `features/professor/roster.tsx` → `Students`, `RosterCard` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Busca sem sobreposição, filtro de funil e agrupamento por dia/horário. Resumo separa alunos, Jornadas, individuais, duplas, turmas e mapas pendentes.

Regras exibidas no catálogo: Uma pessoa pode aparecer em modalidades diferentes. Vínculos encerrados deixam a carteira ativa, preservando o histórico autorizado.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entrada principal (TR01): Menu, P-01. Saídas principais (TR01): P-03 (Jornada), P-14, P-18.

Entradas: P-01 (TR01), P-15 (TR01).

Saídas: P-03 (TR01), P-14 (TR01), P-18 (TR01).

Fluxos: FX-01 Jornada Musical.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | Não documentado |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 2 (tela listada no plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-03 · Ficha do aluno
**Cor documental:** Amarelo. **Finalidade:** Entender o Momento Atual antes de agir.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/jornada/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01, F02 (sem definição documental localizada) |
| Código da tela | `features/professor/journey.tsx` → `Journey`, `Guidance`, `organisms/journey-history-tabs.tsx` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Última aula e Histórico de aulas junto ao cartão. Momento Atual recolhido. Registrar aula como ação principal; apoio e indicação mudam conforme o estado.

Regras exibidas no catálogo: Professor acessa somente jornadas autorizadas. Não existe nível geral da pessoa nem edição administrativa nessa ficha.

Ações (operações do protótipo):

- ESC-13: Registrar leitura de orientação (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-13: Nenhuma

**3. Navegação**

Entrada principal (TR01): P-02, P-01, Agenda, cartões. Saídas principais (TR01): P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações).

Entradas: P-01 (TR01), P-02 (TR01), P-04 (TR01), P-05 (TR01), P-06 (TR01), P-07 (TR01), P-08 (TR01), P-09 (TR01), P-10 (TR01), P-12 (TR01), P-14 (TR01), P-16 (TR01), P-17 (TR01), P-18 (TR01), P-19 (TR01).

Saídas: P-04 (TR01), P-05 (TR01), P-06 (TR01), P-07 (TR01), P-08 (TR01), P-16 (TR01), P-09 (TR01), P-13 (TR01), P-14 (TR01), P-19 (TR01), P-17 (TR01).

Fluxos: FX-01 Jornada Musical.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-13: Professor (Destinatário da orientação) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-31 Leitura de orientação.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-04 · Registrar aula
**Cor documental:** Amarelo. **Finalidade:** Preservar uma observação útil à continuidade.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/registro/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F03 (sem definição documental localizada) |
| Código da tela | `features/professor/records.tsx` → `LessonRecord` → `record-views.tsx` → `LessonRecordView` + `RecordForm` (stitch) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Registro por ocorrência com foco, vivência, evidências, apoios e continuidade. Uma versão compartilhada por dupla/turma; participação e observação individual quando relevante.

Regras exibidas no catálogo: Cancelamento não gera pendência. Ausente não recebe conteúdo como vivenciado. Registro geral é armazenado uma vez; observações dos colegas não aparecem no histórico individual. Não altera automaticamente Momento Atual ou mapa.

Ações (operações do protótipo):

- ESC-01: Criar ou versionar registro de aula, com participação por aluno (Comprovada)

Estados:

- CT-09: Registrado; nova versão em caso de edição

Validações:

- ESC-01: Versão esperada; aula realizada ou confirmada; só o próprio autor edita; participação de todos os alunos
- CT-09: Titularidade vigente na data, pelo relógio do servidor; autoria

**3. Navegação**

Entrada principal (TR01): P-03, P-18, P-11, P-01. Saídas principais (TR01): P-03, P-06 (pedir apoio), versões.

Entradas: P-01 (TR01), P-03 (TR01), P-18 (TR01), P-11 (TR01), P-13 (TR01), P-19 (TR01).

Saídas: P-03 (TR01), P-06 (TR01).

Fluxos: FX-02 Registro pedagógico da aula, FX-06 Núcleo Singular.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-09: O autor; a Coordenação (C-11 e categoria B); a Direção |
| Executa | ESC-01: Professor (Titular ou substituto na data da aula (RQ-07)); CT-09: Professor que assumiu a titularidade pela C-14 no Nível 3 (titular vigente) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-09: O autor, por nova versão |
| Encerra | Sem operação de encerramento |
| Restrições | CT-09 (protegido): Sem C1; sem planejamento privado de outro professor; registros do titular anterior preservados e com a autoria original; CT-09 (proibido): Registrar sem titularidade vigente; alterar registros do titular anterior; duplicar aula regular; criar tela exclusiva |

**5. Dados e entidades:** EN-10 Ocorrência de aula, EN-11 Registro de aula.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Verificações de módulo em tools/ (verify_professor, verify_temporal) |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-15: Registro do titular no Nível 3 com natureza "Atendimento Singular" e nível de suporte; VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-09: Novo titular registra na P-04 com autoria própria; antes da troca na C-14 recebe E-PERM; registros anteriores intactos |

**7. Referências:** contratos CT-09; fontes CAT, NAV, E3v12, TR01.

---

### P-05 · Revisar Momento Atual
**Cor documental:** Verde. **Finalidade:** Revisar a síntese sem reescrever o que continua válido.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/momento/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F02 (sem definição documental localizada) |
| Código da tela | `records.tsx` → `MomentRecord` → `record-views.tsx` → `MomentRecordView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Formulário preenchido em três seções, rascunho por Jornada, comparação e confirmação única. Revisão sem mudança não duplica conteúdo.

Regras exibidas no catálogo: Campos intocados são preservados. Nova versão mantém a anterior. Confirmação sem mudança registra revisão. O mapa permanece separado.

Ações (operações do protótipo):

- ESC-03: Nova versão do Momento Atual; versão anterior para o histórico; evento de atividade (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-03: Versão esperada

**3. Navegação**

Entrada principal (TR01): P-03, P-11, P-19. Saídas principais (TR01): P-03; versões.

Entradas: P-03 (TR01), P-11 (TR01), P-19 (TR01), P-13 (TR01).

Saídas: P-03 (TR01).

Fluxos: FX-02 Registro pedagógico da aula.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-03: Professor (Titular da Jornada) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-12 Momento Atual.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | verify_professor (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-06 · Pedir apoio
**Cor documental:** Amarelo. **Finalidade:** Levar à Coordenação uma necessidade observada.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/professor/apoio/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07 (sem definição documental localizada) |
| Código da tela | `features/professor/support.tsx` → `TeacherSupport`, `TeacherReply`, `NewRequest` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Outro exige texto. Solicitação, complementos e orientação permanecem conectados. Reentrada abre acompanhamento, com histórico e novo assunto explícito.

Regras exibidas no catálogo: O professor não escolhe setor. Em risco imediato, o Portal orienta contato direto com Coordenação ou Direção. Apoio não equivale a encaminhamento automático ao Singular.

Ações (operações do protótipo):

- ESC-10: Criar pedido de apoio (Comprovada)
- ESC-11: Responder, complementar ou atualizar pedido (Comprovada)
- ESC-12: Marcar pedido como lido pelo professor (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-10: Assunto, observação, estratégias e prioridade obrigatórios (domínio)
- ESC-11: Histórico não mudou desde a leitura (B2.1); regras de resposta
- ESC-12: Nenhuma

**3. Navegação**

Entrada principal (TR01): P-03, P-04, P-12, P-11. Saídas principais (TR01): P-03, P-12; acompanhamento do mesmo pedido.

Entradas: P-03 (TR01), P-04 (TR01), P-12 (TR01), P-11 (TR01), P-13 (TR01).

Saídas: P-03 (TR01), P-12 (TR01).

Fluxos: FX-03 Pedido de apoio.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-10: Professor (Titular ou substituto); ESC-11: Professor (Autor do pedido ou destinatário da orientação); ESC-12: Professor (Próprio pedido) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-16 Pedido de apoio, EN-17 Entrada do histórico do pedido.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | createSupport em 12 testes de domínio; migration.test.ts; reply em 10 testes de domínio |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-07 · Indicar uma experiência
**Cor documental:** Amarelo. **Finalidade:** Sugerir uma experiência coerente com o momento do aluno.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M7 |
| Rota no protótipo | /nova/professor/experiencias/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F08 (sem definição documental localizada) |
| Código da tela | `features/professor/experience-view.tsx` → `TeacherExperiences` (regras em `experiences.tsx`) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Escolha contextual, evidências, contribuição e cuidados. Recital separa leitura docente, análise, confirmação e preparação; apresentação é compartilhada sem duplicação.

Regras exibidas no catálogo: A indicação segue para análise. Não confirma vaga, participação ou pagamento. Professor vê apenas a condição operacional necessária do plano.

Ações (operações do protótipo):

- ESC-14: Indicar experiência musical ou Recital (Comprovada)
- ESC-15: Registrar disponibilidade do professor para oferta (Comprovada (duas implementações))
- ESC-16: Registrar ou alterar apresentação no Recital (edição, repertório) (Comprovada)

Ações propostas nos contratos:

- ESC-63: CT-05
- ESC-76: CT-17

Estados:

- CT-03: Disponibilidade informada (por data): pode participar ou não pode. Depois da confirmação: mudança sinalizada, aguardando decisão da Coordenação. Disponibilidade não é confirmação
- CT-05: Participação confirmada; participação alterada; confirmação cancelada. Alteração e cancelamento só pela Coordenação (CT-17)
- CT-17: Participação confirmada; participação alterada; confirmação cancelada

Validações:

- ESC-14: Tipo; descrição de outra experiência; edição do Recital; não presumir aptidão
- ESC-15: Nenhuma
- ESC-16: Versão esperada; edição informada; participantes e duração de 1 a 180 segundos; confirmação só na própria edição
- CT-03: Encontro publicado e não cancelado; data pertencente ao Encontro; professor de núcleo participante; vínculo obrigatório com o Encontro e com o professor
- CT-05: Professor de núcleo participante; data do Encontro; versão; não confirmar duas vezes a mesma participação
- CT-17: Existe sinalização ou participação confirmada; versão esperada; competência

**3. Navegação**

Entrada principal (TR01): P-03, P-11. Saídas principais (TR01): P-03; ofertas da Coordenação.

Entradas: P-03 (TR01), P-11 (TR01), P-13 (TR01).

Saídas: P-03 (TR01).

Fluxos: FX-07 Experiências musicais (indicações), FX-08 Recital Larmonia, FX-09 Encontros e Sessões Musicais.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-03: O próprio professor; Coordenação; Direção; CT-05: O professor confirmado; Coordenação; Direção; CT-17: O professor; Coordenação; Direção |
| Executa | ESC-14: Professor (Titular); ESC-15: Professor (Próprio professor); ESC-16: Professor; Coordenação (Titular; Coordenação na C-12); CT-03: Professor de núcleo participante, sobre si mesmo; CT-05: Coordenação; Direção; CT-17: Coordenação; Direção |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-03: O próprio professor, por nova versão, antes e depois da confirmação. Depois da confirmação, a alteração não muda o estado oficial da participação; CT-05: Coordenação: manter, alterar ou cancelar (CT-17). O professor nunca altera o estado oficial; CT-17: Coordenação, por nova decisão |
| Encerra | Sem operação de encerramento |
| Restrições | CT-03 (protegido): Disponibilidade de um professor não aparece a outro professor; CT-05 (protegido): Nenhum dado de aluno; CT-17 (protegido): Nenhum dado de aluno; CT-03 (proibido): Disponibilidade sem vínculo com Encontro, data e professor; tratar disponibilidade como participação; cancelar automaticamente a confirmação por mudança de disponibilidade; CT-05 (proibido): Confirmação automática a partir da disponibilidade; confirmação sem responsável; confirmar professor fora dos núcleos participantes; CT-17 (proibido): Cancelamento automático pela sinalização; decisão pelo professor |

**5. Dados e entidades:** EN-25 Indicação de experiência, EN-26 Apresentação no Recital.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico; verify_base_c_final (módulo) |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-03: Depois da confirmação, o professor sinaliza indisponibilidade e a participação continua confirmada até a decisão da Coordenação; o histórico mostra as versões; CT-05: Encontro, professor, data, responsável, data e hora e estado gravados; o professor vê "participação confirmada" só depois deste ato; CT-17: Sinalização não muda o estado; só a decisão da Coordenação muda; histórico com a sinalização e a decisão |

**7. Referências:** contratos CT-03, CT-05, CT-17; fontes CAT, NAV, E3v12, TR01.

---

### P-08 · Nivelamento MIL
**Cor documental:** Amarelo. **Finalidade:** Registrar a leitura de cada conteúdo com evidências e histórico.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M4 |
| Rota no protótipo | /nova/professor/nivelamento/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F04 (sem definição documental localizada) |
| Código da tela | `features/professor/learning.tsx` → `LearningMap` → `map-view.tsx` → `MapView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Matriz por conteúdo, dimensões Musical e Técnica, cinco níveis de referência, revisão dos dez conjuntos e histórico.

Regras exibidas no catálogo: Não atribui nível geral nem nível único por dimensão. Não aplicável exige justificativa e vigência. Sem evidência permanece Não observado.

Ações (operações do protótipo):

- ESC-07: Revisar mapa de nivelamento por critério; evento (Comprovada)

Estados:

- CT-13: Registrada; nova versão em caso de edição

Validações:

- ESC-07: Versão esperada; todos os critérios revistos nas duas dimensões
- CT-13: Dimensões só entre as quatro, sem repetição, de zero a quatro; descrição obrigatória; sem nível nem nota

**3. Navegação**

Entrada principal (TR01): P-03, P-11. Saídas principais (TR01): P-03; versões. Para IM1/2/3, mostra a Evolução antiga embutida (congelada).

Entradas: P-03 (TR01), P-11 (TR01), P-13 (TR01).

Saídas: P-03 (TR01).

Fluxos: FX-04 Nivelamento e MISA.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-13: Professor autor; Coordenação; Direção, conforme a categoria B |
| Executa | ESC-07: Professor (Titular; ciclo de Nivelamento); CT-13: Professor titular ou substituto no período, autor |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-13: O autor, por nova versão |
| Encerra | Sem operação de encerramento |
| Restrições | CT-13 (protegido): Sem C1; CT-13 (proibido): Gravar MISA pela P-08; dois formulários de edição; atribuir nível ou nota às dimensões |

**5. Dados e entidades:** EN-13 Leitura de nivelamento.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | verify_native_routes (módulo) |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-13: Observação com zero e com quatro dimensões aceitas; quinta dimensão devolve E-VAL; P-08 não grava |

**7. Referências:** contratos CT-13; fontes CAT, NAV, E3v12, TR01.

---

### P-09 · Relatório semestral
**Cor documental:** Amarelo. **Finalidade:** Construir uma síntese acessível do percurso.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/relatorio/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F05 (sem definição documental localizada) |
| Código da tela | `records.tsx` → `ReportRecord` → `report-view.tsx` → `ReportView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Blocos de relatório, ajuste pedido pela Coordenação e revisão antes do encaminhamento demonstrativo.

Regras exibidas no catálogo: A proposta só organiza registros existentes. Professor revisa o conteúdo; envio à família depende de aprovação e perfil autorizado.

Ações (operações do protótipo):

- ESC-04: Salvar ou reenviar versão do relatório semestral; evento (Comprovada)
- ESC-05: Aprovar versão ou solicitar ajuste por bloco (Comprovada (duas implementações))

Ações propostas nos contratos:

- ESC-77: CT-19
- ESC-78: CT-19

Estados:

- CT-19: Em elaboração; Em revisão; Ajustes solicitados; Aprovado; Em retificação; Retificado (P-R7). Correspondência com os estados atuais no E2 v1.3

Validações:

- ESC-04: Versão esperada
- ESC-05: Versão esperada; só em "Em análise"; comentário obrigatório no ajuste
- CT-19: Só sobre relatório Aprovado ou Retificado; justificativa obrigatória; reenvio comum sobre versão aprovada recusado (E-VAL)

**3. Navegação**

Entrada principal (TR01): P-03, P-11. Saídas principais (TR01): P-03; devolução por bloco.

Entradas: P-03 (TR01), P-11 (TR01), P-13 (TR01).

Saídas: P-03 (TR01).

Fluxos: FX-05 Relatório semestral.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-19: Professor autor; Coordenação; Direção; família só a versão entregue (ESC-06) |
| Executa | ESC-04: Professor (Autoria pedagógica do professor titular); ESC-05: Coordenação; Direção (transversal) (Revisão e aprovação de relatório (DI-01)); CT-19: Solicitar: professor autor, com justificativa. Decidir: Coordenação |
| Aprova ou decide | ESC-05: Coordenação; Direção (transversal) |
| Altera depois | CT-19: Novas retificações seguem o mesmo procedimento |
| Encerra | Sem operação de encerramento |
| Restrições | CT-19 (protegido): Sem mudança: conteúdo pedagógico conforme a categoria B; CT-19 (proibido): Sobrescrever versão aprovada; reenvio comum; tratar aprovação da nova versão como entrega |

**5. Dados e entidades:** EN-15 Relatório semestral.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4); VT-20: Estados e mensagens da retificação (textos da P-R7) |
| Aceite | CT-19: Retificação gera nova versão rastreável; a anterior continua acessível no histórico autorizado; mensagens: durante, "Este relatório possui uma versão aprovada. A correção será registrada como uma nova versão, preservando o histórico anterior."; depois, "Relatório retificado. A versão anterior permanece preservada no histórico." |

**7. Referências:** contratos CT-19; fontes CAT, NAV, E3v12, TR01.

---

### P-10 · Aula de substituição
**Cor documental:** Verde. **Finalidade:** Conduzir e registrar uma substituição autorizada.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M2 |
| Rota no protótipo | /nova/professor/substituicao/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F06 (sem definição documental localizada) |
| Código da tela | `records.tsx` → `LessonRecord substitution` → `substitution-view.tsx` → `SubstitutionView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Referências de continuidade e registro do professor substituto, com edição no próprio bloco e versões.

Regras exibidas no catálogo: Troca e rematrícula preservam a jornada; troca de instrumento cria outra jornada relacionada. Coordenação registra autoria quando o anterior está indisponível.

Ações (operações do protótipo):

- ESC-02: Registrar aula como substituto (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-02: As da ESC-01 e substituição disponível

**3. Navegação**

Entrada principal (TR01): P-18 (ocorrência), P-01, P-11. Saídas principais (TR01): P-18 ("Voltar para a Agenda"), P-03.

Entradas: P-01 (TR01), P-18 (TR01), P-11 (TR01), P-13 (TR01), P-19 (TR01).

Saídas: P-18 (TR01), P-03 (TR01).

Fluxos: FX-02 Registro pedagógico da aula.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-02: Professor substituto (Substituição vigente na aula (DI-06); não transfere titularidade) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 2 (tela listada no plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-11 · Pendências
**Cor documental:** Verde. **Finalidade:** Reunir tarefas com ação e prazo claros.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/professor/pendencias/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F09 (sem definição documental localizada) |
| Código da tela | `features/professor/pending-view.tsx` → `PendingView`, `DraftRows` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Pendências organizadas por assunto e rascunhos retomáveis no contexto de origem.

Regras exibidas no catálogo: Prazos orientam continuidade. A conclusão encerra a tarefa, sem transformá-la em nota docente.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entrada principal (TR01): Menu, P-01, P-18, P-15 (rascunhos). Saídas principais (TR01): Fluxo de origem de cada pendência; retomar rascunho.

Entradas: P-01 (TR01), P-18 (TR01), P-15 (TR01).

Saídas: P-04 (TR01), P-05 (TR01), P-06 (TR01), P-07 (TR01), P-08 (TR01), P-09 (TR01), P-10 (TR01), P-12 (TR01).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | Não documentado |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-12 · Orientações
**Cor documental:** Verde. **Finalidade:** Acompanhar os retornos da Coordenação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/professor/orientacoes/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07, F09 (sem definição documental localizada) |
| Código da tela | `features/professor/orientations-view.tsx` → `OrientationsView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Ler orientação e contexto permitido; identificar próxima ação; responder complemento; registrar realização e retorno.

Regras exibidas no catálogo: Estados Nova, Lida, Requer ação e Concluída. Concluir a orientação não apaga a situação nem suas decisões.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entrada principal (TR01): Menu, P-01, P-11, P-13. Saídas principais (TR01): P-06 (mesmo caso), P-03; resposta pelo fluxo da P-06.

Entradas: P-01 (TR01), P-06 (TR01), P-11 (TR01), P-13 (TR01).

Saídas: P-06 (TR01), P-03 (TR01).

Fluxos: FX-03 Pedido de apoio.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | Não documentado |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-13 · Histórico do aluno
**Cor documental:** Amarelo. **Finalidade:** Consultar a memória da jornada com autoria.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/historico/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F02, F03, F06 (sem definição documental localizada) |
| Código da tela | `features/professor/timeline-view.tsx` → `TimelineView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar tipo de evento; abrir registros, revisões, orientações e documentos; comparar versões quando pertinente.

Regras exibidas no catálogo: A visibilidade depende do vínculo e da sensibilidade do campo. Correção formal cria nova versão; não altera o passado silenciosamente.

Ações (operações do protótipo):

- ESC-57: Posição de rolagem para retorno (Comprovada)

Estados:

- CT-12: Não se aplica (evento derivado e imutável)

Validações:

- ESC-57: Nenhuma
- CT-12: Só quando a validação formal envolver mudança de nível de ao menos um conteúdo. Avaliação sem evolução validada não gera marco

**3. Navegação**

Entrada principal (TR01): P-03. Saídas principais (TR01): P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição).

Entradas: P-03 (TR01).

Saídas: P-12 (TR01), P-04 (TR01), P-10 (TR01), P-05 (TR01), P-06 (TR01), P-07 (TR01), P-08 (TR01), P-09 (TR01), P-16 (TR01).

Fluxos: FX-01 Jornada Musical, FX-02 Registro pedagógico da aula, FX-04 Nivelamento e MISA.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-12: Quem tem acesso à Linha do Tempo da Jornada (P-13) |
| Executa | ESC-57: Usuário (Nenhuma); CT-12: Ninguém diretamente: o marco é derivado da validação da Coordenação |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-12: Ninguém. Correção do nivelamento gera nova validação e novo marco; o anterior fica no histórico |
| Encerra | Sem operação de encerramento |
| Restrições | CT-12 (protegido): Nenhuma informação sensível na P-13 (LT-1); CT-12 (proibido): Nível geral artificial do aluno; um acontecimento por conteúdo; marco sem validação; marco por avaliação sem evolução |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-13: Marco consolidado de evolução; VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4); VT-17: Rótulo do cartão (D-PD-03): manter o texto da tela aprovada |
| Aceite | CT-12: Validação com três conteúdos alterados gera um único marco com os três (anterior e novo de cada um); avaliação sem mudança não gera marco; repetição da validação (E-DUP) não duplica; nenhum nível geral calculado |

**7. Referências:** contratos CT-12; fontes CAT, NAV, E3v12, TR01.

---

### P-14 · Informar inconsistência
**Cor documental:** Verde. **Finalidade:** Sinalizar divergência administrativa sem corrigir a origem no Portal.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M9 |
| Rota no protótipo | /nova/professor/inconsistencia/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01 (sem definição documental localizada) |
| Código da tela | `features/professor/issue-view.tsx` → `IssueView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Selecionar horário, modalidade, professor, situação ou aluno ausente; descrever o observado; revisar encaminhamento.

Regras exibidas no catálogo: Correção ocorre no Emusys. O Portal recebe a sincronização, mantém o protocolo e informa a resolução ao professor.

Ações (operações do protótipo):

- ESC-18: Informar inconsistência cadastral (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-18: Campos obrigatórios

**3. Navegação**

Entrada principal (TR01): P-03, P-02, P-15. Saídas principais (TR01): P-03; acompanhamento (C-10 / A-01).

Entradas: P-02 (TR01), P-03 (TR01), P-15 (TR01).

Saídas: P-03 (TR01), C-10 (TR01), A-01 (TR01).

Fluxos: FX-12 Integração Emusys (somente leitura).

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-18: Professor (Qualquer professor sobre suas Jornadas) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-29 Inconsistência cadastral.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M9 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-15 · Perfil e suporte
**Cor documental:** Verde. **Finalidade:** Gerir preferências e obter ajuda.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M1 |
| Rota no protótipo | /nova/professor/perfil/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F10 (sem definição documental localizada) |
| Código da tela | `features/professor/profile-view.tsx` → `ProfileView` + `institutional/technical-support.tsx` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Conta, vínculos, foto opcional com enquadramento até 5 MB, preferências, suporte e complementos.

Regras exibidas no catálogo: Não oferece instalação PWA nesta fase. Preferências não ampliam permissões e a saída não mantém conteúdo sensível acessível.

Ações (operações do protótipo):

- ESC-19: Alterar foto do perfil (Comprovada)
- ESC-20: Preferências de avisos (mural, eventos) (Comprovada)
- ESC-21: Abrir chamado técnico (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-19: Nenhuma
- ESC-20: Nenhuma
- ESC-21: Campos obrigatórios

**3. Navegação**

Entrada principal (TR01): Menu. Saídas principais (TR01): P-02, P-11 (rascunhos), S-01 (encerrar sessão); chamados técnicos.

Entradas: nenhuma além do menu.

Saídas: P-11 (TR01), P-14 (TR01), P-02 (TR01), S-01 (TR01).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-19: Professor (Próprio perfil); ESC-20: Professor (Próprio perfil); ESC-21: Qualquer usuário (Próprio chamado) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-38 Chamado de suporte técnico.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista |  |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-16 · Evolução individual · Iniciação Musical
**Cor documental:** Amarelo. **Finalidade:** Acompanhar descritivamente a evolução individual da criança.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/evolucao/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Emusys; validação pedagógica; condição de ativação; visual |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F04 (sem definição documental localizada) |
| Código da tela | `features/professor/evolution-view.tsx` → `EvolutionView` |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Referências IM1, IM2 e IM3; observações descritivas por criança, data e autoria; histórico.

Regras exibidas no catálogo: Sem nível, nota, percentual, aprovação, comparação ou passagem automática. MISA é orientação pedagógica.

Ações (operações do protótipo):

- ESC-08: Criar ou editar observação MISA; evento (Comprovada (duas implementações))

Estados:

- CT-13: Registrada; nova versão em caso de edição

Validações:

- ESC-08: Data não futura; versão esperada; só o próprio autor edita
- CT-13: Dimensões só entre as quatro, sem repetição, de zero a quatro; descrição obrigatória; sem nível nem nota

**3. Navegação**

Entrada principal (TR01): P-03 (jornada IM1/IM2/IM3). Saídas principais (TR01): P-03.

Entradas: P-03 (TR01), P-13 (TR01).

Saídas: P-03 (TR01).

Fluxos: FX-04 Nivelamento e MISA.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-13: Professor autor; Coordenação; Direção, conforme a categoria B |
| Executa | ESC-08: Professor (Titular; IM1 a IM3); CT-13: Professor titular ou substituto no período, autor |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-13: O autor, por nova versão |
| Encerra | Sem operação de encerramento |
| Restrições | CT-13 (protegido): Sem C1; CT-13 (proibido): Gravar MISA pela P-08; dois formulários de edição; atribuir nível ou nota às dimensões |

**5. Dados e entidades:** EN-14 Evolução da criança (MISA).

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | verify_professor, verify_approved (módulo) |
| Pendências | Emusys; validação pedagógica; condição de ativação; visual (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-13: Observação com zero e com quatro dimensões aceitas; quinta dimensão devolve E-VAL; P-08 não grava |

**7. Referências:** contratos CT-13; fontes CAT, NAV, E3v12, TR01.

---

### P-18 · Agenda
**Cor documental:** Verde. **Finalidade:** Consultar atendimentos e agir no contexto correto.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M2 |
| Rota no protótipo | /nova/professor/agenda/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01 (sem definição documental localizada) |
| Código da tela | `features/professor/agenda-view.tsx` → `AgendaView` (pendências via `lessonAttention`) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Segunda a sábado; data e navegação; individual, dupla e turma; alertas ligados às solicitações e registros.

Regras exibidas no catálogo: Cancelamento não gera registro pendente. Ler orientação não conclui pedido. Dados ilustrativos.

Ações (operações do protótipo):

- ESC-53: Data consultada na Agenda (Comprovada)
- ESC-57: Posição de rolagem para retorno (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-53: Normalização da data
- ESC-57: Nenhuma

**3. Navegação**

Entrada principal (TR01): Menu, P-01. Saídas principais (TR01): P-03, P-04, P-10, P-19, P-11 (voltando com dia e posição).

Entradas: P-01 (TR01), P-02 (TR01), P-10 (TR01), P-19 (TR01).

Saídas: P-04 (TR01), P-10 (TR01), P-11 (TR01), P-03 (TR01), P-19 (TR01).

Fluxos: FX-02 Registro pedagógico da aula.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-53: Professor (Nenhuma); ESC-57: Usuário (Nenhuma) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 2 (derivada do módulo M2 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---

### P-19 · Planejar aula
**Cor documental:** Verde. **Finalidade:** Preparar o que será trabalhado num encontro antes da aula.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Professor |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/professor/planejamento/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01 (sem definição documental localizada) |
| Código da tela | `features/professor/plan-view.tsx` → `PlanView` (regras em `planning.tsx`: `plannable`, `planFor`, `plans`) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Plano por aula da agenda (individual, dupla ou turma) com objetivo, atividades e sequência, repertório e materiais e observações; base do Momento Atual, da última continuidade e das orientações do Singular; rascunho, conferência e versões; plano visível ao registrar a aula.

Regras exibidas no catálogo: Opcional. Não é meta, nota nem indicador de desempenho docente. Não altera Momento Atual, mapa ou registro de aula. Aula cancelada não recebe plano. Nova versão preserva a anterior.

Ações (operações do protótipo):

- ESC-09: Salvar planejamento da aula (privado do professor) (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-09: Versão esperada; não editar planejamento de outro autor; aula planejável

**3. Navegação**

Entrada principal (TR01): P-18, P-03 (próxima aula). Saídas principais (TR01): P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18.

Entradas: P-03 (TR01), P-18 (TR01).

Saídas: P-05 (TR01), P-03 (TR01), P-04 (TR01), P-10 (TR01), P-18 (TR01).

Fluxos: FX-02 Registro pedagógico da aula.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-09: Professor (Só o próprio professor; exclusão fixa para os demais (categoria E)) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | Sem operação de encerramento |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-24 Planejamento privado.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12, TR01.

---
