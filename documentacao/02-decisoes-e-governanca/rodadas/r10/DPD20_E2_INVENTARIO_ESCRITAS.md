# D-PD-20 · Etapa 2 · Inventário e classificação das operações de escrita (E1 e E2)

Data: 17/11/2026. Código lido no marco `71796a1`, com a árvore de trabalho limpa. **Nenhuma alteração foi feita.**

## 1. Método

- Busquei todos os pontos de gravação, e não só `update` e `saveRecord`. A busca cobriu:
  - chamadas de gravação no estado;
  - o formulário genérico `RecordForm` (34 usos) e `SavedForm` (18 usos), que gravam ao confirmar;
  - gravações e remoções em `sessionStorage`;
  - funções de domínio que produzem novo estado: `createSupport`, `reply`, `decide`, `orientReading`, `actOnForwarding`, `applyDecision`, `saveTransition`, `changeTicket`, `saveIndication`, `event`, `saveRecord`;
  - efeitos ao abrir a tela (`useEffect` que marca leitura).
- Cada operação aponta arquivo e linha conferíveis.
- Os 11 formulários da Formação MIL foram agrupados numa linha (ESC-48), porque usam o mesmo mecanismo e são POS-V1.
- **Testes:** "testes de domínio" são os de `tests/*.test.ts`. "Módulo" indica que uma verificação de `tools/` carrega o arquivo, mas não necessariamente testa aquela gravação.
- **Destino futuro** é proposta de responsabilidade (serviço lógico), não tecnologia.

**Serviços lógicos propostos:**

| Sigla | Serviço | Módulo da Etapa 1 |
| --- | --- | --- |
| SV-ID | Identidade, acesso e perfil | M1 |
| SV-JOR | Pessoas, Jornadas e titularidade | M2 |
| SV-REG | Registro pedagógico e linha do tempo | M3 |
| SV-NIV | Nivelamento e ciclos | M4 |
| SV-APO | Apoio e orientação | M5 |
| SV-SIN | Núcleo Singular | M6 |
| SV-EXP | Experiências, Recital e Encontros | M7 |
| SV-INS | Institucional da Direção (decisões, encaminhamentos, situações sensíveis, concessões, configurações) | M8 |
| SV-INC | Inconsistências | M9 |
| SV-MUR | Mural e avisos | M10 |
| SV-FOR, SV-SUP | Formação e suporte técnico (POS-V1) | M11, M12 |
| SV-INT | Integração Emusys | M13 |
| SV-AUD | Auditoria (transversal) | Transversal |
| Cliente | Permanece no navegador | |

## 2. Resumo

| Classe | Operações |
| --- | ---: |
| A · Institucional persistente | 42 |
| B · Estado local legítimo | 6 |
| C · Exige decisão | 14 |
| **Total** | **62** |

Operações da classe A por serviço: SV-REG 9; SV-EXP 8; SV-APO 6; SV-NIV 5; SV-INS 4; SV-INC 3; SV-SUP 2; SV-SIN 1; SV-JOR 1; SV-MUR 1; SV-FOR 1; SV-AUD 1.

## 3. Matriz (parte 1: identificação)

