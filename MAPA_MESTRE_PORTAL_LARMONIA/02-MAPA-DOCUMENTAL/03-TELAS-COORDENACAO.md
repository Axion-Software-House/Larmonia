# MMA-01B · Fichas das telas · Coordenação

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

14 tela(s). Cada ficha tem sete partes: identificação; funcionalidades, ações, estados e validações; navegação; governança; dados; implementação; referências. O catálogo funcional descreve o protótipo; em divergência prevalecem o CT v1.6 e o E5 v1.6.

### C-01 · Visão geral
**Cor documental:** Verde. **Finalidade:** Identificar prioridades e organizar a capacidade de acompanhamento.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M10 |
| Rota no protótipo | /nova/coordenacao/inicio/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F09 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Abrir situações urgentes, itens sem triagem, próximos prazos e ciclos; acessar diretamente cada fila.

Regras exibidas no catálogo: Indicadores contam trabalho a conduzir, sem medir qualidade pela quantidade de registros.

Ações (operações do protótipo):

- ESC-38: Criar ou editar publicação institucional no mural (Comprovada)
- ESC-39: Confirmar recebimento, registrar providência, concluir ou devolver encaminhamento (Comprovada)
- ESC-61: Versionar registro institucional (`previous`) e acrescentar auditoria demonstrativa com antes e depois (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-38: Versão (saveRecord)
- ESC-39: Eventos esperados; transições válidas
- ESC-61: Versão esperada

**3. Navegação**

Entradas: D-01 (codigo/src/features/institutional/direction-home.tsx:569).

Saídas: C-03 (codigo/src/features/coordenacao/home-view.tsx:132), C-07 (codigo/src/features/coordenacao/home-view.tsx:179), C-11 (codigo/src/features/coordenacao/home-view.tsx:200), C-10 (codigo/src/features/coordenacao/home-view.tsx:223), C-02 (codigo/src/features/coordenacao/home-view.tsx:603), C-08 (codigo/src/features/coordenacao/home-view.tsx:792), C-12 (codigo/src/features/coordenacao/home-view.tsx:829).


**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-38: Coordenação; Direção (Publicação institucional); ESC-39: Coordenação (Responsável pelo encaminhamento (DI-02)); ESC-61: Sistema (A do ato de origem) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | Não documentado |
| Encerra | ESC-39: Coordenação |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-18 Encaminhamento institucional, EN-19 Evento de encaminhamento, EN-30 Aviso, evento e mural, EN-32 Evento de auditoria.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M10 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | forwarding, forwarding-responsibility, reopen, act-nature; verify_direction_audit, verify_direction_access; verify_integrated (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### C-02 · Central de acompanhamento
**Cor documental:** Amarelo. **Finalidade:** Conduzir a fila institucional de situações.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/coordenacao/pedidos/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07, F09 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar por estado, tipo, prioridade, prazo e responsável; abrir detalhe; assumir uma situação.

Regras exibidas no catálogo: Toda situação aberta tem responsável atual, próxima ação e prazo. Redirecionamento interno não obriga novo pedido docente.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Ações propostas nos contratos:

- ESC-64: CT-06

Estados:

- CT-06: Disponível na fila; em condução por um responsável

Validações:

- CT-06: Competência e núcleo; demanda disponível (sem responsável); versão esperada

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:603), C-03 (codigo/src/features/coordenacao/support-detail.tsx:216), D-01 (codigo/src/features/institutional/direction-home.tsx:471).

Saídas: C-03 (codigo/src/features/coordenacao/overview.tsx:470).

Fluxos: FX-03 Pedido de apoio.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-06: Coordenadores com o núcleo (acompanham); Direção; professor vê quem conduz conforme a regra de exibição vigente |
| Executa | CT-06: Coordenador com o núcleo da Jornada vigente |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-06: O responsável (transferir ou devolver, CT-07); a Direção (reatribuir). Perda da atribuição do núcleo pelo responsável: devolução automática à fila (CT-18) |
| Encerra | Sem operação de encerramento |
| Restrições | CT-06 (protegido): C1 permanece com os coordenadores do núcleo; nada é compartilhado fora da competência; CT-06 (proibido): Dois responsáveis ao mesmo tempo; responsável em texto livre; assumir demanda de núcleo não atribuído |

**5. Dados e entidades:** EN-16 Pedido de apoio.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste registrado |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-06: Teste de concorrência: só um responsável; o perdedor recebe E-VER; histórico com uma única entrada de assunção |

**7. Referências:** contratos CT-06; fontes CAT, NAV, E3v12.

---

### C-03 · Detalhe da situação
**Cor documental:** Amarelo. **Finalidade:** Decidir com contexto e preservar o acompanhamento.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M5 |
| Rota no protótipo | /nova/coordenacao/pedido/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar pedido, tentativas e jornada; assumir; orientar; solicitar complemento; encaminhar; concluir ou reabrir com motivo. Cada decisão registra próximo passo, responsável, prioridade, prazo, o conteúdo compartilhado com o professor e, se necessário, a justificativa institucional da decisão.

Regras exibidas no catálogo: O painel de decisão explicita destinatário, visibilidade, prazo e responsabilidade. A orientação ao professor (o que chega à P-06 e às Orientações) é separada da justificativa institucional, que fica restrita à Coordenação como memória da decisão, com autoria e data. Não há nota interna livre, diário da Coordenação nem anotação privada.

Ações (operações do protótipo):

- ESC-23: Conduzir pedido: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir; entradas internas C1; origem do ato (Comprovada)
- ESC-24: Marcar pedido como visto pela Coordenação (Comprovada)
- ESC-39: Confirmar recebimento, registrar providência, concluir ou devolver encaminhamento (Comprovada)

Ações propostas nos contratos:

- ESC-64: CT-06
- ESC-65: CT-07
- ESC-66: CT-07

Estados:

- CT-06: Disponível na fila; em condução por um responsável
- CT-07: Em condução (novo responsável); disponível na fila; pendente de atribuição institucional (CT-18)

Validações:

- ESC-23: Histórico não mudou; motivo na reabertura; regras de estado
- ESC-24: Nenhuma
- ESC-39: Eventos esperados; transições válidas
- CT-06: Competência e núcleo; demanda disponível (sem responsável); versão esperada
- CT-07: Destino com o núcleo da Jornada vigente; justificativa não vazia; versão esperada; quem transfere é o responsável atual

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:132), C-02 (codigo/src/features/coordenacao/overview.tsx:470), C-04 (codigo/src/features/coordenacao/teachers-view.tsx:408), C-11 (codigo/src/features/coordenacao/singular-view.tsx:621), D-02 (codigo/src/features/institutional/direction-sensitive.tsx:639).

