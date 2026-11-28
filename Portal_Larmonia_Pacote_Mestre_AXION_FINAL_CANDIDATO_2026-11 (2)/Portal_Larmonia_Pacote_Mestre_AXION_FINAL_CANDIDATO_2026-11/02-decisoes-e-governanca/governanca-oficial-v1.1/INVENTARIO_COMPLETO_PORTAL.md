# Inventário completo do Portal Larmonia · v1.1

Data: 11/11/2026 (revisão do inventário de 10/11/2026, sem alteração de código). Commit `e099e59` (tag `stitch-d04-2026-11-10`). Esta versão acrescenta, ao final, o impacto da Governança Oficial v1.1 em cada tela. As colunas de situação descrevem o **funcionamento atual**; as regras aprovadas estão em `GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_OFICIAL_V1.1.md`. Fontes: o catálogo `codigo/src/data/screen-catalog.json` (66 entradas) e as rotas de `codigo/src/domain/navigation.ts`. As rotas existem no build (`basePath /nova`). A existência de uma rota não significa que a tela esteja concluída.

## Classificação

| Classe | Significado |
| --- | --- |
| 1. Incorporada visualmente | Composição final do Stitch aplicada e aprovada, com QA de navegador em 1280 e 390 px |
| 2. Funcional no protótipo | Lê e grava o estado demonstrativo da sessão, com regras de domínio testadas |
| 3. Parcialmente funcional | Parte do fluxo depende de algo ausente (não usada nesta versão; as limitações aparecem na coluna de pendências) |
| 4. Demonstrativa | Apresenta o fluxo ou o estado sem efeito real (sem autenticação, sem integração) |
| 5. Prevista, não implementada | Nenhuma entrada do catálogo está nesta classe; o que falta está nas pendências (por exemplo, o contrato de backend, AUD-19) |

Todas as telas funcionam só no protótipo: sem autenticação, autorização no servidor, banco de dados nem Emusys (ver o relatório consolidado, seção 6).

## Resumo

| Grupo | Situação visual |
| --- | --- |
| Professor | 18 incorporadas (P-01 a P-16, P-18, P-19); P-17 sem tela própria, conforme a arquitetura aprovada |
| Coordenação | 14 incorporadas (C-01 a C-14); a Jornada completa da C-05 (`?j=`) mantém o visual anterior |
| Direção | 4 incorporadas (D-01 a D-04). **A D-05 não integrou o pacote visual D-01 a D-04** e mantém o visual e a função anteriores. |
| Acesso e estados, Atendimento, Técnico, Formação MIL | Não incorporadas ao Stitch nestas etapas. S-01 e S-04 usam o padrão visual de acesso, sem validação dedicada. |

