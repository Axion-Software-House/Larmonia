# MMA-01 · Operações (funcionalidades de escrita)

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

62 operações de escrita inventariadas no protótipo (DPD20 E2, ESC-01 a ESC-62) e 22 identificadores propostos nos contratos (ESC-63 a ESC-84), dos quais 3 retirados. "Comprovada" significa que a operação existe no protótipo, **não** que está implementada no servidor.

| Id | Telas | Ação | Ator | Competência | Situação | Classe | Local no código |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ESC-01 | P-04 | Criar ou versionar registro de aula, com participação por aluno | Professor | Titular ou substituto na data da aula (RQ-07) | Comprovada | A | features/professor/records.tsx:189 (formulário em record-views.tsx:367) |
| ESC-02 | P-10 | Registrar aula como substituto | Professor substituto | Substituição vigente na aula (DI-06); não transfere titularidade | Comprovada | A | features/professor/substitution-view.tsx:343 (mesmo onSave da ESC-01) |
| ESC-03 | P-05 | Nova versão do Momento Atual; versão anterior para o histórico; evento de atividade | Professor | Titular da Jornada | Comprovada | A | features/professor/records.tsx:317 (formulário em record-views.tsx:693) |
| ESC-04 | P-09 | Salvar ou reenviar versão do relatório semestral; evento | Professor | Autoria pedagógica do professor titular | Comprovada | A | features/professor/records.tsx:442 e :574; report-view.tsx:447 |
| ESC-05 | C-07, P-09 | Aprovar versão ou solicitar ajuste por bloco | Coordenação; Direção (transversal) | Revisão e aprovação de relatório (DI-01) | Comprovada (duas implementações) | A | features/coordenacao/reports-view.tsx:550; features/professor/records.tsx:513 |
| ESC-06 | C-07 | Registrar entrega do relatório à família (falha registrada como falha) | Coordenação | Entrega após aprovação | Comprovada | A | features/coordenacao/closure.tsx:83 |
| ESC-07 | P-08 | Revisar mapa de nivelamento por critério; evento | Professor | Titular; ciclo de Nivelamento | Comprovada | A | features/professor/learning.tsx:164 |
| ESC-08 | P-16 | Criar ou editar observação MISA; evento | Professor | Titular; IM1 a IM3 | Comprovada (duas implementações) | A | features/professor/evolution-view.tsx:533; features/professor/learning.tsx:478 |
| ESC-09 | P-19 | Salvar planejamento da aula (privado do professor) | Professor | Só o próprio professor; exclusão fixa para os demais (categoria E) | Comprovada | A | features/professor/plan-view.tsx:413 |
| ESC-10 | P-06 | Criar pedido de apoio | Professor | Titular ou substituto | Comprovada | A | features/professor/support.tsx:867 |
| ESC-11 | P-06 | Responder, complementar ou atualizar pedido | Professor | Autor do pedido ou destinatário da orientação | Comprovada | A | features/professor/support.tsx:498 |
| ESC-12 | P-06 | Marcar pedido como lido pelo professor | Professor | Próprio pedido | Comprovada | C | features/professor/support.tsx:166 |
| ESC-13 | P-03 | Registrar leitura de orientação | Professor | Destinatário da orientação | Comprovada | A | features/professor/journey.tsx:61 e :246 |
| ESC-14 | P-07 | Indicar experiência musical ou Recital | Professor | Titular | Comprovada | A | features/professor/experiences.tsx:79 (formulário em experience-view.tsx:164) |
| ESC-15 | P-01, P-07 | Registrar disponibilidade do professor para oferta | Professor | Próprio professor | Comprovada (duas implementações) | A | components/organisms/mural.tsx:157; features/professor/experience-view.tsx:533 |
| ESC-16 | P-07, C-12 | Registrar ou alterar apresentação no Recital (edição, repertório) | Professor; Coordenação | Titular; Coordenação na C-12 | Comprovada | A | features/professor/experiences.tsx:682 |
| ESC-17 | C-12 | Registrar realização da apresentação; evento | Coordenação | Registro de realização (C-12) | Comprovada | A | features/professor/experiences.tsx:481 (usado em recital-view.tsx:834) |
| ESC-18 | P-14 | Informar inconsistência cadastral | Professor | Qualquer professor sobre suas Jornadas | Comprovada | A | features/professor/issue-view.tsx:233 |
| ESC-19 | P-15 | Alterar foto do perfil | Professor | Próprio perfil | Comprovada | C | features/professor/profile-view.tsx:30 |
| ESC-20 | P-15 | Preferências de avisos (mural, eventos) | Professor | Próprio perfil | Comprovada | C | features/professor/profile-view.tsx:273 |
| ESC-21 | P-15, S-11 | Abrir chamado técnico | Qualquer usuário | Próprio chamado | Comprovada | A | features/institutional/technical-support.tsx:36 |
| ESC-22 | S-11 | Responder chamado (técnico) ou confirmar solução e reabrir (solicitante) | Técnico; solicitante | Função técnica; autor do chamado | Comprovada | A | features/institutional/technical-support.tsx:12, :50, :53 |
| ESC-23 | C-03 | Conduzir pedido: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir; entradas internas C1; origem do ato | Coordenação; Direção | Competência sobre pedidos (DI-04); origem explícita (A6.2) | Comprovada | A | features/coordenacao/support-detail.tsx:891 |
| ESC-24 | C-03 | Marcar pedido como visto pela Coordenação | Coordenação | Leitura | Comprovada | C | features/coordenacao/support-detail.tsx:198 |
| ESC-25 | C-08 | Orientar sobre leitura de nivelamento (finalidade escolhida) | Coordenação | Orientação com origem (DI-03) | Comprovada | A | features/coordenacao/levelings-view.tsx:1103 |
| ESC-26 | C-06 | Abrir ciclo pedagógico e criar tarefas por Jornada elegível | Coordenação | Gestão de ciclos | Comprovada | A | features/coordenacao/cycles-view.tsx:296 |
| ESC-27 | C-06 | Atualizar prazo, encerrar ou reabrir ciclo | Coordenação | Gestão de ciclos | Comprovada | A | features/coordenacao/closure.tsx:276 |
| ESC-28 | C-06, C-08 | Validar ou devolver tarefa ou leitura de nivelamento (com dimensão) | Coordenação | Revisão de tarefas | Comprovada | A | features/coordenacao/closure.tsx:396 |
| ESC-29 | C-08 | Validar ou devolver exceção "Não aplicável" | Coordenação | Validação de exceção | Comprovada | A | features/coordenacao/closure.tsx:159 |
| ESC-30 | C-09, C-12 | Decidir indicação: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar | Coordenação | Decisão sobre indicações | Comprovada | A | features/professor/experiences.tsx:272 (usado em experiences-view.tsx:621 e recital-view.tsx:821) |
| ESC-31 | C-13 | Criar oferta (Encontro ou Sessão Musical) com condição de acesso | Coordenação | Gestão de ofertas | Comprovada | A | features/coordenacao/offers.tsx:197 |
| ESC-32 | C-13 | Alterar situação, vagas, data ou horário da oferta | Coordenação | Gestão de ofertas | Comprovada | A | features/coordenacao/offers.tsx:283 |
| ESC-33 | C-13 | Registrar presença do participante na oferta | Coordenação | Registro de presença em oferta | Comprovada | A | features/coordenacao/offers.tsx:370 |
| ESC-34 | C-10 | Encaminhar, conferir, encerrar ou reabrir inconsistência | Coordenação | Tratamento de inconsistências | Comprovada | A | features/coordenacao/inconsistencies-view.tsx:787 |
| ESC-35 | C-11 | Abrir, manter, ajustar, encerrar ou reabrir acompanhamento Singular (campos C1 e compartilhados) | Coordenação; Direção | Singular (Direção com participação plena) | Comprovada | A | features/coordenacao/singular-view.tsx:910 |
| ESC-36 | C-14 | Registrar substituição temporária ou troca definitiva de professor | Coordenação | Trocas e substituições; troca definitiva por regra única (`currentTeacher`) | Comprovada | A | features/coordenacao/transitions-view.tsx:908 e :914 |
| ESC-37 | C-05 | Publicar orientação geral (por etapa, Jornada ou grupo) | Coordenação | Orientação com origem (DI-03) | Comprovada | A | features/coordenacao/management.tsx:250 |
| ESC-38 | C-01 | Criar ou editar publicação institucional no mural | Coordenação; Direção | Publicação institucional | Comprovada | A | features/coordenacao/mural-management.tsx:16 |
| ESC-39 | C-01, C-03 | Confirmar recebimento, registrar providência, concluir ou devolver encaminhamento | Coordenação | Responsável pelo encaminhamento (DI-02) | Comprovada | A | features/coordenacao/forwarding-card.tsx:110 |
| ESC-40 | D-02 | Reenviar ou encerrar encaminhamento com justificativa | Direção | Decisão institucional (exclusiva) | Comprovada | A | features/institutional/direction-forwarding.tsx:73 |
| ESC-41 | D-02 | Registrar decisão institucional versionada (fundamentação C2; decisão compartilhável); criar ou ajustar encaminhamento; orientar | Direção | Exclusiva da Direção (DI-02, DI-08) | Comprovada | A | features/institutional/direction-sensitive.tsx:774 |
| ESC-42 | D-03 | Registrar concessão extraordinária (modelo provisório `access:<nome>`) | Direção | Decisão de concessão (exclusiva) | Comprovada (diverge do modelo aprovado) | A | features/institutional/direction-access.tsx:435 |
| ESC-43 | D-05 | Configurações institucionais (revisão da Jornada, aprovador de relatório etc.) | Direção | Configurações (exclusiva) | Comprovada | C | features/institutional/direction.tsx:24 |
| ESC-44 | A-01 | Retorno operacional sobre inconsistência | Atendimento | Função fora da V1.0 | Comprovada | A | features/institutional/operations.tsx:29 |
| ESC-45 | T-01 | Preparar reprocessamento da integração | Técnico | Função técnica | Comprovada (simulação) | C | features/institutional/operations.tsx:83 |
| ESC-46 | T-03 | Conferência de matriz para publicação | Técnico | Publicação de matrizes conferidas | Comprovada (simulação) | C | features/institutional/operations.tsx:125 |
| ESC-47 | T-04 | Plano de verificação de recuperação | Técnico | Operação | Comprovada (simulação) | C | features/institutional/operations.tsx:163 |
| ESC-48 | F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08, F-09, F-10, F-11, F-12 | Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença | Professor; Coordenação; ministrante | Conforme a Formação MIL (categoria D) | Comprovada (demonstrativa) | A | features/institutional/formation.tsx:106, 220, 288, 334, 368, 391, 429, 445, 481, 503, 519 |
| ESC-49 | F (evidências) | Anexar arquivo como evidência (conteúdo gravado no estado) | Professor | Formação | Comprovada | C | features/institutional/evidence.tsx:46 |
| ESC-50 | S-02 | Marcar avisos como lidos | Qualquer usuário | Próprios avisos | Comprovada | C | features/institutional/screens.tsx:50 |
| ESC-51 | S-04 | Solicitar recuperação de acesso (grava o e-mail digitado como registro institucional) | Visitante | Recuperação segura (C3) | Comprovada (simulação; duas implementações) | C | features/institutional/screens.tsx:82; features/access/access.tsx:413 |
| ESC-52 | Todas | Guardar o contexto de navegação (pessoa, aula, grupo selecionados) | Usuário | Nenhuma | Comprovada | B | components/atoms/portal-link.tsx:48; components/templates/screen-page.tsx:95 |
| ESC-53 | P-18 | Data consultada na Agenda | Professor | Nenhuma | Comprovada | B | features/professor/agenda-view.tsx:245 |
| ESC-54 | Formulários | Guardar e limpar rascunhos não enviados | Usuário | Nenhuma | Comprovada | B | infrastructure/use-draft.ts:20 e :32 |
| ESC-55 | Formulários | Marcar rascunho legado como resolvido após gravar | Usuário | Nenhuma | Comprovada | C | components/organisms/record-form.tsx:410 |
| ESC-56 | Todas | Trilha de navegação e endereço de retorno | Usuário | Nenhuma | Comprovada | B | components/templates/portal-shell.tsx:271; components/atoms/portal-link.tsx:54 |
| ESC-57 | P-13, P-18 | Posição de rolagem para retorno | Usuário | Nenhuma | Comprovada | B | infrastructure/use-route-position.ts:15; agenda-view.tsx:257, :390; timeline-view.tsx:714, :772 |
| ESC-58 | C-07 | Pré-preencher o rascunho de ajuste com o bloco escolhido | Coordenação | Nenhuma | Comprovada | B | features/coordenacao/reports-view.tsx:385 |
| ESC-59 | Todas | Gravar todo o estado; cópia antes da primeira gravação | Sistema | Nenhuma | Comprovada | C | infrastructure/session-repository.ts (update; BACKUP_KEY) |
| ESC-60 | Várias | Acrescentar evento de atividade à linha do tempo | Sistema, em nome do autor | A do ato de origem | Comprovada | A | domain/records.ts:79 (chamado por ESC-03, 04, 07, 08, 09, 14, 16, 17) |
| ESC-61 | D-02, D-03, D-05, C-01, S-04 | Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois | Sistema | A do ato de origem | Comprovada | A | features/institutional/shared.tsx:14 |
| ESC-62 | C-12 | Exportar listas do Recital em CSV (saída de dados, não gravação) | Coordenação | Política de exportações (D-PD-15) | Comprovada | C | infrastructure/export-csv.ts (chamado em recital-view.tsx:158 e :199) |
| ESC-63 | C-13, P-07 | Contratos: CT-05 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-64 | C-02, C-03 | Contratos: CT-06 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-65 | C-03, D-02 | Contratos: CT-07 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-66 | C-03, D-02 | Contratos: CT-07 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-67 | Sem tela | Contratos: CT-08 |  |  | Retirada (CT-08 substituído, E1 v1.6) |  | Não implementada |
| ESC-68 | Sem tela | Contratos: CT-08 |  |  | Retirada (CT-08 substituído, E1 v1.6) |  | Não implementada |
| ESC-69 | Sem tela | Contratos: nenhum |  |  | Retirada (RFD-01; REGISTRO_CORRECOES_RFD01) |  | Não implementada |
| ESC-70 | C-12 | Contratos: CT-11 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-71 | C-12 | Contratos: CT-11 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-72 | C-12 | Contratos: CT-11 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-73 | D-02 | Contratos: CT-14 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-74 | D-02, D-03 | Contratos: CT-15 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-75 | C-13 | Contratos: CT-02, CT-16 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-76 | C-13, P-07 | Contratos: CT-17 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-77 | C-07, P-09 | Contratos: CT-19 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-78 | C-07, P-09 | Contratos: CT-19 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-79 | C-11 | Contratos: CT-20 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-80 | C-11 | Contratos: CT-20 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-81 | C-11 | Contratos: CT-20 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-82 | D-02, D-03 | Contratos: CT-21 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-83 | D-02, D-03 | Contratos: CT-21 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
| ESC-84 | D-02, D-03 | Contratos: CT-15, CT-21 |  |  | Proposta (identificador proposto no CT; a confirmar pela AXION) |  | Não implementada |