Saídas: C-02 (codigo/src/features/coordenacao/support-detail.tsx:216), C-05 (codigo/src/features/coordenacao/support-detail.tsx:397), C-11 (codigo/src/features/coordenacao/support-detail.tsx:401).

Fluxos: FX-03 Pedido de apoio, FX-10 Ocorrências e situações sensíveis.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-06: Coordenadores com o núcleo (acompanham); Direção; professor vê quem conduz conforme a regra de exibição vigente; CT-07: Coordenadores com o núcleo; Direção |
| Executa | ESC-23: Coordenação; Direção (Competência sobre pedidos (DI-04); origem explícita (A6.2)); ESC-24: Coordenação (Leitura); ESC-39: Coordenação (Responsável pelo encaminhamento (DI-02)); CT-06: Coordenador com o núcleo da Jornada vigente; CT-07: Transferir ou devolver: o responsável atual. Reatribuir: a Direção |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-06: O responsável (transferir ou devolver, CT-07); a Direção (reatribuir). Perda da atribuição do núcleo pelo responsável: devolução automática à fila (CT-18); CT-07: O novo responsável |
| Encerra | ESC-23: Coordenação; Direção; ESC-39: Coordenação |
| Restrições | CT-06 (protegido): C1 permanece com os coordenadores do núcleo; nada é compartilhado fora da competência; CT-07 (protegido): A transferência não abre outros núcleos nem compartilha C1 fora da competência; CT-06 (proibido): Dois responsáveis ao mesmo tempo; responsável em texto livre; assumir demanda de núcleo não atribuído; CT-07 (proibido): Transferir para coordenador sem o núcleo; transferir sem justificativa; transferência feita por quem não é o responsável (exceto reatribuição da Direção) |

**5. Dados e entidades:** EN-16 Pedido de apoio, EN-17 Entrada do histórico do pedido, EN-18 Encaminhamento institucional, EN-19 Evento de encaminhamento.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | decide em 12 testes de domínio; forwarding, forwarding-responsibility, reopen, act-nature; forwarding.test.ts |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-06: Teste de concorrência: só um responsável; o perdedor recebe E-VER; histórico com uma única entrada de assunção; CT-07: Histórico mostra responsável anterior, novo e justificativa; destino sem o núcleo devolve E-PERM; sem justificativa devolve E-VAL |

**7. Referências:** contratos CT-06, CT-07; fontes CAT, NAV, E3v12.

---

### C-04 · Professores
**Cor documental:** Verde. **Finalidade:** Consultar carteiras e necessidades pedagógicas.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M2 |
| Rota no protótipo | /nova/coordenacao/professores/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01, F09 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Buscar professor; abrir vínculos, pendências e orientações; consultar desenvolvimento docente quando autorizado.

Regras exibidas no catálogo: Ordenação por nome e filtros operacionais, sem ranking, produtividade ou comparação de qualidade.

Ações (operações do protótipo):

- Sem operação de escrita registrada (E3 v1.2).

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- Não documentado nas fontes desta tela.

**3. Navegação**

Entradas: C-05 (codigo/src/features/coordenacao/students-view.tsx:507), C-10 (codigo/src/features/coordenacao/inconsistencies-view.tsx:659).

Saídas: C-03 (codigo/src/features/coordenacao/teachers-view.tsx:408), C-05 (codigo/src/features/coordenacao/teachers-view.tsx:467), C-14 (codigo/src/features/coordenacao/teachers-view.tsx:527), F-10 (codigo/src/features/coordenacao/teachers-view.tsx:554).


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
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### C-05 · Alunos
**Cor documental:** Amarelo. **Finalidade:** Encontrar pessoas e distinguir suas jornadas.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M2 |
| Rota no protótipo | /nova/coordenacao/jornada/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01, F02 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Buscar nome; filtrar núcleo ou modalidade; abrir cada matrícula; consultar resumo transversal permitido. Nas jornadas de Iniciação Musical (IM1/IM2/IM3), consultar a Evolução da criança (MISA) da P-16: a mesma leitura da C-08.

Regras exibidas no catálogo: Piano e canto, por exemplo, têm leituras e objetivos separados. Dados administrativos são espelhados do Emusys. MISA não é nivelamento: sem níveis, nota, percentual ou promoção; registros antigos sem dimensão aparecem como "Dimensão não registrada".

Ações (operações do protótipo):