## Professor (P)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P-01 | Início | `/professor/inicio/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Aulas (catálogo), pendências por titularidade (`teacherAttention`), orientações, pedidos | P-11, P-18, P-12, C-02 | AUD-07 (acesso por endereço) |
| P-02 | Meus alunos | `/professor/alunos/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Carteira pela titularidade (`currentTeacher`, `inActiveRoster`) | P-03, C-14 | Titularidade real depende do Emusys (AUD-20) |
| P-03 | Ficha do aluno | `/professor/jornada/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Jornada, Momento Atual, Singular compartilhado, orientações, indicações | P-04 a P-09, C-05, C-11 | AUD-07; AUD-22 tratado na indicação e nas orientações |
| P-04 | Registrar aula | `/professor/registro/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Ocorrências, `lessons`, versões | P-11, P-13, C-05, D-04 (evento) | Falha conhecida do teste `qa_p04_06`; P-04 de dupla mostra todos os participantes |
| P-05 | Revisar Momento Atual | `/professor/momento/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `moments` e `momentHistory` | C-05, C-06, D-04 (evento) | - |
| P-06 | Pedir apoio | `/professor/apoio/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `supports` (pedido e retornos) | C-02, C-03, D-02, D-01 | - |
| P-07 | Indicar uma experiência | `/professor/experiencias/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `indications`, `presentations`, ofertas da C-13, edição do Recital | C-09, C-12, C-13, D-04 (evento) | AUD-21 (edição do Recital fixa em 2026) |
| P-08 | Nivelamento MIL | `/professor/nivelamento/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `maps` (leituras, exceções) | C-08, C-06 | AUD-12 (nomes dos níveis) |
| P-09 | Relatório semestral | `/professor/relatorio/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `professor.reports` com versões | C-07, C-06, D-04 (evento) | - |
| P-10 | Aula de substituição | `/professor/substituicao/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Ocorrência com transição da C-14 | C-14, P-04 | - |
| P-11 | Pendências | `/professor/pendencias/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Pendências por Jornada e titularidade | P-01, P-02, C-06 | P-13 "Próximo passo com você" ignora titularidade (conhecido) |
| P-12 | Orientações | `/professor/orientacoes/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Orientações do `log` dos pedidos (públicas) | C-03, D-02 (orientação compartilhável) | - |
| P-13 | Histórico do aluno | `/professor/historico/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Histórico por Jornada; `otherJourneys` por `personKey` | C-05 | Homônimos só com cobertura por função |
| P-14 | Informar inconsistência | `/professor/inconsistencia/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `inconsistencies` | C-10, A-01 | - |
| P-15 | Perfil e suporte | `/professor/perfil/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Preferências e chamados técnicos | S-11, T-04 | AUD-22 tratado no chamado sem autor |
| P-16 | Evolução individual · Iniciação Musical | `/professor/evolucao/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Evolução MISA (`professor.approved.evolution`) | C-08 (Evolução) | - |
| P-17 | Orientação pedagógica integrada | `/professor/orientacao-pedagogica/` | Sem tela própria (redireciona) | Não se aplica | Orientações do núcleo (`professor.guidance`) | Bloco de orientações da P-03 | Arquitetura aprovada: sem tela independente |
| P-18 | Agenda | `/professor/agenda/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Agenda (`schedule`, `teacherAgenda`) | P-04, P-10, P-19 | Campo de data sem contorno de foco detectável (AUD-13) |
| P-19 | Planejar aula | `/professor/planejamento/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `professor.plans` | P-18, P-04 | - |

## Coordenação (C)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Visão geral | `/coordenacao/inicio/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Pedidos, relatórios, Singular, inconsistências, ciclos, transições | C-02 a C-14 | AUD-22 aberto no item de relatório (titular como reserva) |
| C-02 | Central de acompanhamento | `/coordenacao/pedidos/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `supports` (fila) | C-03, P-06 | AUD-22 tratado ("Docente: Autoria não informada") |
| C-03 | Detalhe da situação | `/coordenacao/pedido/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Pedido, `log`, decisão (`decide`) | P-06, P-12, D-02 | AUD-10 (orientação e justificativa) |
| C-04 | Professores | `/coordenacao/professores/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Carteiras pela titularidade | C-05, C-14 | AUD-09 (desenvolvimento docente fixo) |
| C-05 | Alunos | `/coordenacao/jornada/` | 2. Funcional no protótipo | 1. Incorporada visualmente (lista); Jornada completa com visual anterior | Jornadas, Momento, histórico | P-03, P-13, C-11 | AUD-14 |
| C-06 | Ciclos pedagógicos | `/coordenacao/ciclos/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `coordination.cycles` e tarefas | P-11, C-07, C-08 | - |
| C-07 | Revisão de relatórios | `/coordenacao/relatorios/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Relatórios e versões | P-09, C-06 | AUD-22 aberto ("Professor autor" com titular como reserva) |
| C-08 | Acompanhamento de nivelamentos | `/coordenacao/nivelamento/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `maps`, exceções, evolução MISA | P-08, P-16, C-06 | AUD-22 tratado no mapa; aberto na Evolução |
| C-09 | Experiências musicais | `/coordenacao/experiencias/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `indications`, ofertas | P-07, C-12, C-13, D-04 (evento) | - |
| C-10 | Inconsistências | `/coordenacao/inconsistencias/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `inconsistencies` | P-14, A-01 | - |
| C-11 | Núcleo Singular | `/coordenacao/singular/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `professor.singular` (campos restritos) | P-03, P-06, P-12, D-01 (contagem) | Restritos só na interface (AUD-15) |
| C-12 | Recital Larmonia | `/coordenacao/recital/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Indicações do Recital, `presentations`, `EDITIONS` | P-07, D-01 | AUD-21 |
| C-13 | Encontros e Sessões | `/coordenacao/encontros/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `coordination.offers` | P-07, C-09, D-01 | - |
| C-14 | Trocas e substituições | `/coordenacao/transicoes/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `coordination.transitions` (regra única) | P-02, P-10, P-18, D-01, D-03 (consulta) | Fluxo de autorização C-14 → D-03 inexistente |

