# D-PD-20 · Etapa 3 · Arquitetura modular (E2)

Data: 17/11/2026. **Proposta; nada implementado.** Os módulos são os 13 da Etapa 1, sem módulos novos. Transversais e técnicos são componentes de apoio, não módulos de negócio.

## 1. Tipos de componente

| Tipo | Componentes |
| --- | --- |
| **Módulos de negócio** | M2 a M11 (e a parte institucional de M1, M12 e M13) |
| **Componentes transversais** | Política de acesso (autorização) · Auditoria (SV-AUD) · Versionamento · Tempo institucional (data do servidor e data de referência) · Idempotência · Avisos internos |
| **Serviços técnicos** | Identidade (autenticação e sessões) · Conector Emusys · Cópias e restauração · Monitoramento · Guarda de segredos · Publicação de matrizes |

## 2. Módulos

**Prioridade:** V1-A obrigatório na V1.0 · V1-B dependência técnica da V1.0 sem tela própria · POS posterior à V1.0. A fase de transição está no E7.

| Módulo | Responsabilidade | Dados (entidades) | Depende de | Escritas (classe A; C entre parênteses) | Regras de autorização principais | Auditoria | Prioridade |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **M1** Identidade e acesso | Contas, funções, sessões, perfil; aplicação de concessões e designações | EN-06, EN-07 (aplica EN-22, EN-23) | Ato da PS-06 C1; ciclo de vida das contas (LF-01) | (ESC-19, ESC-20, ESC-51) | Só o próprio perfil; funções por ato institucional; ninguém escolhe privilégios ao entrar | Criação, bloqueio, encerramento de conta; atribuição de função; acesso negado a restrito | V1-A |
| **M2** Pessoas, Jornadas e titularidade | Cadastro de referência, Jornadas, titularidade por período, substituições | EN-01 a EN-05, EN-08, EN-09, EN-10 | M13; M1 | ESC-36 | Coordenação organiza; Direção transversal; troca definitiva por regra única | Toda mudança de titularidade e substituição | V1-A |
| **M3** Registro pedagógico | Aulas, Momento, MISA, planejamento, relatórios, linha do tempo | EN-11, EN-12, EN-14, EN-15, EN-24 | M2 (titularidade na data) | ESC-01 a ESC-06, ESC-08, ESC-09, ESC-60 | Titular ou substituto no período; planejamento só do autor; decisão de relatório pela Coordenação | Criação e versões; aprovação; entrega | V1-A |
| **M4** Nivelamento e ciclos | Mapas, exceções, ciclos e tarefas | EN-13, EN-27 | M2; matrizes publicadas | ESC-07, ESC-26 a ESC-29 (ESC-46) | Titular registra; Coordenação valida ou devolve | Versões; validações; encerramento de ciclo | V1-A |
| **M5** Apoio e orientação | Pedidos, entradas, orientações, leituras | EN-16, EN-17, EN-31 | M2; M8 | ESC-10, ESC-11, ESC-13, ESC-23, ESC-25, ESC-37 (ESC-12, ESC-24) | Autor do pedido; Coordenação conduz; entradas internas C1 | Decisões de condução com origem; leitura de C1 | V1-A |
| **M6** Núcleo Singular | Acompanhamento versionado, campos C1 e compartilhados | EN-21 | M2; M5 | ESC-35 | Coordenação e Direção; professor vê só o compartilhado | Versões; leitura de C1 | V1-A |
| **M7** Experiências, Recital e Encontros | Indicações, ofertas, presença, apresentações | EN-25, EN-26, EN-28 | M2 | ESC-14 a ESC-17, ESC-30 a ESC-33 | Professor indica; Coordenação decide e registra presença | Decisões; presença; realização | V1-A |
| **M8** Institucional da Direção | Decisões, encaminhamentos, situações sensíveis, concessões, designações | EN-18 a EN-20, EN-22, EN-23, EN-35 | M5; M1; PS-06; R5 | ESC-39 a ESC-42 (ESC-43, ESC-62) | C2 exclusiva da Direção; impedidos sem acesso; segregação D14-2/3 | Toda decisão, versão, concessão, leitura de restrito | V1-A |
| **M9** Inconsistências | Relato, tratamento e conferência | EN-29 | M13 | ESC-18, ESC-34 (ESC-44 POS) | Professor relata; Coordenação trata | Ações e encerramento | V1-A (A-01 POS) |
| **M10** Mural e avisos | Publicações e avisos internos | EN-30 | M1 | ESC-38 (ESC-50) | Coordenação e Direção publicam | Publicação e versões | V1-A |
| **M11** Formação MIL | Formação, evidências, validações | EN-36 | PDV-04 | ESC-48 (ESC-49) | Categoria D | Conforme autorização futura | POS (proposto; PDV-04 pendente) |
| **M12** Suporte técnico e configurações | Chamados; configurações institucionais | EN-37, EN-38 | PDV-06 | ESC-21, ESC-22 (ESC-43) | Configurações só pela Direção | Toda alteração de configuração | Configurações: V1-B; interfaces D-05 e S-11: POS (propostas) |
| **M13** Integração Emusys e operação técnica | Conector, sincronização, conciliação; operações técnicas | EN-34 (alimenta EN-01 a EN-05, EN-10) | Respostas do Emusys; VJ-08, VJ-19 | (ESC-45, ESC-47) | Só serviço técnico; ninguém edita dados do Emusys pelo Portal | Execuções de sincronização; divergências | Serviço: V1-B; telas T: POS |