- ESC-37: Publicar orientação geral (por etapa, Jornada ou grupo) (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-37: Versão; destino

**3. Navegação**

Entradas: C-03 (codigo/src/features/coordenacao/support-detail.tsx:397), C-04 (codigo/src/features/coordenacao/teachers-view.tsx:467), C-07 (codigo/src/features/coordenacao/reports-view.tsx:499), C-08 (codigo/src/features/coordenacao/levelings-view.tsx:636), C-09 (codigo/src/features/coordenacao/experiences-view.tsx:485), C-10 (codigo/src/features/coordenacao/inconsistencies-view.tsx:649), C-11 (codigo/src/features/coordenacao/singular-view.tsx:645), C-12 (codigo/src/features/coordenacao/recital-view.tsx:916), C-14 (codigo/src/features/coordenacao/transitions-view.tsx:799), D-04 (codigo/src/features/institutional/direction-audit.tsx:599).

Saídas: C-10 (codigo/src/features/coordenacao/students-view.tsx:281), C-08 (codigo/src/features/coordenacao/students-view.tsx:497), C-04 (codigo/src/features/coordenacao/students-view.tsx:507).

Fluxos: FX-01 Jornada Musical, FX-02 Registro pedagógico da aula.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-37: Coordenação (Orientação com origem (DI-03)) |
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
| Testes do protótipo | base-c.test.ts (parcial) |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-14: Vista "Jornada completa" (D-PD-07); VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### C-06 · Ciclos pedagógicos
**Cor documental:** Verde. **Finalidade:** Organizar nivelamentos, relatórios e revisões da jornada.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M4 |
| Rota no protótipo | /nova/coordenacao/ciclos/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F04, F05, F09 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Definir público, período, prazo, matrizes e responsáveis; revisar abertura; acompanhar rascunhos, envios, devoluções e conclusão.

Regras exibidas no catálogo: Datas e regras exibidas são exemplos configuráveis, não novos compromissos institucionais. Abrir ciclo gera tarefas contextualizadas.

Ações (operações do protótipo):

- ESC-26: Abrir ciclo pedagógico e criar tarefas por Jornada elegível (Comprovada)
- ESC-27: Atualizar prazo, encerrar ou reabrir ciclo (Comprovada)
- ESC-28: Validar ou devolver tarefa ou leitura de nivelamento (com dimensão) (Comprovada)

Estados:

- Estados não documentados nos contratos desta tela.

Validações:

- ESC-26: Jornadas elegíveis; sem duplicar tarefa
- ESC-27: Versão esperada; regras de encerramento
- ESC-28: Versão da tarefa; dimensão obrigatória na devolução

**3. Navegação**

Entradas: C-07 (codigo/src/features/coordenacao/reports-view.tsx:223), C-08 (codigo/src/features/coordenacao/levelings-view.tsx:319), D-01 (codigo/src/features/institutional/direction-home.tsx:417).

Saídas: C-08 (codigo/src/features/coordenacao/cycles-view.tsx:519), C-07 (codigo/src/features/coordenacao/cycles-view.tsx:531).

Fluxos: FX-04 Nivelamento e MISA, FX-05 Relatório semestral.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | Não documentado nos contratos desta tela |
| Executa | ESC-26: Coordenação (Gestão de ciclos); ESC-27: Coordenação (Gestão de ciclos); ESC-28: Coordenação (Revisão de tarefas) |
| Aprova ou decide | ESC-28: Coordenação |
| Altera depois | Não documentado |
| Encerra | ESC-27: Coordenação |
| Restrições | Não documentadas nos contratos desta tela |

**5. Dados e entidades:** EN-27 Ciclo pedagógico.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico; base-c.test.ts (parcial); verify_native_routes (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | Critérios gerais do CA v1.6 e matriz negativa da Fase 0 |

**7. Referências:** contratos nenhum; fontes CAT, NAV, E3v12.

---

### C-07 · Revisão de relatórios
**Cor documental:** Amarelo. **Finalidade:** Revisar e aprovar a comunicação pedagógica.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M3 |
| Rota no protótipo | /nova/coordenacao/relatorios/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F05 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Abrir proposta; comentar um bloco; devolver com orientação; aprovar versão; preparar entrega pelo perfil autorizado.

Regras exibidas no catálogo: Aprovação congela a versão. Entrega registra meio, data e responsável; erro na entrega não deve aparecer como documento entregue.

Ações (operações do protótipo):

- ESC-05: Aprovar versão ou solicitar ajuste por bloco (Comprovada (duas implementações))
- ESC-06: Registrar entrega do relatório à família (falha registrada como falha) (Comprovada)
- ESC-58: Pré-preencher o rascunho de ajuste com o bloco escolhido (Comprovada)

Ações propostas nos contratos:

- ESC-77: CT-19
- ESC-78: CT-19

Estados:

- CT-19: Em elaboração; Em revisão; Ajustes solicitados; Aprovado; Em retificação; Retificado (P-R7). Correspondência com os estados atuais no E2 v1.3

Validações:

- ESC-05: Versão esperada; só em "Em análise"; comentário obrigatório no ajuste
- ESC-06: Versão aprovada; data não futura
- ESC-58: Nenhuma
- CT-19: Só sobre relatório Aprovado ou Retificado; justificativa obrigatória; reenvio comum sobre versão aprovada recusado (E-VAL)

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:179), C-06 (codigo/src/features/coordenacao/cycles-view.tsx:531).

Saídas: C-06 (codigo/src/features/coordenacao/reports-view.tsx:223), C-05 (codigo/src/features/coordenacao/reports-view.tsx:499).

Fluxos: FX-05 Relatório semestral.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-19: Professor autor; Coordenação; Direção; família só a versão entregue (ESC-06) |
| Executa | ESC-05: Coordenação; Direção (transversal) (Revisão e aprovação de relatório (DI-01)); ESC-06: Coordenação (Entrega após aprovação); ESC-58: Coordenação (Nenhuma); CT-19: Solicitar: professor autor, com justificativa. Decidir: Coordenação |
| Aprova ou decide | ESC-05: Coordenação; Direção (transversal) |
| Altera depois | CT-19: Novas retificações seguem o mesmo procedimento |
| Encerra | Sem operação de encerramento |
| Restrições | CT-19 (protegido): Sem mudança: conteúdo pedagógico conforme a categoria B; CT-19 (proibido): Sobrescrever versão aprovada; reenvio comum; tratar aprovação da nova versão como entrega |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico; base-c.test.ts (parcial) |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4); VT-20: Estados e mensagens da retificação (textos da P-R7) |
| Aceite | CT-19: Retificação gera nova versão rastreável; a anterior continua acessível no histórico autorizado; mensagens: durante, "Este relatório possui uma versão aprovada. A correção será registrada como uma nova versão, preservando o histórico anterior."; depois, "Relatório retificado. A versão anterior permanece preservada no histórico." |