## Direção (D)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D-01 | Visão institucional | `/direcao/d-01/` | 2. Funcional no protótipo | 1. Incorporada visualmente | Leituras de `institutional-overview.ts` (P, C e D) | D-02, C-11, C-12, C-13, C-14, Coordenação | AUD-11/12 (nomenclaturas) |
| D-02 | Situações sensíveis | `/direcao/d-02/` | 2. Funcional no protótipo | 1. Incorporada visualmente | `supports` + `institutional[decision:*]` | D-01, C-03, C-11, C-14, D-04, P-12 | Sem critério institucional de situação sensível |
| D-03 | Governança de acessos | `/direcao/d-03/` | 2. Funcional no protótipo (registro demonstrativo) | 1. Incorporada visualmente | `institutional[access:<nome>]` | C-14 (consulta), D-04 | AUD-20; não aplica permissão; não abre concessão pelo endereço |
| D-04 | Auditoria | `/direcao/d-04/` | 2. Funcional no protótipo (consulta) | 1. Incorporada visualmente | Registros versionados + `state.events` | D-02, D-03, D-05, A-01, F, T | Não é trilha completa nem imutável (AUD-15) |
| D-05 | Configurações institucionais | `/direcao/d-05/` | 2. Funcional no protótipo (proposta de configuração) | Visual anterior. **Não integrou o pacote visual D-01 a D-04.** | `institutional[settings]` | D-04 | Aplicação automática das regras depende de integração |

## Acesso e estados (S)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | Acesso ao Portal | `/compartilhado/s-01/` | 4. Demonstrativa | Padrão visual de acesso do Stitch, não validado nestas etapas | Nenhuma (sem verificação de senha) | Todas as áreas | Autenticação real inexistente (AUD-15) |
| S-02 | Notificações | `/compartilhado/s-02/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-03 | Sem acesso | `/compartilhado/s-03/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-04 | Recuperar acesso | `/compartilhado/s-04/` | 4. Demonstrativa | Padrão visual de acesso do Stitch, não validado nestas etapas | `institutional[recovery-request]` | S-01 | Não envia mensagem |
| S-05 | Tudo em dia | `/compartilhado/s-05/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-06 | Carregamento | `/compartilhado/s-06/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-07 | Erro recuperável | `/compartilhado/s-07/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-08 | Conexão interrompida | `/compartilhado/s-08/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-09 | Conflito de versão | `/compartilhado/s-09/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-10 | Confirmação e próximo passo | `/compartilhado/s-10/` | 4. Demonstrativa | Visual anterior | Estado de interface demonstrativo | Todas as áreas | - |
| S-11 | Suporte técnico | `/compartilhado/s-11/` | 2. Funcional no protótipo | Visual anterior | Chamados técnicos | P-15, T-04 | AUD-22 tratado no chamado sem autor |

## Atendimento (A)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | Fila do Atendimento | `/atendimento/a-01/` | 2. Funcional no protótipo | Visual anterior | `inconsistencies` + `institutional[ops:*]` | C-10, D-04 | Emusys inexistente |

## Técnico (T)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-01 | Integração Emusys | `/tecnico/t-01/` | 4. Demonstrativa | Visual anterior | Plano de sincronização (registro) | D-04 | "Emusys não conectado" |
| T-02 | Matrículas e vínculos | `/tecnico/t-02/` | 4. Demonstrativa | Visual anterior | Catálogo de demonstração | C-05 | Identificadores administrativos inexistentes |
| T-03 | Matrizes e versões | `/tecnico/t-03/` | 4. Demonstrativa | Visual anterior | Registros de matriz e recuperação | D-04 | - |
| T-04 | Recuperação e funcionamento | `/tecnico/t-04/` | 4. Demonstrativa | Visual anterior | Chamados técnicos | P-15, S-11 | - |

## Formação MIL (F)

| Código | Nome | Rota | Situação funcional | Situação visual | Origem dos dados | Integração | Pendências relevantes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | Meu desenvolvimento | `/formacao/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-02 | Perfil acadêmico | `/formacao/f-02/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-03 | Histórico formativo | `/formacao/f-03/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-04 | Catálogo de formações | `/formacao/f-04/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-05 | Oferta e materiais | `/formacao/f-05/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-06 | Trilha formativa | `/formacao/f-06/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-07 | Atividade e devolutiva | `/formacao/f-07/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-08 | Encaminhamento formativo | `/formacao/f-08/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-09 | Aplicação na prática | `/formacao/f-09/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |
| F-10 | Síntese de desenvolvimento | `/formacao/f-10/` | 2. Funcional no protótipo | Visual anterior (shell da Coordenação) | `institutional` (formação) | F-01 a F-09 | - |
| F-11 | Gestão da formação MIL | `/formacao/f-11/` | 2. Funcional no protótipo | Visual anterior (shell da Coordenação) | `institutional` (formação) | C-04, D (menu) | - |
| F-12 | Área do ministrante | `/formacao/f-12/` | 2. Funcional no protótipo | Visual anterior | `institutional` (registros de formação; restritos na D-04, decisão E1) | D-04 (só metadados) | - |