## 3. Dependências entre módulos

```
           M1 Identidade ◄──── Política de acesso ────► (todos)
               ▲
M13 Emusys ──► M2 Pessoas/Jornadas/Titularidade ──► M3, M4, M5, M6, M7, M9
                                         M5 ──► M6 ;  M5 ──► M8 ──► M1 (concessões, designações)
Transversais: Auditoria · Versionamento · Tempo · Idempotência · Avisos (M10)
```

[Inferência] **M2 é o centro crítico.** Sem titularidade confiável, a política de acesso não sabe quem pode registrar o quê. Por isso, a preparação do conector (M13) deve acompanhar o M2 (E7).

## 3.1 Lacuna funcional identificada

| Id | Lacuna | Proposta | Autoridade |
| --- | --- | --- | --- |
| LF-01 | **Ciclo de vida das contas** (criar, bloquear, encerrar, atribuir função) é exigido (RQ-04), mas não há tela definida para isso na V1.0 | (a) incluir a gestão de contas na D-03 (Governança de acessos); ou (b) procedimento administrativo técnico registrado e auditado, executado a pedido da Direção | Direção |

## 4. Contratos lógicos das 42 operações institucionais

**Erros padronizados:**

| Código | Situação | Tela |
| --- | --- | --- |
| E-AUT | Sem sessão válida | S-01 |
| E-PERM | Sem permissão para operação ou objeto (motivo genérico) | S-03 |
| E-VAL | Regra de negócio não atendida (mensagem do domínio) | Na própria tela |
| E-VER | Versão esperada diferente da atual | S-09 |
| E-DUP | Mesma chave de operação já processada: devolve o resultado anterior, sem gravar de novo | S-10 |
| E-TMP | Falha temporária do servidor ou do banco | S-07, S-08 |

**Comuns a todas:**

- ator autenticado pela sessão;
- autorização pela política central (E4);
- data do servidor;
- uma transação por operação, com gravação e auditoria juntas;
- erros E-AUT, E-PERM, E-VAL e E-TMP.

A tabela mostra o que é **específico** de cada operação.