**7. Referências:** contratos CT-19; fontes CAT, NAV, E3v12.

---

### C-08 · Acompanhamento de nivelamentos
**Cor documental:** Verde. **Finalidade:** Conferir leituras e exceções com evidências.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M4 |
| Rota no protótipo | /nova/coordenacao/nivelamento/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F04 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Filtrar ciclo e modalidade; abrir as duas dimensões; validar leitura; devolver critério; analisar Não aplicável e sua vigência. Para jornadas de Iniciação Musical (IM1/IM2/IM3), consultar a Evolução da criança (MISA) da P-16: dimensões, referência oficial, resposta observada, mediação, próximo convite, autoria, data e versões.

Regras exibidas no catálogo: Não aplicável pede justificativa, duração temporária ou permanente e validação. Não aciona Singular automaticamente. MISA não é nivelamento: sem níveis, nota, percentual ou promoção; a Coordenação consulta o registro docente sem editá-lo.

Ações (operações do protótipo):

- ESC-25: Orientar sobre leitura de nivelamento (finalidade escolhida) (Comprovada)
- ESC-28: Validar ou devolver tarefa ou leitura de nivelamento (com dimensão) (Comprovada)
- ESC-29: Validar ou devolver exceção "Não aplicável" (Comprovada)

Estados:

- CT-12: Não se aplica (evento derivado e imutável)

Validações:

- ESC-25: Conferência do histórico; finalidade
- ESC-28: Versão da tarefa; dimensão obrigatória na devolução
- ESC-29: Versão; motivo; revisão futura se não permanente
- CT-12: Só quando a validação formal envolver mudança de nível de ao menos um conteúdo. Avaliação sem evolução validada não gera marco

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:792), C-05 (codigo/src/features/coordenacao/students-view.tsx:497), C-06 (codigo/src/features/coordenacao/cycles-view.tsx:519).

Saídas: C-06 (codigo/src/features/coordenacao/levelings-view.tsx:319), C-05 (codigo/src/features/coordenacao/levelings-view.tsx:636).

Fluxos: FX-04 Nivelamento e MISA.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-12: Quem tem acesso à Linha do Tempo da Jornada (P-13) |
| Executa | ESC-25: Coordenação (Orientação com origem (DI-03)); ESC-28: Coordenação (Revisão de tarefas); ESC-29: Coordenação (Validação de exceção); CT-12: Ninguém diretamente: o marco é derivado da validação da Coordenação |
| Aprova ou decide | ESC-28: Coordenação; ESC-29: Coordenação |
| Altera depois | CT-12: Ninguém. Correção do nivelamento gera nova validação e novo marco; o anterior fica no histórico |
| Encerra | Sem operação de encerramento |
| Restrições | CT-12 (protegido): Nenhuma informação sensível na P-13 (LT-1); CT-12 (proibido): Nível geral artificial do aluno; um acontecimento por conteúdo; marco sem validação; marco por avaliação sem evolução |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | base-c.test.ts (parcial); orientation-purpose, orientation-writers; verify_temporal (módulo) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-12: Validação com três conteúdos alterados gera um único marco com os três (anterior e novo de cada um); avaliação sem mudança não gera marco; repetição da validação (E-DUP) não duplica; nenhum nível geral calculado |

**7. Referências:** contratos CT-12; fontes CAT, NAV, E3v12.

---

### C-09 · Experiências musicais
**Cor documental:** Amarelo. **Finalidade:** Analisar indicações e decidir próximos passos.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M7 |
| Rota no protótipo | /nova/coordenacao/experiencias/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F08 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Conferir objetivo, momento, cuidados, elegibilidade e vaga; aprovar análise, aguardar vaga ou registrar que não é indicada agora.

Regras exibidas no catálogo: Aprovação pedagógica e confirmação de participação são etapas diferentes. Valores não aparecem ao professor.

Ações (operações do protótipo):

- ESC-30: Decidir indicação: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar (Comprovada)

Estados:

- CT-01: Os estados de decisão do contrato ESC-30 (inalterados)

Validações:

- ESC-30: Versão; vagas; situação da oferta
- CT-01: Competência e núcleo no servidor; versão esperada; vagas e situação da oferta (contrato anterior); devolutiva obrigatória quando a decisão é comunicada ao professor; justificativa interna e devolutiva em campos distintos

**3. Navegação**

Entradas: C-12 (codigo/src/features/coordenacao/recital-view.tsx:920), C-13 (codigo/src/features/coordenacao/encounters-view.tsx:500).

Saídas: C-05 (codigo/src/features/coordenacao/experiences-view.tsx:485), C-12 (codigo/src/features/coordenacao/experiences-view.tsx:607).

Fluxos: FX-07 Experiências musicais (indicações).

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-01: Devolutiva: professor titular da Jornada (P-07), Coordenação, Direção. Justificativa interna: coordenadores com o núcleo da Jornada e Direção (C1) |
| Executa | ESC-30: Coordenação (Decisão sobre indicações); CT-01: Coordenador com o núcleo da Jornada vigente (GOV-03); Direção |
| Aprova ou decide | ESC-30: Coordenação |
| Altera depois | CT-01: Autor e coordenadores com o núcleo, por nova versão; a versão anterior fica no histórico |
| Encerra | ESC-30: Coordenação |
| Restrições | CT-01 (protegido): Justificativa interna (C1): nunca chega ao professor, nem em notificação, lista, exportação ou devolutiva; CT-01 (proibido): Exibir a justificativa interna ao professor; copiar a justificativa para a devolutiva automaticamente; campo único |

**5. Dados e entidades:** EN-25 Indicação de experiência.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | verify_base_c_final (módulo) |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-01: Professor vê só a devolutiva; tentativa de ler a justificativa interna como professor devolve E-PERM; editar gera versão sem perder a anterior |

**7. Referências:** contratos CT-01; fontes CAT, NAV, E3v12.

---