## Impacto da Governança Oficial v1.1 por tela

Classes de impacto: **A** textual · **B** apresentação · **C** funcional · **D** evolução do domínio · **E** dependência de backend. Nenhuma alteração foi feita.

| Tela | Decisões aprovadas que a afetam | Impacto | Achados |
| --- | --- | --- | --- |
| P-06 Pedir apoio | DI-03, DI-04, DI-05 (visibilidade "Em acompanhamento institucional") | A, B, C | PCD-01, PCD-05 |
| P-12 Orientações | DI-03 ("Orientação da Direção", situação, responsável pelo próximo passo, destinatário da resposta), DI-04 | A, B, C | PCD-01, PCD-05 |
| P-03 Ficha do aluno | DI-03 (origem das orientações) | A, B | |
| P-01, P-11 | DI-04 (sem pedido de resposta em pedido encerrado) | C | |
| P-19 Planejamento | DI-08 categoria E (mantida) | E | AUD-07 |
| C-01 Início | DI-02 (encaminhamentos sem confirmação), DI-09 | B, C | PCD-06, PCD-14 |
| C-02 Central | DI-02, DI-05 (marca de encaminhamento e de acompanhamento institucional) | B, C | |
| C-03 Detalhe do pedido | DI-01 (natureza e competência), DI-02 (bloco do encaminhamento, confirmação, providências), DI-03, DI-04, DI-05 (encaminhar à Direção) | B, C, D | PCD-02, PCD-03 |
| C-05 Jornada | DI-02 (encaminhamentos da Jornada) | B | AUD-14 |
| C-07 Relatórios | DI-09 | A, B | PCD-06 |
| C-08 Nivelamento | DI-09 (Evolução) | A, B | PCD-06 |
| C-11 Singular | Participação plena da Direção; DI-08 C1 | B, E | |
| C-12 Recital | Política de exportações (pendente); DI-10 | C, E | PCD-09 |
| C-14 Trocas e substituições | DI-06 (solicitação de concessão), DI-07 (situação temporal da concessão) | C, D, E | PCD-04 |
| D-01 Visão | DI-05 (urgência × sensibilidade), DI-02 | A, B, C | PCD-11 |
| D-02 Situações sensíveis | DI-02, DI-03, DI-04, DI-05 | A, B, C, D | PCD-01, 02, 03, 05 |
| D-03 Acessos | DI-06, DI-07 | B, C, D, E | PCD-04, PCD-08, PCD-12 |
| D-04 Auditoria | DI-10 | C, D, E | PCD-16 |
| D-05 Configurações | Evolução futura; **não iniciar** | D, E | |
| S, A, T, F | DI-01 (autoria e natureza), DI-08 (C3, D) | B, E | |