| Id | Tela | Arquivo | Função | Ação | Dados | Ator | Situação | Classe |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ESC-01 | P-04 | `features/professor/records.tsx:189` (formulário em record-views.tsx:367) | LessonRecord · onSave | Criar ou versionar registro de aula, com participação por aluno | lessons (EN-10, EN-11); retrato das orientações vigentes | Professor | Comprovada | A |
| ESC-02 | P-10 | `features/professor/substitution-view.tsx:343` (mesmo onSave da ESC-01) | LessonRecord · onSave (modo substituição) | Registrar aula como substituto | lessons | Professor substituto | Comprovada | A |
| ESC-03 | P-05 | `features/professor/records.tsx:317` (formulário em record-views.tsx:693) | MomentRecord · onSave | Nova versão do Momento Atual; versão anterior para o histórico; evento de atividade | moments, momentHistory, events (EN-12) | Professor | Comprovada | A |
| ESC-04 | P-09 | `features/professor/records.tsx:442 e :574; report-view.tsx:447` | ReportRecord · onSave | Salvar ou reenviar versão do relatório semestral; evento | professor.reports (EN-15), events | Professor | Comprovada | A |
| ESC-05 | C-07 (e caminho anterior em P-09) | `features/coordenacao/reports-view.tsx:550; features/professor/records.tsx:513` | pickBlock · onSave; ReportRecord · onSave | Aprovar versão ou solicitar ajuste por bloco | professor.reports | Coordenação; Direção (transversal) | Comprovada (**duas implementações**) | A |
| ESC-06 | C-07 | `features/coordenacao/closure.tsx:83` | ReportDelivery · onSave | Registrar entrega do relatório à família (falha registrada como falha) | professor.reports (entrega) | Coordenação | Comprovada | A |
| ESC-07 | P-08 | `features/professor/learning.tsx:164` | frame (revisão do mapa) | Revisar mapa de nivelamento por critério; evento | maps (EN-13), events | Professor | Comprovada | A |
| ESC-08 | P-16 | `features/professor/evolution-view.tsx:533; features/professor/learning.tsx:478` | EvolutionView · onSave; Evolution · onSave | Criar ou editar observação MISA; evento | approved(s).evolution (EN-14), events | Professor | Comprovada (**duas implementações**) | A |
| ESC-09 | P-19 | `features/professor/plan-view.tsx:413` | refs · onSave | Salvar planejamento da aula (privado do professor) | plans (EN-24), events | Professor | Comprovada | A |
| ESC-10 | P-06 | `features/professor/support.tsx:867` | NewRequest · createSupport | Criar pedido de apoio | supports (EN-16, EN-17) | Professor | Comprovada | A |
| ESC-11 | P-06 | `features/professor/support.tsx:498` | TeacherReply · reply | Responder, complementar ou atualizar pedido | supports.log | Professor | Comprovada | A |
| ESC-12 | P-06 | `features/professor/support.tsx:166` | TeacherSupport · markRead | Marcar pedido como lido pelo professor | supports (marca de leitura) | Professor | Comprovada | C |
| ESC-13 | P-03 | `features/professor/journey.tsx:61 e :246` | markRead | Registrar leitura de orientação | professor.read (EN-31) | Professor | Comprovada | A |
| ESC-14 | P-07 | `features/professor/experiences.tsx:79` (formulário em experience-view.tsx:164) | saveIndication | Indicar experiência musical ou Recital | indications (EN-25), events | Professor | Comprovada | A |
| ESC-15 | P-01, P-07 | `components/organisms/mural.tsx:157; features/professor/experience-view.tsx:533` | ParticipationProgramming; offerTitle | Registrar disponibilidade do professor para oferta | availability | Professor | Comprovada (**duas implementações**) | A |
| ESC-16 | P-07, C-12 | `features/professor/experiences.tsx:682` | editionOf · onSave | Registrar ou alterar apresentação no Recital (edição, repertório) | presentations (EN-26), events | Professor; Coordenação | Comprovada | A |
| ESC-17 | C-12 | `features/professor/experiences.tsx:481` (usado em recital-view.tsx:834) | PerformanceForm · onSave | Registrar realização da apresentação; evento | presentations, events | Coordenação | Comprovada | A |
| ESC-18 | P-14 | `features/professor/issue-view.tsx:233` | nameOf · onSave | Informar inconsistência cadastral | inconsistencies (EN-29) | Professor | Comprovada | A |
| ESC-19 | P-15 | `features/professor/profile-view.tsx:30` | setPhoto | Alterar foto do perfil | professor.profile.photo | Professor | Comprovada | C |
| ESC-20 | P-15 | `features/professor/profile-view.tsx:273` | Preferences | Preferências de avisos (mural, eventos) | professor.profile | Professor | Comprovada | C |
| ESC-21 | P-15, S-11 | `features/institutional/technical-support.tsx:36` | TechnicalSupport · onSave | Abrir chamado técnico | professor.supportTickets (EN-38) | Qualquer usuário | Comprovada | A |
| ESC-22 | S-11, T | `features/institutional/technical-support.tsx:12, :50, :53` | changeTicket | Responder chamado (técnico) ou confirmar solução e reabrir (solicitante) | professor.supportTickets | Técnico; solicitante | Comprovada | A |
| ESC-23 | C-03 | `features/coordenacao/support-detail.tsx:891` | options · decide | Conduzir pedido: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir; entradas internas C1; origem do ato | supports (EN-16, EN-17) | Coordenação; Direção | Comprovada | A |
| ESC-24 | C-03 | `features/coordenacao/support-detail.tsx:198` | SupportDetail · markCoordSeen | Marcar pedido como visto pela Coordenação | supports (marca) | Coordenação | Comprovada | C |
| ESC-25 | C-08 | `features/coordenacao/levelings-view.tsx:1103` | ReadingSupportForm · orientReading | Orientar sobre leitura de nivelamento (finalidade escolhida) | supports (orientação) | Coordenação | Comprovada | A |
| ESC-26 | C-06 | `features/coordenacao/cycles-view.tsx:296` | CycleCreate · onSave | Abrir ciclo pedagógico e criar tarefas por Jornada elegível | coordination.cycles, tasks (EN-27) | Coordenação | Comprovada | A |
| ESC-27 | C-06 | `features/coordenacao/closure.tsx:276` | CycleActions · onSave | Atualizar prazo, encerrar ou reabrir ciclo | coordination.cycles | Coordenação | Comprovada | A |
| ESC-28 | C-06, C-08 | `features/coordenacao/closure.tsx:396` | TaskReviewForm · onSave | Validar ou devolver tarefa ou leitura de nivelamento (com dimensão) | coordination.tasks, maps | Coordenação | Comprovada | A |
| ESC-29 | C-08 | `features/coordenacao/closure.tsx:159` | ExceptionForm · onSave | Validar ou devolver exceção "Não aplicável" | maps (exceção) | Coordenação | Comprovada | A |
| ESC-30 | C-09, C-12 | `features/professor/experiences.tsx:272` (usado em experiences-view.tsx:621 e recital-view.tsx:821) | ExperienceDecisionForm · onSave | Decidir indicação: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar | indications, availability, offers | Coordenação | Comprovada | A |
| ESC-31 | C-13 | `features/coordenacao/offers.tsx:197` | isEncounter · onSave | Criar oferta (Encontro ou Sessão Musical) com condição de acesso | coordination.offers (EN-28) | Coordenação | Comprovada | A |
| ESC-32 | C-13 | `features/coordenacao/offers.tsx:283` | OfferManageForm · onSave | Alterar situação, vagas, data ou horário da oferta | coordination.offers | Coordenação | Comprovada | A |
| ESC-33 | C-13 | `features/coordenacao/offers.tsx:370` | AttendanceForm · onSave | Registrar presença do participante na oferta | indications (presença) | Coordenação | Comprovada | A |
| ESC-34 | C-10 | `features/coordenacao/inconsistencies-view.tsx:787` | IssueResponseForm · onSave | Encaminhar, conferir, encerrar ou reabrir inconsistência | inconsistencies | Coordenação | Comprovada | A |
| ESC-35 | C-11 | `features/coordenacao/singular-view.tsx:910` | SingularForm · onSave | Abrir, manter, ajustar, encerrar ou reabrir acompanhamento Singular (campos C1 e compartilhados) | professor.singular (EN-21), supports | Coordenação; Direção | Comprovada | A |
| ESC-36 | C-14 | `features/coordenacao/transitions-view.tsx:908 e :914` | saveTransition | Registrar substituição temporária ou troca definitiva de professor | coordination.transitions (EN-08, EN-09) | Coordenação | Comprovada | A |
| ESC-37 | C-05 (Jornada completa) | `features/coordenacao/management.tsx:250` | GuidanceAndMural · onSave | Publicar orientação geral (por etapa, Jornada ou grupo) | professor.guidance | Coordenação | Comprovada | A |
| ESC-38 | C-01 | `features/coordenacao/mural-management.tsx:16` | edit · SavedForm | Criar ou editar publicação institucional no mural | institutional[chave da publicação] (EN-30) | Coordenação; Direção | Comprovada | A |
| ESC-39 | C-01, C-03 | `features/coordenacao/forwarding-card.tsx:110` | confirm · actOnForwarding | Confirmar recebimento, registrar providência, concluir ou devolver encaminhamento | forwardings (EN-18, EN-19) | Coordenação | Comprovada | A |
| ESC-40 | D-02 | `features/institutional/direction-forwarding.tsx:73` | ask · actOnForwarding | Reenviar ou encerrar encaminhamento com justificativa | forwardings | Direção | Comprovada | A |
| ESC-41 | D-02 | `features/institutional/direction-sensitive.tsx:774` | historyBody · saveRecord + applyDecision | Registrar decisão institucional versionada (fundamentação C2; decisão compartilhável); criar ou ajustar encaminhamento; orientar | institutional["decision:<pedido>"] (EN-20), forwardings, supports | Direção | Comprovada | A |
| ESC-42 | D-03 | `features/institutional/direction-access.tsx:435` | newVersion · saveRecord | Registrar concessão extraordinária (modelo provisório `access:<nome>`) | institutional["access:<nome>"] (EN-22) | Direção | Comprovada (**diverge do modelo aprovado**) | A |
| ESC-43 | D-05 | `features/institutional/direction.tsx:24` | Direction · SavedForm "settings" | Configurações institucionais (revisão da Jornada, aprovador de relatório etc.) | institutional["settings"] (EN-37) | Direção | Comprovada | C |
| ESC-44 | A-01 | `features/institutional/operations.tsx:29` | Operations · SavedForm "ops:<id>" | Retorno operacional sobre inconsistência | institutional["ops:..."] | Atendimento | Comprovada | A |
| ESC-45 | T-01 | `features/institutional/operations.tsx:83` | Operations · SavedForm "sync-plan" | Preparar reprocessamento da integração | institutional["sync-plan"] | Técnico | Comprovada (simulação) | C |
| ESC-46 | T-03 | `features/institutional/operations.tsx:125` | Operations · SavedForm "matrix-review" | Conferência de matriz para publicação | institutional["matrix-review"] | Técnico | Comprovada (simulação) | C |
| ESC-47 | T-04 | `features/institutional/operations.tsx:163` | Operations · SavedForm "recovery-plan" | Plano de verificação de recuperação | institutional["recovery-plan"] | Técnico | Comprovada (simulação) | C |
| ESC-48 | F-01 a F-12 | `features/institutional/formation.tsx:106, 220, 288, 334, 368, 391, 429, 445, 481, 503, 519` | link · SavedForm (11 formulários) | Formação externa, interesse, reflexão, aplicação, leitura da Coordenação, validação, oferta, encaminhamento, materiais, devolutiva, presença | institutional["external:", "interest:", "reflection:", ...] (EN-36) | Professor; Coordenação; ministrante | Comprovada (demonstrativa) | A |
| ESC-49 | F (evidências) | `features/institutional/evidence.tsx:46` | Evidence | Anexar arquivo como evidência (conteúdo gravado no estado) | institutional["attachment:..."] | Professor | Comprovada | C |
| ESC-50 | S-02 | `features/institutional/screens.tsx:50` | SharedScreen | Marcar avisos como lidos | institutional.notificationsRead | Qualquer usuário | Comprovada | C |
| ESC-51 | S-04 | `features/access/access.tsx:413` (rota ativa da S-04, padrão Stitch A03); `features/institutional/screens.tsx:82` (ramo da tela compartilhada que a rota da S-04 não alcança [Inferência]) | SharedScreen · SavedForm; send · saveRecord | Solicitar recuperação de acesso (grava o e-mail digitado como registro institucional) | institutional["recovery-request"] | Visitante | Comprovada (simulação; segunda implementação aparentemente inalcançável) | C |
| ESC-52 | Todas | `components/atoms/portal-link.tsx:48; components/templates/screen-page.tsx:95` | PortalLink; ScreenPage | Guardar o contexto de navegação (pessoa, aula, grupo selecionados) | person, occurrence, professor.group | Usuário | Comprovada | B |
| ESC-53 | P-18 | `features/professor/agenda-view.tsx:245` | setDate | Data consultada na Agenda | professor.date | Professor | Comprovada | B |
| ESC-54 | Formulários | `infrastructure/use-draft.ts:20 e :32` | useDraft · save, clear | Guardar e limpar rascunhos não enviados | sessionStorage `larmonia-next-draft:*` | Usuário | Comprovada | B |
| ESC-55 | Formulários | `components/organisms/record-form.tsx:410` | body · onConfirm | Marcar rascunho legado como resolvido após gravar | professor.nextDraftResolved | Usuário | Comprovada | C |
| ESC-56 | Todas | `components/templates/portal-shell.tsx:271; components/atoms/portal-link.tsx:54` | PortalShell; PortalLink | Trilha de navegação e endereço de retorno | sessionStorage `larmonia-next-trail`, `larmonia-next-return` | Usuário | Comprovada | B |
| ESC-57 | P-13, P-18, várias | `infrastructure/use-route-position.ts:15; agenda-view.tsx:257, :390; timeline-view.tsx:714, :772` | remember; setDate; leave | Posição de rolagem para retorno | sessionStorage (chaves de rolagem) | Usuário | Comprovada | B |
| ESC-58 | C-07 | `features/coordenacao/reports-view.tsx:385` | pickBlock | Pré-preencher o rascunho de ajuste com o bloco escolhido | sessionStorage (rascunho) | Coordenação | Comprovada | B |
| ESC-59 | Todas | `infrastructure/session-repository.ts` (update; BACKUP_KEY) | SessionRepository.update | Gravar todo o estado; cópia antes da primeira gravação | sessionStorage `larmonia-integrated-v1`, `larmonia-before-next-v1` | Sistema | Comprovada | C |
| ESC-60 | Várias | `domain/records.ts:79` (chamado por ESC-03, 04, 07, 08, 09, 14, 16, 17) | event | Acrescentar evento de atividade à linha do tempo | events | Sistema, em nome do autor | Comprovada | A |
| ESC-61 | D-02, D-03, D-05, C-01, A, T, F, S-04 | `features/institutional/shared.tsx:14` | saveRecord | Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois | institutional[chave], institutional.audit (EN-32 demonstrativo) | Sistema | Comprovada | A |
| ESC-62 | C-12 | `infrastructure/export-csv.ts` (chamado em recital-view.tsx:158 e :199) | exportCsv | Exportar listas do Recital em CSV (saída de dados, não gravação) | Arquivo baixado no dispositivo | Coordenação | Comprovada | C |