### C-10 · Inconsistências
**Cor documental:** Verde. **Finalidade:** Acompanhar correções entre a operação e o Portal.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Jornada Musical · M9 |
| Rota no protótipo | /nova/coordenacao/inconsistencias/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F01, F10 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Consultar divergência e origem; encaminhar ao Atendimento; acompanhar correção no Emusys e sincronização; encerrar após conferência.

Regras exibidas no catálogo: O Portal não oferece edição paralela de cadastro administrativo. Falha isolada afeta somente o registro envolvido.

Ações (operações do protótipo):

- ESC-34: Encaminhar, conferir, encerrar ou reabrir inconsistência (Comprovada)

Estados:

- INT-01: Evento recebido; processado; descartado por duplicidade; com falha (reprocessável). Sincronização: em dia; em reconciliação; limitada (429)

Validações:

- ESC-34: Versão; regras de ação
- INT-01: Origem e autenticidade dos webhooks conforme os recursos documentados (sem presumir assinatura); idempotência e deduplicação; ordem dos eventos; minimização antes de persistir; limite de 120 requisições por minuto (por escola e por IP), respeitando X-RateLimit-* e HTTP 429

**3. Navegação**

Entradas: P-14 (TR01), C-01 (codigo/src/features/coordenacao/home-view.tsx:223), C-05 (codigo/src/features/coordenacao/students-view.tsx:281).

Saídas: C-05 (codigo/src/features/coordenacao/inconsistencies-view.tsx:649), C-04 (codigo/src/features/coordenacao/inconsistencies-view.tsx:659), C-14 (codigo/src/features/coordenacao/inconsistencies-view.tsx:666), A-01 (codigo/src/features/coordenacao/inconsistencies-view.tsx:675).

Fluxos: FX-12 Integração Emusys (somente leitura).

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | INT-01: Serviço técnico; Coordenação e Direção veem divergências (C-10); dados administrativos conforme o E5 |
| Executa | ESC-34: Coordenação (Tratamento de inconsistências); INT-01: Só o serviço do conector, no servidor. Nenhum módulo do Portal chama a API diretamente |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | INT-01: Ninguém altera dados administrativos pelo Portal |
| Encerra | ESC-34: Coordenação |
| Restrições | INT-01 (protegido): CPF, endereço e dados financeiros descartados no conector quando não necessários; payloads completos fora dos registros técnicos; credencial nunca no navegador nem em registro; INT-01 (proibido): Escrita no Emusys; expor funções de escrita no conector; chamadas arbitrárias por outros módulos; credencial no navegador ou em log; reconstruir titularidade pelo professor da aula; mudar titularidade por descrição textual de webhook; tratar `responsavel` como responsável legal; tratar data_original_ultima_aula como data efetiva de encerramento; tratar lead_id ou id da pessoa como id de matrícula ou Jornada; classificar núcleo por idade ou nome informal da disciplina; usar recursos prometidos e não disponíveis (instrumento da disciplina, curso e módulo em GET /matriculas, consulta incremental) |

**5. Dados e entidades:** nenhuma entidade citada nas operações e contratos.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M9 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | INT-01: Teste de contrato com simulador e dados sintéticos: nenhuma rota de escrita; minimização comprovada (CPF e financeiro ausentes do que chega ao Portal); 429 tratado; duplicidade sem efeito; webhook de alteração não muda titularidade; credencial ausente de logs e do navegador |

**7. Referências:** contratos INT-01; fontes CAT, NAV, E3v12.

---

### C-11 · Núcleo Singular
**Cor documental:** Amarelo. **Finalidade:** Organizar suporte pedagógico após triagem humana.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Expansão da Jornada · M6 |
| Rota no protótipo | /nova/coordenacao/singular/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F07 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Registrar barreira observada; estabelecer plano de suporte, responsável, aplicação e revisão; manter, ajustar, encerrar ou reabrir.

Regras exibidas no catálogo: Sem diagnóstico. Sem notas restritas, nota interna ou diário da Coordenação: o acompanhamento usa barreira observada, plano, responsável, orientações, aplicação, revisão, decisão e histórico versionado. Professor e substituto recebem apenas as orientações necessárias. Concluir uma conversa ou orientação não encerra o Singular.

Ações (operações do protótipo):

- ESC-35: Abrir, manter, ajustar, encerrar ou reabrir acompanhamento Singular (campos C1 e compartilhados) (Comprovada)

Ações propostas nos contratos:

- ESC-79: CT-20
- ESC-80: CT-20
- ESC-81: CT-20

Estados:

- CT-09: Registrado; nova versão em caso de edição
- CT-20: Em discussão; encerrada. A V1.0 implementa só as operações aprovadas (abrir, contribuir, encerrar). A reabertura não foi aprovada nem proibida: não é implementada na V1.0 e nenhuma regra institucional a impede no futuro

Validações:

- ESC-35: Versão; regras de decisão; nível de suporte
- CT-09: Titularidade vigente na data, pelo relógio do servidor; autoria
- CT-20: Acompanhamento Singular existente (EN-21); quem abre é responsável pela Jornada; o recorte não inclui C1 por padrão nem C2 (CF-05); só o responsável encerra; síntese obrigatória para encerrar

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:200), C-03 (codigo/src/features/coordenacao/support-detail.tsx:401), D-01 (codigo/src/features/institutional/direction-home.tsx:475), D-02 (codigo/src/features/institutional/direction-sensitive.tsx:658).

Saídas: C-03 (codigo/src/features/coordenacao/singular-view.tsx:621), C-05 (codigo/src/features/coordenacao/singular-view.tsx:645), C-14 (codigo/src/features/coordenacao/singular-view.tsx:652).