| Id | Ator | Objeto | Competência | Validação | Versão esperada | Transação | Resultado | Evento de auditoria | Erros adicionais |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ESC-01 | Professor | lessons (EN-10, EN-11); retrato das orientações vigentes | Titular ou substituto na data da aula (RQ-07) | Versão esperada; aula realizada ou confirmada; só o próprio autor edita; participação de todos os alunos | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-01` | E-VER |
| ESC-02 | Professor substituto | lessons | Substituição vigente na aula (DI-06); não transfere titularidade | As da ESC-01 e substituição disponível | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-02` | E-VER |
| ESC-03 | Professor | moments, momentHistory, events (EN-12) | Titular da Jornada | Versão esperada | Obrigatória (padrão existente) | Nova versão do Momento + histórico + evento + auditoria | Nova versão ou novo estado | `registro.esc-03` | E-VER |
| ESC-04 | Professor | professor.reports (EN-15), events | Autoria pedagógica do professor titular | Versão esperada | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-04` | E-VER |
| ESC-05 | Coordenação; Direção (transversal) | professor.reports | Revisão e aprovação de relatório (DI-01) | Versão esperada; só em "Em análise"; comentário obrigatório no ajuste | Obrigatória (padrão existente) | Decisão + congelamento da versão aprovada + auditoria | Nova versão ou novo estado | `registro.esc-05` | E-VER |
| ESC-06 | Coordenação | professor.reports (entrega) | Entrega após aprovação | Versão aprovada; data não futura | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-06` | E-VER |
| ESC-07 | Professor | maps (EN-13), events | Titular; ciclo de Nivelamento | Versão esperada; todos os critérios revistos nas duas dimensões | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `nivelamento.esc-07` | E-VER |
| ESC-08 | Professor | approved(s).evolution (EN-14), events | Titular; IM1 a IM3 | Data não futura; versão esperada; só o próprio autor edita | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-08` | E-VER |
| ESC-09 | Professor | plans (EN-24), events | Só o próprio professor; exclusão fixa para os demais (categoria E) | Versão esperada; não editar planejamento de outro autor; aula planejável | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `registro.esc-09` | E-VER |
| ESC-10 | Professor | supports (EN-16, EN-17) | Titular ou substituto | Assunto, observação, estratégias e prioridade obrigatórios (domínio) | Não se aplica; chave da operação | Gravação + auditoria | Registro criado | `apoio.esc-10` | E-DUP |
| ESC-11 | Professor | supports.log | Autor do pedido ou destinatário da orientação | Histórico não mudou desde a leitura (B2.1); regras de resposta | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `apoio.esc-11` | E-VER |
| ESC-13 | Professor | professor.read (EN-31) | Destinatário da orientação | Nenhuma | Obrigatória (a incluir) | Gravação + auditoria | Evento imutável | `apoio.esc-13` | E-VER |
| ESC-14 | Professor | indications (EN-25), events | Titular | Tipo; descrição de outra experiência; edição do Recital; não presumir aptidão | Não se aplica; chave da operação | Gravação + auditoria | Registro criado | `experiencia.esc-14` | E-DUP |
| ESC-15 | Professor | availability | Próprio professor | Nenhuma | Obrigatória (a incluir) | Gravação + auditoria | Nova versão ou novo estado | `experiencia.esc-15` | E-VER |
| ESC-16 | Professor; Coordenação | presentations (EN-26), events | Titular; Coordenação na C-12 | Versão esperada; edição informada; participantes e duração de 1 a 180 segundos; confirmação só na própria edição | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `experiencia.esc-16` | E-VER |
| ESC-17 | Coordenação | presentations, events | Registro de realização (C-12) | Realização única | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `experiencia.esc-17` | E-VER |
| ESC-18 | Professor | inconsistencies (EN-29) | Qualquer professor sobre suas Jornadas | Campos obrigatórios | Não se aplica; chave da operação | Gravação + auditoria | Registro criado | `inconsistencia.esc-18` | E-DUP |
| ESC-21 | Qualquer usuário | professor.supportTickets (EN-38) | Próprio chamado | Campos obrigatórios | Não se aplica; chave da operação | Gravação + auditoria | Registro criado | `suporte.esc-21` | E-DUP |
| ESC-22 | Técnico; solicitante | professor.supportTickets | Função técnica; autor do chamado | Versão esperada; confirmação só após correção | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `suporte.esc-22` | E-VER |
| ESC-23 | Coordenação; Direção | supports (EN-16, EN-17) | Competência sobre pedidos (DI-04); origem explícita (A6.2) | Histórico não mudou; motivo na reabertura; regras de estado | Obrigatória (padrão existente) | Entrada no histórico + mudança de estado + auditoria | Nova versão ou novo estado | `apoio.esc-23` | E-VER |
| ESC-25 | Coordenação | supports (orientação) | Orientação com origem (DI-03) | Conferência do histórico; finalidade | Obrigatória (a incluir) | Gravação + auditoria | Nova versão ou novo estado | `apoio.esc-25` | E-VER |
| ESC-26 | Coordenação | coordination.cycles, tasks (EN-27) | Gestão de ciclos | Jornadas elegíveis; sem duplicar tarefa | Não se aplica; chave da operação | Ciclo + tarefas das Jornadas elegíveis + auditoria | Registro criado | `nivelamento.esc-26` | E-DUP |
| ESC-27 | Coordenação | coordination.cycles | Gestão de ciclos | Versão esperada; regras de encerramento | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `nivelamento.esc-27` | E-VER |
| ESC-28 | Coordenação | coordination.tasks, maps | Revisão de tarefas | Versão da tarefa; dimensão obrigatória na devolução | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `nivelamento.esc-28` | E-VER |
| ESC-29 | Coordenação | maps (exceção) | Validação de exceção | Versão; motivo; revisão futura se não permanente | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `nivelamento.esc-29` | E-VER |
| ESC-30 | Coordenação | indications, availability, offers | Decisão sobre indicações | Versão; vagas; situação da oferta | Obrigatória (padrão existente) | Decisão da indicação + vagas da oferta + auditoria | Nova versão ou novo estado | `experiencia.esc-30` | E-VER |
| ESC-31 | Coordenação | coordination.offers (EN-28) | Gestão de ofertas | Tipo; condição de acesso (incluído, pagamento, exceção); data | Não se aplica; chave da operação | Gravação + auditoria | Registro criado | `experiencia.esc-31` | E-DUP |
| ESC-32 | Coordenação | coordination.offers | Gestão de ofertas | Versão; vagas não inferiores às confirmações | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `experiencia.esc-32` | E-VER |
| ESC-33 | Coordenação | indications (presença) | Registro de presença em oferta | Versão; oferta não cancelada; data já ocorrida | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `experiencia.esc-33` | E-VER |
| ESC-34 | Coordenação | inconsistencies | Tratamento de inconsistências | Versão; regras de ação | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `inconsistencia.esc-34` | E-VER |
| ESC-35 | Coordenação; Direção | professor.singular (EN-21), supports | Singular (Direção com participação plena) | Versão; regras de decisão; nível de suporte | Obrigatória (padrão existente) | Nova versão do Singular + vínculo com pedido + auditoria | Nova versão ou novo estado | `singular.esc-35` | E-VER |
| ESC-36 | Coordenação | coordination.transitions (EN-08, EN-09) | Trocas e substituições; troca definitiva por regra única (`currentTeacher`) | Professor informado e diferente do titular; vigência com aulas previstas; sem substituição sobreposta | **Obrigatória (nova; corrige DV-03)** | Encerramento do período anterior + novo período + pendências + auditoria | Nova versão ou novo estado | `titularidade.esc-36` | E-VER, E-DUP |
| ESC-37 | Coordenação | professor.guidance | Orientação com origem (DI-03) | Versão; destino | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `apoio.esc-37` | E-VER |
| ESC-38 | Coordenação; Direção | institutional[chave da publicação] (EN-30) | Publicação institucional | Versão (saveRecord) | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `mural.esc-38` | E-VER |
| ESC-39 | Coordenação | forwardings (EN-18, EN-19) | Responsável pelo encaminhamento (DI-02) | Eventos esperados; transições válidas | Obrigatória (padrão existente) | Evento do encaminhamento + estado + auditoria | Nova versão ou novo estado | `institucional.esc-39` | E-VER |
| ESC-40 | Direção | forwardings | Decisão institucional (exclusiva) | Eventos esperados; justificativa | Obrigatória (padrão existente) | Evento do encaminhamento + estado + auditoria | Nova versão ou novo estado | `institucional.esc-40` | E-VER |
| ESC-41 | Direção | institutional["decision:<pedido>"] (EN-20), forwardings, supports | Exclusiva da Direção (DI-02, DI-08) | Versão; finalidade da orientação | Obrigatória (padrão existente) | Versão da decisão (B e C2 separados) + encaminhamento + orientação + auditoria | Nova versão ou novo estado | `institucional.esc-41` | E-VER |
| ESC-42 | Direção | institutional["access:<nome>"] (EN-22) | Decisão de concessão (exclusiva) | Expiração após início; destinatário informado | Obrigatória (padrão existente) | Nova versão da concessão no modelo D14-1 + auditoria | Nova versão ou novo estado | `institucional.esc-42` | E-VER |
| ESC-44 | Atendimento | institutional["ops:..."] | Função fora da V1.0 | Versão | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `inconsistencia.esc-44` | E-VER |
| ESC-48 | Professor; Coordenação; ministrante | institutional["external:", "interest:", "reflection:", ...] (EN-36) | Conforme a Formação MIL (categoria D) | Versão | Obrigatória (padrão existente) | Gravação + auditoria | Nova versão ou novo estado | `formacao.esc-48` | E-VER |
| ESC-60 | Sistema, em nome do autor | events | A do ato de origem | Nenhuma | Herdada do ato de origem | Gravação + auditoria | Evento imutável | `registro.esc-60` | (nenhum próprio) |
| ESC-61 | Sistema | institutional[chave], institutional.audit (EN-32 demonstrativo) | A do ato de origem | Versão esperada | Obrigatória (padrão existente) | Gravação + auditoria | Evento imutável | `auditoria.esc-61` | E-VER |

### Consolidação das implementações duplicadas (DV-04)

| Regra | Implementações atuais | Comando único proposto |
| --- | --- | --- |
| Decisão sobre relatório | ESC-05 (C-07 e caminho anterior em P-09) | Um comando de decisão de relatório, chamado pelas duas telas |
| Observação MISA | ESC-08 (P-16 nas duas telas) | Um comando de observação MISA |
| Disponibilidade para oferta | ESC-15 (mural e P-07) | Um comando de disponibilidade |
| Recuperação de acesso | ESC-51 (classe C) | Fluxo único do serviço de identidade |