## 4. Matriz (parte 2: regras e destino)

| Id | Competência | Validação | Dependências | Auditoria | Concorrência | Testes existentes | Destino futuro |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ESC-01 | Titular ou substituto na data da aula (RQ-07) | Versão esperada; aula realizada ou confirmada; só o próprio autor edita; participação de todos os alunos | Agenda (EN-10); titularidade; orientações vigentes | Criação e nova versão; autoria; data do servidor | Conferência de versão (assertVersion) | Verificações de módulo em tools/ (verify_professor, verify_temporal) | SV-REG |
| ESC-02 | Substituição vigente na aula (DI-06); não transfere titularidade | As da ESC-01 e substituição disponível | Substituição (EN-09) | Igual à ESC-01, com indicação de substituição | assertVersion | Sem teste unitário específico | SV-REG |
| ESC-03 | Titular da Jornada | Versão esperada | Jornada; titularidade | Nova versão; autoria; data | assertVersion | verify_professor (módulo) | SV-REG |
| ESC-04 | Autoria pedagógica do professor titular | Versão esperada | Ciclo de relatório (C-06) | Nova versão; envio para análise | assertVersion | Sem teste unitário específico | SV-REG |
| ESC-05 | Revisão e aprovação de relatório (DI-01) | Versão esperada; só em "Em análise"; comentário obrigatório no ajuste | ESC-04 | Decisão com autoria; versão aprovada congelada | assertVersion | Sem teste unitário específico | SV-REG |
| ESC-06 | Entrega após aprovação | Versão aprovada; data não futura | ESC-05; contato do responsável (PDV-03, VJ-18) | Entrega com meio, data e autor | assertVersion | base-c.test.ts (parcial) | SV-REG |
| ESC-07 | Titular; ciclo de Nivelamento | Versão esperada; todos os critérios revistos nas duas dimensões | Matriz do instrumento (MIL); ciclo (EN-27) | Nova versão; autoria | assertVersion | verify_native_routes (módulo) | SV-NIV |
| ESC-08 | Titular; IM1 a IM3 | Data não futura; versão esperada; só o próprio autor edita | Jornada; etapa | Criação e versão; autoria | assertVersion | verify_professor, verify_approved (módulo) | SV-REG |
| ESC-09 | Só o próprio professor; exclusão fixa para os demais (categoria E) | Versão esperada; não editar planejamento de outro autor; aula planejável | Agenda; titularidade | Versão; **sem leitura por terceiros**; evento técnico sem conteúdo | assertVersion | Sem teste unitário específico | SV-REG |
| ESC-10 | Titular ou substituto | Assunto, observação, estratégias e prioridade obrigatórios (domínio) | Jornada | Criação; autoria; data | Registro novo; sem proteção contra envio duplicado [Inferência] | createSupport em 12 testes de domínio | SV-APO |
| ESC-11 | Autor do pedido ou destinatário da orientação | Histórico não mudou desde a leitura (B2.1); regras de resposta | ESC-23 | Entrada nova no histórico | Conferência do tamanho do histórico (assertLogLength) | reply em 10 testes de domínio | SV-APO |
| ESC-12 | Próprio pedido | Nenhuma | ESC-23 | Leitura (não é confirmação de recebimento) | Sem conflito relevante | migration.test.ts | SV-APO |
| ESC-13 | Destinatário da orientação | Nenhuma | Orientação vigente | Leitura de orientação | Sem conflito relevante | Sem teste unitário específico | SV-APO |
| ESC-14 | Titular | Tipo; descrição de outra experiência; edição do Recital; não presumir aptidão | Ofertas; edição do Recital | Criação; autoria | Registro novo | Sem teste unitário específico | SV-EXP |
| ESC-15 | Próprio professor | Nenhuma | Ofertas (EN-28) | Alteração com autoria | Última gravação prevalece [Inferência] | Sem teste unitário específico | SV-EXP |
| ESC-16 | Titular; Coordenação na C-12 | Versão esperada; edição informada; participantes e duração de 1 a 180 segundos; confirmação só na própria edição | ESC-14 | Versão; autoria | assertVersion | verify_base_c_final (módulo) | SV-EXP |
| ESC-17 | Registro de realização (C-12) | Realização única | ESC-16 | Realização com autoria | Verifica realização anterior; sem assertVersion | Sem teste unitário específico | SV-EXP |
| ESC-18 | Qualquer professor sobre suas Jornadas | Campos obrigatórios | Dados do Emusys (comparação) | Criação; autoria | Registro novo | Sem teste unitário específico | SV-INC |
| ESC-19 | Próprio perfil | Nenhuma | Nenhuma | Alteração de perfil | Última gravação prevalece | Sem teste unitário específico | SV-ID |
| ESC-20 | Próprio perfil | Nenhuma | S-02 | Alteração de preferência | Última gravação prevalece | Sem teste unitário específico | SV-ID |
| ESC-21 | Próprio chamado | Campos obrigatórios | Nenhuma | Criação | Registro novo | Sem teste unitário específico | SV-SUP (POS-V1) |
| ESC-22 | Função técnica; autor do chamado | Versão esperada; confirmação só após correção | ESC-21 | Nova versão; autoria | Versão numérica | Sem teste unitário específico | SV-SUP (POS-V1) |
| ESC-23 | Competência sobre pedidos (DI-04); origem explícita (A6.2) | Histórico não mudou; motivo na reabertura; regras de estado | ESC-10, ESC-11 | Decisão com autoria, origem e data | assertLogLength | decide em 12 testes de domínio | SV-APO |
| ESC-24 | Leitura | Nenhuma | Nenhuma | Leitura | Sem conflito relevante | forwarding.test.ts | SV-APO |
| ESC-25 | Orientação com origem (DI-03) | Conferência do histórico; finalidade | ESC-07 | Orientação com autoria e origem | Conferência de versão no domínio | orientation-purpose, orientation-writers | SV-APO |
| ESC-26 | Gestão de ciclos | Jornadas elegíveis; sem duplicar tarefa | Titularidade; tipos de ciclo | Criação; autoria | Registro novo; sem proteção contra envio duplicado [Inferência] | Sem teste unitário específico | SV-NIV |
| ESC-27 | Gestão de ciclos | Versão esperada; regras de encerramento | ESC-26 | Alteração com autoria | assertVersion | verify_native_routes (módulo) | SV-NIV |
| ESC-28 | Revisão de tarefas | Versão da tarefa; dimensão obrigatória na devolução | ESC-07, ESC-26 | Decisão com autoria | assertVersion (versão da tarefa) | base-c.test.ts (parcial) | SV-NIV |
| ESC-29 | Validação de exceção | Versão; motivo; revisão futura se não permanente | ESC-07 | Decisão com autoria | assertVersion | verify_temporal (módulo) | SV-NIV |
| ESC-30 | Decisão sobre indicações | Versão; vagas; situação da oferta | ESC-14, ESC-31 | Decisão com autoria | assertVersion | verify_base_c_final (módulo) | SV-EXP |
| ESC-31 | Gestão de ofertas | Tipo; condição de acesso (incluído, pagamento, exceção); data | Nenhuma | Criação; autoria | Registro novo | Sem teste unitário específico | SV-EXP |
| ESC-32 | Gestão de ofertas | Versão; vagas não inferiores às confirmações | ESC-31, ESC-30 | Alteração com autoria | assertVersion | verify_temporal (módulo) | SV-EXP |
| ESC-33 | Registro de presença em oferta | Versão; oferta não cancelada; data já ocorrida | ESC-32 | Registro com autoria | assertVersion | Sem teste unitário específico | SV-EXP |
| ESC-34 | Tratamento de inconsistências | Versão; regras de ação | ESC-18; retorno do Atendimento | Ação com autoria | assertVersion | Sem teste unitário específico | SV-INC |
| ESC-35 | Singular (Direção com participação plena) | Versão; regras de decisão; nível de suporte | Pedido vinculado | Nova versão; autoria; leitura de C1 registrada | assertVersion | singular-emission, singular-integration | SV-SIN |
| ESC-36 | Trocas e substituições; troca definitiva por regra única (`currentTeacher`) | Professor informado e diferente do titular; vigência com aulas previstas; sem substituição sobreposta | Agenda; titularidade; pendências | Alteração de titularidade (auditoria obrigatória) | **Sem conferência de versão** (divergência com RQ-15) | verify_titularity (regra de titularidade) | SV-JOR |
| ESC-37 | Orientação com origem (DI-03) | Versão; destino | Jornadas e grupos | Publicação com autoria e origem | assertVersion | base-c.test.ts (parcial) | SV-APO |
| ESC-38 | Publicação institucional | Versão (saveRecord) | Público e vigência | Auditoria demonstrativa antes e depois | assertVersion (saveRecord) | verify_integrated (módulo) | SV-MUR |
| ESC-39 | Responsável pelo encaminhamento (DI-02) | Eventos esperados; transições válidas | ESC-41 | Evento com autoria e origem | Eventos esperados (expectedEvents) | forwarding, forwarding-responsibility, reopen, act-nature | SV-INS |
| ESC-40 | Decisão institucional (exclusiva) | Eventos esperados; justificativa | ESC-41 | Evento com autoria e origem "direcao" | expectedEvents | forwarding.test.ts | SV-INS |
| ESC-41 | Exclusiva da Direção (DI-02, DI-08) | Versão; finalidade da orientação | Pedido; situação sensível (EN-35) | Auditoria demonstrativa com antes e depois **completos, inclusive C2** | assertVersion (saveRecord) | forwarding-responsibility, act-nature, verify_direction_sensitive | SV-INS |
| ESC-42 | Decisão de concessão (exclusiva) | Expiração após início; destinatário informado | Titularidade; D14-1 a D14-4 | Auditoria demonstrativa | assertVersion (saveRecord) | verify_direction_access | SV-INS |
| ESC-43 | Configurações (exclusiva) | Versão | PDV-06 | Auditoria demonstrativa | assertVersion (saveRecord) | Sem teste unitário específico | SV-INS |
| ESC-44 | Função fora da V1.0 | Versão | ESC-34 | Auditoria demonstrativa | assertVersion (saveRecord) | Sem teste unitário específico | SV-INC (POS-V1) |
| ESC-45 | Função técnica | Versão | Integração Emusys | Auditoria demonstrativa | assertVersion (saveRecord) | Sem teste unitário específico | SV-INT (tela POS-V1) |
| ESC-46 | Publicação de matrizes conferidas | Versão | MIL; P-08 | Auditoria demonstrativa | assertVersion (saveRecord) | Sem teste unitário específico | SV-NIV (tela POS-V1) |
| ESC-47 | Operação | Versão | RQ-22 | Auditoria demonstrativa | assertVersion (saveRecord) | Sem teste unitário específico | Operação (fora da aplicação) |
| ESC-48 | Conforme a Formação MIL (categoria D) | Versão | Ofertas de formação | Auditoria demonstrativa | assertVersion (saveRecord) | verify_base_c_final (módulo) | SV-FOR (POS-V1) |
| ESC-49 | Formação | Nenhuma relevante | ESC-48 | Nenhuma | Última gravação prevalece | Sem teste unitário específico | SV-FOR (POS-V1) |
| ESC-50 | Próprios avisos | Nenhuma | Avisos | Leitura | Sem conflito relevante | Sem teste unitário específico | SV-MUR |
| ESC-51 | Recuperação segura (C3) | Formato de e-mail | Identidade | Auditoria demonstrativa | assertVersion | Sem teste unitário específico | SV-ID (fluxo de autenticação, não registro) |
| ESC-52 | Nenhuma | Nenhuma | Nenhuma | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-53 | Nenhuma | Normalização da data | Não é a data de referência (AUD-04) | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-54 | Nenhuma | Nenhuma | Nenhuma | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-55 | Nenhuma | Nenhuma | Migração de rascunhos antigos (legacy-drafts.ts) | Nenhuma | Não se aplica | migration.test.ts | Descartar na migração |
| ESC-56 | Nenhuma | Nenhuma | Nenhuma | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-57 | Nenhuma | Nenhuma | Nenhuma | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-58 | Nenhuma | Nenhuma | ESC-05 | Nenhuma | Não se aplica | Sem teste unitário específico | Cliente |
| ESC-59 | Nenhuma | Formato (schema 1) | Todas | Nenhuma | Uma aba por vez | migration.test.ts | Substituído pela persistência no servidor |
| ESC-60 | A do ato de origem | Nenhuma | Ato de origem | É registro de atividade, **não** auditoria técnica (RQ-13) | Não se aplica | verify_professor, verify_integrated (módulo) | SV-REG (linha do tempo) |
| ESC-61 | A do ato de origem | Versão esperada | Ato de origem | **Só esta família grava auditoria**; as demais escritas não | assertVersion | verify_direction_audit, verify_direction_access | SV-AUD |
| ESC-62 | Política de exportações (D-PD-15) | Nenhuma | D-PD-15; VJ-13 | Exportação deve ser auditada (RQ-28) | Não se aplica | aud23-export.test.ts | SV-INS (política) + SV-AUD |