Fluxos: FX-06 Núcleo Singular.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-09: O autor; a Coordenação (C-11 e categoria B); a Direção; CT-20: Coordenadores participantes (só o recorte); Direção (acompanha); o responsável |
| Executa | ESC-35: Coordenação; Direção (Singular (Direção com participação plena)); CT-09: Professor que assumiu a titularidade pela C-14 no Nível 3 (titular vigente); CT-20: Abrir: coordenador responsável pela Jornada (GOV-04). Contribuir: coordenadores participantes nas discussões autorizadas. Encerrar: o coordenador responsável pela discussão (A-02) |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-09: O autor, por nova versão; CT-20: Contribuição: o autor, por nova versão, enquanto a discussão estiver em andamento. Encerrada, a discussão não recebe contribuições pelas operações da V1.0; o histórico fica disponível para consulta autorizada |
| Encerra | ESC-35: Coordenação; Direção |
| Restrições | CT-09 (protegido): Sem C1; sem planejamento privado de outro professor; registros do titular anterior preservados e com a autoria original; CT-20 (protegido): Só o recorte pedagógico necessário; C1 não compartilhado por padrão; C2 fora; a participação não dá acesso a outras telas nem registros da Jornada; sem natureza clínica; CT-09 (proibido): Registrar sem titularidade vigente; alterar registros do titular anterior; duplicar aula regular; criar tela exclusiva; CT-20 (proibido): Encerrar a discussão encerrando junto o acompanhamento Singular; alterar automaticamente Jornada, professor do atendimento ou titularidade; apagar contribuições; ampliar acesso a informações protegidas; tratar contribuição ou encaminhamento como decisão oficial sem o procedimento próprio (C-14, ESC-35, vínculo do CT-08); encerramento por quem não é o responsável |

**5. Dados e entidades:** EN-21 Acompanhamento Singular.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 3 (derivada do módulo M6 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | singular-emission, singular-integration |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-11: Conselho Pedagógico Singular (abrir, contribuir, síntese, encaminhamentos, encerrar) e efeitos do Nível 3 (acompanhamento do caso depois da troca pela C-14); VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4); VT-18: Versões (D-PD-05): manter o bloco recolhível atual |
| Aceite | CT-09: Novo titular registra na P-04 com autoria própria; antes da troca na C-14 recebe E-PERM; registros anteriores intactos; CT-20: Só o responsável encerra; sem síntese, E-VAL; depois de encerrada, contribuição recusada; acompanhamento Singular, Jornada e titularidade inalterados; participante sem o núcleo da Jornada vê só o recorte |

**7. Referências:** contratos CT-09, CT-20; fontes CAT, NAV, E3v12.

---

### C-12 · Recital Larmonia
**Cor documental:** Amarelo. **Finalidade:** Acompanhar leitura pedagógica e preparação da participação.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Expansão da Jornada · M7 |
| Rota no protótipo | /nova/coordenacao/recital/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F08 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Gestão por edição, leitura docente, condições e resposta familiar, confirmação, apresentações, repertório, duração e filtros. Exportações CSV de participantes confirmados e apresentações.

Regras exibidas no catálogo: Camadas distintas, sem status único: leitura pedagógica do professor (Apto para esta edição, Apto com acompanhamento, Continuar em preparação para outra oportunidade, Avaliar com a Coordenação); decisão da Coordenação (Em análise, Pedir complemento, Favorável, Continuar em preparação) com condições institucionais; resposta da família; confirmação da participação; preparação; realização. Confirmar exige decisão favorável, condições conferidas e resposta aplicável da família. Cada canção tem até 3 minutos conforme orientação atual.

Ações (operações do protótipo):

- ESC-16: Registrar ou alterar apresentação no Recital (edição, repertório) (Comprovada)
- ESC-17: Registrar realização da apresentação; evento (Comprovada)
- ESC-30: Decidir indicação: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar (Comprovada)
- ESC-62: Exportar listas do Recital em CSV (saída de dados, não gravação) (Comprovada)

Ações propostas nos contratos:

- ESC-70: CT-11
- ESC-71: CT-11
- ESC-72: CT-11

Estados:

- CT-01: Os estados de decisão do contrato ESC-30 (inalterados)
- CT-11: Em preparação; realizada; encerrada

Validações:

- ESC-16: Versão esperada; edição informada; participantes e duração de 1 a 180 segundos; confirmação só na própria edição
- ESC-17: Realização única
- ESC-30: Versão; vagas; situação da oferta
- ESC-62: Nenhuma
- CT-01: Competência e núcleo no servidor; versão esperada; vagas e situação da oferta (contrato anterior); devolutiva obrigatória quando a decisão é comunicada ao professor; justificativa interna e devolutiva em campos distintos
- CT-11: Identificação única; edição encerrada não aceita alteração comum; retificação exige justificativa; apresentações e realizações sempre com edição

**3. Navegação**

Entradas: C-01 (codigo/src/features/coordenacao/home-view.tsx:829), C-09 (codigo/src/features/coordenacao/experiences-view.tsx:607), D-01 (codigo/src/features/institutional/direction-home.tsx:515).

Saídas: C-05 (codigo/src/features/coordenacao/recital-view.tsx:916), C-09 (codigo/src/features/coordenacao/recital-view.tsx:920).

Fluxos: FX-08 Recital Larmonia.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-01: Devolutiva: professor titular da Jornada (P-07), Coordenação, Direção. Justificativa interna: coordenadores com o núcleo da Jornada e Direção (C1); CT-11: Coordenação (organiza); Direção (visão institucional); professores, conforme ESC-16 e ESC-17 |
| Executa | ESC-16: Professor; Coordenação (Titular; Coordenação na C-12); ESC-17: Coordenação (Registro de realização (C-12)); ESC-30: Coordenação (Decisão sobre indicações); ESC-62: Coordenação (Política de exportações (D-PD-15)); CT-01: Coordenador com o núcleo da Jornada vigente (GOV-03); Direção; CT-11: Coordenação. Retificação depois do encerramento: Coordenação autorizada, sem autorização prévia da Direção (P-R1) |
| Aprova ou decide | ESC-30: Coordenação |
| Altera depois | CT-01: Autor e coordenadores com o núcleo, por nova versão; a versão anterior fica no histórico; CT-11: Coordenação, até o encerramento. Depois: retificação pela Coordenação, com justificativa (P-R1). A Direção acompanha |
| Encerra | ESC-30: Coordenação |
| Restrições | CT-01 (protegido): Justificativa interna (C1): nunca chega ao professor, nem em notificação, lista, exportação ou devolutiva; CT-11 (protegido): Participação de alunos de vários núcleos não abre Jornadas de outros núcleos ao coordenador; CT-01 (proibido): Exibir a justificativa interna ao professor; copiar a justificativa para a devolutiva automaticamente; campo único; CT-11 (proibido): Nova edição sobrescrever a anterior; edições automáticas por núcleo; alteração comum em edição encerrada; retificação sem justificativa; reabrir a edição pela retificação; exclusão silenciosa de apresentações, participantes ou registros |

**5. Dados e entidades:** EN-25 Indicação de experiência, EN-26 Apresentação no Recital.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico; aud23-export.test.ts; verify_base_c_final (módulo) |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-12: Edições do Recital, encerramento e retificação; VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-01: Professor vê só a devolutiva; tentativa de ler a justificativa interna como professor devolve E-PERM; editar gera versão sem perder a anterior; CT-11: Retificação em edição encerrada mantém o estado "encerrada" e todos os valores anteriores no histórico; sem justificativa devolve E-VAL; exclusão silenciosa impossível |

**7. Referências:** contratos CT-01, CT-11; fontes CAT, NAV, E3v12.

---

### C-13 · Encontros e Sessões
**Cor documental:** Amarelo. **Finalidade:** Compor grupos e acompanhar experiências coletivas.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Expansão da Jornada · M7 |
| Rota no protótipo | /nova/coordenacao/encontros/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F08 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Manter ofertas separadas por tipo; conferir objetivo, público, vagas e condição de acesso; gerir confirmação, grupo, presença e realização.

Regras exibidas no catálogo: Encontros e Sessões têm regras e históricos próprios. Condição de acesso não é matrícula automática.

Ações (operações do protótipo):

- ESC-31: Criar oferta (Encontro ou Sessão Musical) com condição de acesso (Comprovada)
- ESC-32: Alterar situação, vagas, data ou horário da oferta (Comprovada)
- ESC-33: Registrar presença do participante na oferta (Comprovada)

Ações propostas nos contratos:

- ESC-63: CT-05
- ESC-75: CT-02, CT-16
- ESC-76: CT-17

Estados:

- CT-02: Proposta; aguardando confirmação dos núcleos; publicada (com os núcleos confirmados); e os estados de oferta do contrato ESC-31 a ESC-33
- CT-04: Não se aplica (leitura)
- CT-05: Participação confirmada; participação alterada; confirmação cancelada. Alteração e cancelamento só pela Coordenação (CT-17)
- CT-16: Pendente (sem resposta); confirmado; recusou. Pendente não entra na publicação. Confirmado depois da publicação: só entra por atualização autorizada (CT-02)
- CT-17: Participação confirmada; participação alterada; confirmação cancelada

Validações:

- ESC-31: Tipo; condição de acesso (incluído, pagamento, exceção); data
- ESC-32: Versão; vagas não inferiores às confirmações
- ESC-33: Versão; oferta não cancelada; data já ocorrida
- CT-02: Ao menos um núcleo; condição obrigatória, com um dos três valores; nenhum campo financeiro; vagas não inferiores às confirmações (contrato anterior); datas válidas
- CT-04: Competência; respostas vinculadas a contas de professor
- CT-05: Professor de núcleo participante; data do Encontro; versão; não confirmar duas vezes a mesma participação
- CT-16: Coordenador com o núcleo vigente; núcleo entre os convidados; núcleo ainda sem resposta
- CT-17: Existe sinalização ou participação confirmada; versão esperada; competência

**3. Navegação**

Entradas: D-01 (codigo/src/features/institutional/direction-home.tsx:550).

Saídas: C-09 (codigo/src/features/coordenacao/encounters-view.tsx:500).

Fluxos: FX-09 Encontros e Sessões Musicais.

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-02: Proposta: o proponente, os coordenadores dos núcleos envolvidos e a Direção. Publicada: também os professores dos núcleos participantes; CT-04: Coordenação; Direção; CT-05: O professor confirmado; Coordenação; Direção; CT-16: Proponente; coordenadores dos núcleos envolvidos; Direção; CT-17: O professor; Coordenação; Direção |
| Executa | ESC-31: Coordenação (Gestão de ofertas); ESC-32: Coordenação (Gestão de ofertas); ESC-33: Coordenação (Registro de presença em oferta); CT-02: Qualquer coordenador com atribuição vigente, inclusive para oferta que envolva núcleos fora da sua atribuição (P-R2); Direção; CT-04: Coordenação; Direção; CT-05: Coordenação; Direção; CT-16: Coordenador com atribuição vigente no núcleo convidado, inclusive o próprio proponente para os núcleos que coordena (basta um por núcleo); CT-17: Coordenação; Direção |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-02: Coordenação competente pela oferta, por nova versão; Direção. Inclusão de núcleo que confirmou depois da publicação exige atualização autorizada da oferta (nova versão); a confirmação tardia não inclui o núcleo automaticamente; CT-04: Não se aplica; CT-05: Coordenação: manter, alterar ou cancelar (CT-17). O professor nunca altera o estado oficial; CT-16: Mudança de resposta depois de registrada: nova resposta, por atualização autorizada da oferta, com histórico; CT-17: Coordenação, por nova decisão |
| Encerra | Sem operação de encerramento |
| Restrições | CT-02 (protegido): Nenhum dado de aluno na oferta. A abrangência não abre Jornadas de outros núcleos; CT-04 (protegido): Nenhum dado de aluno; nenhuma informação C1; CT-05 (protegido): Nenhum dado de aluno; CT-16 (protegido): A confirmação não abre as Jornadas do núcleo proponente nem de outros núcleos; CT-17 (protegido): Nenhum dado de aluno; CT-02 (proibido): Valor, cobrança, pagamento ou inadimplência; edições automáticas por núcleo; publicar antes das confirmações; ampliar acesso a Jornadas pela abrangência ou pela organização conjunta; CT-04 (proibido): Mostrar resposta sem o professor identificado; CT-05 (proibido): Confirmação automática a partir da disponibilidade; confirmação sem responsável; confirmar professor fora dos núcleos participantes; CT-16 (proibido): Exigir confirmação de todos os coordenadores do mesmo núcleo; confirmação por coordenador sem o núcleo; confirmação duplicada; CT-17 (proibido): Cancelamento automático pela sinalização; decisão pelo professor |