## 5. Classe C · Casos que exigem decisão (E2)

| Id | Dúvida | Recomendação técnica |
| --- | --- | --- |
| ESC-12, ESC-24 | Marca de leitura de pedido: dado institucional ou conveniência de interface? | Persistir no servidor **por usuário**, como estado de leitura, sem confundir com confirmação de recebimento (DI-02). Uso: indicar "não lido". Não entra na auditoria como ato |
| ESC-19 | Foto do perfil é dado pessoal do profissional | Persistir no servidor só se a Direção mantiver a função; caso contrário, iniciais. Depende da D-PD-16 (minimização) |
| ESC-20 | Preferências de avisos: do dispositivo ou da pessoa? | Persistir por usuário no servidor, porque afetam o que a pessoa recebe em qualquer dispositivo |
| ESC-43 | Configurações institucionais (D-05) com interface adiada | Valores indispensáveis no servidor, versionados e auditados (PDV-06); interface conforme decisão da PDV-06 |
| ESC-45 a ESC-47 | Telas técnicas simulam operações | Não viram registros de negócio: viram **funções de operação** (reprocessamento, publicação de matrizes, teste de restauração) com registro técnico próprio |
| ESC-49 | Anexos gravados no estado | Só com política de anexos (VJ-15) e armazenamento de arquivos próprio; POS-V1. Lembrete: a S4 veda anexos em comunicações institucionais |
| ESC-50 | Marca de avisos lidos | Persistir por usuário, como em ESC-12 |
| ESC-51 | Recuperação de acesso gravada como registro com o e-mail digitado | **Não persistir como registro institucional.** Vira fluxo do serviço de identidade, com resposta genérica que não revela se a conta existe (regra da S-04) |
| ESC-55 | Marca de rascunho legado | Descartar na migração: não há dados reais a migrar (Requisitos de backend, seção 7) |
| ESC-59 | Gravação do estado inteiro na sessão | Substituída por gravações por operação no servidor; mecanismo do protótipo não migra |
| ESC-62 | Exportação CSV | Depende da D-PD-15. Recomendação: exportação gerada no servidor, autorizada e auditada (RQ-28), nunca a partir do estado do navegador |