**5. Dados e entidades:** EN-28 Encontro ou sessão.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor |
| Servidor | Não |
| Fase prevista | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| Testes do protótipo | Sem teste unitário específico; verify_temporal (módulo) |
| Pendências | Visual; validação pedagógica (C-11); Emusys e D-PD-07 (C-05); validação dos fluxos sensíveis (C-03) (E3v14) |
| Tarefas visuais | VT-10: Disponibilidade e confirmação dos professores; proposta e resposta dos núcleos; sinalização e decisão; VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-02: Oferta publicada só para os núcleos confirmados; núcleo que recusou ou não respondeu não recebe a publicação; confirmação tardia só entra por atualização registrada; nenhum campo financeiro; CT-04: A Coordenação vê, por data, quem pode e quem não pode participar; CT-05: Encontro, professor, data, responsável, data e hora e estado gravados; o professor vê "participação confirmada" só depois deste ato; CT-16: Uma resposta por núcleo, com autoria; coordenador sem o núcleo recebe E-PERM; recusa e falta de resposta excluem o núcleo da publicação; CT-17: Sinalização não muda o estado; só a decisão da Coordenação muda; histórico com a sinalização e a decisão |

**7. Referências:** contratos CT-02, CT-04, CT-05, CT-16, CT-17; fontes CAT, NAV, E3v12.

---

### C-14 · Trocas e substituições
**Cor documental:** Verde. **Finalidade:** Organizar acessos e continuidade entre professores.
| Documentado | Prototipado | Implementado no servidor | Testado | Homologado |
| --- | --- | --- | --- | --- |
| Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não operacional: operação de referência ESC-36 na camada de serviços da F1.2, tecnicamente pendente de validação da AXION | Pendente de validação: testes de servidor da F1.2 para a ESC-36 entregues; validação da AXION pendente | Não: homologação não declarada (só a Direção homologa) |

**1. Identificação**

| Campo | Valor |
| --- | --- |
| Perfil | Coordenação |
| Módulo | Expansão da Jornada · M2 |
| Rota no protótipo | /nova/coordenacao/transicoes/ |
| Classe | A (V1.0) |
| Condição (amarelas) | Não se aplica |
| Referência visual | Aprovada e incorporada (VIS v1.6, seção 1) |
| Código de fluxo do catálogo | F06 (sem definição documental localizada) |

**2. Funcionalidades, ações, estados e validações**

Funcionalidades (catálogo do protótipo): Definir substituição ou troca; selecionar período e escopo; conferir resumo; distribuir pendências; revisar antes de autorizar.

Regras exibidas no catálogo: Acesso temporário expira. O vínculo anterior e a autoria permanecem históricos; concessões extraordinárias seguem a Direção.

Ações (operações do protótipo):

- ESC-36: Registrar substituição temporária ou troca definitiva de professor (Comprovada)

Estados:

- CT-10: Os do contrato ESC-36

Validações:

- ESC-36: Professor informado e diferente do titular; vigência com aulas previstas; sem substituição sobreposta
- CT-10: As do contrato ESC-36. O registro do nível na C-11 não troca o titular por si: a troca só ocorre pelo ato da Coordenação na C-14

**3. Navegação**

Entradas: C-04 (codigo/src/features/coordenacao/teachers-view.tsx:527), C-10 (codigo/src/features/coordenacao/inconsistencies-view.tsx:666), C-11 (codigo/src/features/coordenacao/singular-view.tsx:652), D-02 (codigo/src/features/institutional/direction-sensitive.tsx:677), D-03 (codigo/src/features/institutional/direction-access.tsx:492).

Saídas: C-05 (codigo/src/features/coordenacao/transitions-view.tsx:799).

Fluxos: FX-06 Núcleo Singular, FX-12 Integração Emusys (somente leitura).

**4. Governança**

| Aspecto | Conteúdo documentado |
| --- | --- |
| Visualiza | CT-10: Conforme o contrato ESC-36 |
| Executa | ESC-36: Coordenação (Trocas e substituições; troca definitiva por regra única (`currentTeacher`)); CT-10: Coordenação com o núcleo da Jornada |
| Aprova ou decide | Sem operação de aprovação |
| Altera depois | CT-10: Conforme o contrato ESC-36 |
| Encerra | Sem operação de encerramento |
| Restrições | CT-10 (protegido): Conforme o contrato ESC-36; CT-10 (proibido): Troca automática pela mudança do nível de suporte; atendimento de Nível 3 sem troca de titular (cenário B, substituído); apagar o histórico anterior |

**5. Dados e entidades:** EN-08 Titularidade, EN-09 Substituição.

**6. Implementação**

| Item | Situação |
| --- | --- |
| Protótipo | Protótipo no navegador (sessionStorage); sem servidor. Serviço ESC-36 no servidor (F1.2, validação Axion pendente); tela ainda não ligada |
| Servidor | Não operacional: operação de referência ESC-36 na camada de serviços da F1.2, tecnicamente pendente de validação da AXION |
| Fase prevista | Fase 2 (tela listada no plano r13) |
| Testes do protótipo | verify_titularity (regra de titularidade) |
| Pendências | Nenhuma pendência documental registrada |
| Tarefas visuais | VT-16: Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) |
| Aceite | CT-10: Registrar Nível 3 na C-11 não muda a titularidade; a troca na C-14 muda; registros e histórico anteriores preservados; o novo titular passa a ter as permissões de titular |

**7. Referências:** contratos CT-10; fontes CAT, NAV, E3v12.

---