**Estados locais legítimos (classe B):** contexto de navegação, data consultada na Agenda, rascunhos, trilha, posição de rolagem e pré-preenchimento de rascunho. Recomenda-se que os rascunhos continuem locais, **sem dados de categoria C** (C1, C2, C3) e com limpeza no encerramento da sessão. Isso precisa ser confirmado na D-PD-16.

## 6. Divergências entre o protótipo e os documentos aprovados (registradas, não corrigidas)

| Id | Divergência | Referência aprovada | Efeito na arquitetura |
| --- | --- | --- | --- |
| DV-01 | Só a família `saveRecord` (ESC-61) grava auditoria; 36 das 42 operações institucionais não gravam | RQ-11; Requisitos de backend, seção 5 | Auditoria precisa ser transversal, no servidor, para toda operação institucional |
| DV-02 | A auditoria demonstrativa guarda o registro **inteiro** antes e depois, inclusive a fundamentação C2 da decisão (ESC-41) | DI-08; RQ-12 | A auditoria deve referenciar versões, sem duplicar conteúdo restrito fora de sua categoria |
| DV-03 | Troca e substituição de professor sem conferência de versão (ESC-36) | RQ-15 | Controle de concorrência obrigatório também na titularidade |
| DV-04 | Quatro regras com **duas implementações**: decisão sobre relatório (ESC-05), observação MISA (ESC-08), disponibilidade (ESC-15) e recuperação de acesso (ESC-51, cuja segunda versão parece inalcançável) | Fonte única (princípio do protótipo) | Cada regra vira **um** comando no servidor; testes devem cobrir as duas telas |
| DV-05 | Concessão `access:<nome>` identificada pelo nome e com só uma validação (ESC-42) | DI-07 (homônimos); D14-1 a D14-4 | Já decidido: não migra; nasce no servidor com o modelo aprovado |
| DV-06 | Datas e horas do navegador em todas as operações | RQ-16 | Data do servidor em todo registro |
| DV-07 | Autoria em texto, com comparação de rótulos (por exemplo "só o próprio autor edita") | RQ-02, RQ-11 | Autoria pela identidade autenticada |
| DV-08 | Criações sem proteção contra envio duplicado (ESC-10, ESC-26, ESC-31) [Inferência] | RQ-15 | Identificador de operação ou chave de idempotência no servidor |
| DV-09 | Validações de 18 operações institucionais estão dentro dos componentes de tela, sem teste de domínio | Requisitos de backend, seção 7 (testes como especificação) | Extrair e testar as regras antes de portar |

## 7. Leitura para a Etapa 3

- **42 operações institucionais** (classe A) precisam virar comandos no servidor. 28 delas não têm teste de domínio (16 sem nenhuma verificação identificada); as de pedidos, orientações e encaminhamentos (`support.ts`, `forwarding.ts`) têm a melhor cobertura e servem de modelo.
- O padrão de conferência de versão (`assertVersion`, `assertLogLength`, `expectedEvents`) já existe em 36 operações e pode ser mantido como contrato da API.
- Os serviços com mais escritas institucionais são registro pedagógico (9), experiências (8), apoio e orientação (6) e nivelamento (5). A titularidade tem uma só operação (ESC-36), mas é a base de toda a autorização.
- A ESC-48 agrupa 11 formulários da Formação MIL (POS-V1). Contados um a um, o total seria 72 pontos de escrita.
