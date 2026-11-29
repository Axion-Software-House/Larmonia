# D-PD-20 · Etapa 4 · Dimensionamento do desenvolvimento (E1)

Data: 17/11/2026. **Estimativas para decisão; não são proposta comercial nem orçamento aprovado.** Base: contratos das 42 operações e plano de transição (Etapa 3), inventário de escritas (Etapa 2), código no marco `71796a1` (só leitura).

## 1. Premissas

| Premissa | Valor | Observação |
| --- | --- | --- |
| Valor-hora de referência | **R$ 110 a R$ 170** | Mistura de profissionais pleno e sênior, dentro das faixas de mercado de 2026 (pleno R$ 80 a 160/h; sênior R$ 130 a 260/h). [Agilize, atualizado em 06/11/2026](https://artigos.agilize.com.br/salario-dev-freelance-2026/). Faixa de mercado, não cotação |
| Horas por operação | Simples 8 a 12 h · média 14 a 22 h · complexa 28 a 44 h | Comando no servidor, regras portadas, versão, auditoria, ligação com a tela, testes da operação. Classificação pela regra de cada contrato, **não por tela** |
| Gestão técnica, documentação e revisão | 12% sobre desenvolvimento, adaptação visual e implantação | Coordenação, revisão de código, documentação exigida pelo modelo combinado |
| Contingência | 20% (nos cenários do E6) | Incertezas do Emusys, das decisões pendentes e dos atributos ainda não definidos |
| Produtividade | Profissionais experientes, sem presumir ganho extra por ferramentas de apoio | Ganhos de produtividade reduziriam as horas, mas não foram contados |
| Escopo | V1.0 conforme a classificação da Etapa 3 (A e B); POS-V1 à parte (seção 7) | Nada simplificado no núcleo pedagógico |

## 2. Componentes estruturais e de apoio
| Id | Fase | Módulo | Entregável | Escopo | Reaproveitamento | Complexidade | Esforço | Premissas | Dependências | Riscos | Evidência |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C00.1 | 0 | Transversal | Extração e testes das regras de domínio sem cobertura (28 operações) | V1.0 | Alto | Média | 84 a 140 h | 3 a 5 h por operação | Nenhuma | Regras implícitas nos componentes | Inventário E2; DV-09 |
| C00.2 | 0 | Transversal | Matriz de testes negativos de autorização e de inferência (RQ-29, RQ-30) | V1.0 | Médio | Alta | 24 a 40 h | Por função × operação × categoria | PS-06 C1 (competências) | Matriz incompleta | Requisitos de backend, seção 3, item 8 |
| C00.3 | 0 | Transversal | Especificação de testes de concorrência e idempotência | V1.0 | Alto | Baixa | 12 a 20 h | Padrão de versão esperada já existe | Nenhuma | Baixo | 36 operações com versão esperada |
| C00.4 | 0 | Transversal | Consolidação das quatro regras duplicadas (DV-04) | V1.0 | Alto | Média | 12 a 20 h | Uma regra por comando | Nenhuma | Divergência entre as duas versões | DV-04 |
| C00.5 | 0 | Transversal | Estratégia de regressão visual (telas Stitch) | V1.0 | Alto | Média | 16 a 24 h | Reaproveita a prática de comparação já usada | Nenhuma | Falsos positivos | Docs de incorporação Stitch |
| C00.6 | 0 | Transversal | Verificação dos contratos das 42 operações e critérios de aceite | V1.0 | Alto | Baixa | 12 a 20 h | Contratos do E2 da Etapa 3 | Nenhuma | Baixo | Etapa 3, E2 |
| C01.1 | 1 | Transversal | Conversão da exportação estática para aplicação com servidor; camada de chamadas | V1.0 | Alto | Média | 24 a 40 h | Mesmo projeto Next.js | Nenhuma | Rotas e caminho base | next.config.ts |
| C01.2 | 1 | Transversal | Persistência: modelo físico a partir do modelo lógico, migrações, transações (sem SQL agora) | V1.0 | Médio | Alta | 40 a 64 h | 38 entidades; VP-1 a VP-6 | D-PD-04, 08, 09, 19 (atributos) | Retrabalho se atributos mudarem | Etapa 3, E3 |
| C01.3a | 1 | M1 | Identidade AU-1: contas, ativação, bloqueio, encerramento, recuperação, sessões, revogação, histórico, segundo fator (Direção), e-mail transacional | V1.0 | Baixo | Alta | 64 a 104 h | Biblioteca madura de autenticação; sem desenvolver criptografia própria | VJ-14 (serviço de e-mail); decisão do segundo fator | Falha de segurança se mal configurada | RQ-02 a RQ-04 |
| C01.3b | 1 | M1 | Identidade AU-2: integração com provedor, ciclo de vida local das contas, revogação, segundo fator do provedor | V1.0 | Baixo | Média | 32 a 52 h | Provedor gerenciado | VJ-07, VJ-14 | Dependência do provedor | RQ-02 a RQ-04 |
| C01.4a | 1 | M1 | Gestão de contas LF-01B: procedimento administrativo seguro (comando técnico auditado, pedido registrado da Direção) | V1.0 | Baixo | Média | 16 a 28 h | Sem tela nova | Ratificação da Direção | Dependência de pessoa técnica para cada conta | LF-01 |
| C01.4b | 1 | M1 | Gestão de contas LF-01A: interface na D-03 (inclui referência Stitch) | V1.0 | Baixo | Média | 48 a 76 h | Tela nova no padrão Stitch | Ratificação da Direção; referência visual | Retrabalho visual | LF-01 |
| C01.5 | 1 | M1/M8 | Política de acesso: funções, competências, titularidade por período, concessões (seis estados), designações, impedimentos, categorias, finalidade, nega por padrão | V1.0 | Médio | Alta | 88 a 140 h | Política central única | PS-06 C1 e C2; D-PD-14 | Regras complexas; omissões | Etapa 3, E4 |
| C01.6 | 1 | Transversal | Auditoria transversal (sem conteúdo restrito), leitura de restritos (EN-33), proteção da trilha | V1.0 | Baixo | Média | 32 a 52 h | Evento por operação | VJ-05 (retenção) | Vazamento de restrito na trilha | DV-01; DV-02 |
| C01.7 | 1 | Transversal | Versionamento (VP-1 a VP-6), concorrência, idempotência, tempo do servidor e configurações indispensáveis | V1.0 | Alto | Média | 32 a 52 h | Padrões do protótipo | PDV-06 | Baixo | DV-03; DV-08 |
| C01.8 | 1 | Operação | Ambientes (testes, homologação, produção), segredos, publicação automatizada, monitoramento básico | V1.0 | Baixo | Média | 24 a 40 h | Infraestrutura IN-1 ou IN-2 | VJ-07, VJ-14 | Configuração incorreta | RQ-23; RA-14 |
| C01.9 | 1 | Operação | Cópias e recuperação: implantação da opção escolhida, roteiro e primeiro ensaio | V1.0 | Baixo | Média | 16 a 40 h | 16 h (RR-1) a 40 h (RR-3); RR-2 ≈ 28 h | Decisão de RPO e RTO | Ensaio revelar tempo maior | RQ-22 |
| C02.1 | 2 | M2 | Pessoas, Jornadas, profissionais e referências (leituras e serviços) | V1.0 | Alto | Média | 40 a 64 h | Regras de people.ts | D-PD-18; D-PD-04, 19 | Vínculos condicionados ao Emusys | people.ts; EN-01 a EN-05 |
| C02.2 | 2 | M13 | Conector Emusys A: estrutura básica com simulador baseado na documentação pública | V1.0 (dependência) | Baixo | Média | 40 a 64 h | Sem credenciais; simulador | Respostas do Emusys (ajustes) | Simulador diferente da API real | Etapa 3, E5 |
| C0R.2 | 2 | M2 | Leituras e projeções de M2 + adaptação das telas P-02, P-10, C-04, C-05, C-14 | V1.0 | Alto | Média | 24 a 40 h | Telas preservadas | Nenhuma | Regressão visual | Telas Stitch |
| C0R.3 | 3 | M3-M6 | Leituras e projeções de M3 a M6 + adaptação das telas | V1.0 | Alto | Média | 64 a 104 h | Telas preservadas | Nenhuma | Regressão visual | Telas Stitch |
| C0R.4 | 4 | M7-M10 | Leituras e projeções de M7 a M10, incluindo D-01 (visão institucional) e D-04 (auditoria) | V1.0 | Médio | Alta | 56 a 92 h | institutional-overview.ts (791 linhas) como especificação | Nenhuma | Agregações complexas | domain/institutional-overview.ts |
| C04.1 | 4 | M8 | Situações sensíveis S1 a S5, comunicação institucional, R5 (registro posterior, sem rebaixamento), comunicação neutra | V1.0 | Baixo | Alta | 64 a 104 h | Fluxo V2 e decisões do B3 | PS-06 C1 e C2; canais da R5; VJ-16 | Regras ainda não existentes no protótipo | B3; fluxo V2; R5 |
| C04.2 | 4 | M8 | Concessões e designações na D-03 (modelo D14-1, segregação) | V1.0 | Médio | Média | 24 a 40 h | Tela D-03 existente adaptada | PS-06 C2 | Retrabalho se a C2 mudar | D-PD-14 |
| C04.3 | 4 | M7 | Exportações conforme política (D-PD-15) | V1.0 (condicionada) | Médio | Média | 12 a 24 h | Exportação no servidor, auditada | D-PD-15; VJ-13 | Política mudar o escopo | ESC-62 |
| C0T.1 | 3 | M3 | Linha do tempo da Jornada (LT-1 ampliada: derivada de fontes persistentes, incluindo titularidade, experiências realizadas e marcos da Jornada) | V1.0 | Alto | Média | 24 a 40 h | P-13 já deriva de registros persistentes; acréscimo de fontes | Decisão LT | Lacunas de eventos significativos | timeline-view.tsx |
| C05.1 | 5 | M13 | Conector Emusys B: correspondência de identificadores | V1.0 (dependência) | Baixo | Média a alta | 24 a 64 h | Faixa conforme as respostas (perguntas 1 a 4) | Respostas do Emusys | Identificadores instáveis | Etapa 3, E5 |
| C05.2 | 5 | M13 | Conector Emusys C: sincronização, conciliação, divergências | V1.0 (dependência) | Baixo | Alta | 40 a 96 h | Faixa conforme histórico e consulta incremental (perguntas 5 a 8) | Respostas do Emusys | Volume de aulas | Etapa 3, E5 |
| C05.3 | 5 | M13 | Conector Emusys D: homologação com ambiente autorizado | V1.0 (dependência) | Baixo | Média | 24 a 56 h | Com ou sem ambiente de testes do fornecedor (pergunta 13) | Autorização; respostas | Sem ambiente de testes | Etapa 3, E5 |
| C05.4 | 5 | Transversal | Execução completa dos testes, ensaio de restauração cronometrado, apoio técnico à homologação institucional | V1.0 | Médio | Média | 40 a 64 h | H1 a H5 continuam institucionais | Decisões pendentes | Defeitos tardios | D-PD-17 |
| CV.1 | 1 | Interface | Referências visuais Stitch de S-02, S-03, S-05 a S-10 (8 telas) e confirmação de A01 a A03 | V1.0 | Médio | Baixa | 24 a 48 h | 3 a 5 h por tela; confirmação até 8 h | Aprovação da Direção | Rodadas de ajuste | Etapa 2, E7 |
| CV.2 | 3 | Interface | Implementação visual das telas S aprovadas | V1.0 | Médio | Baixa | 32 a 64 h | 4 a 8 h por tela | CV.1 | Retrabalho | Etapa 2, E7 |
| C05.5 | 5 | Operação | Implantação em produção: carga inicial, ativação do conector, acompanhamento da entrada em operação | V1.0 | Baixo | Média | 24 a 40 h | Depois das autorizações | Autorização de implantação | Problemas de primeira carga | Plano de transição |

Alternativas: C01.3a (AU-1) ou C01.3b (AU-2); C01.4a (LF-01A) ou C01.4b (LF-01B). Os totais usam, por padrão, AU-1 e LF-01B (seção 6).

## 3. Operações institucionais da V1.0 (37 operações; a ESC-61 é coberta pela auditoria transversal C01.6)

| Operação | Módulo | Fase | Tela | Ação | Complexidade | Esforço | Custo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ESC-01 | M3 | 3 | P-04 | Criar ou versionar registro de aula, com participação por aluno | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-02 | M3 | 3 | P-10 | Registrar aula como substituto | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-03 | M3 | 3 | P-05 | Nova versão do Momento Atual; versão anterior para o histórico; evento de atividade | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-04 | M3 | 3 | P-09 | Salvar ou reenviar versão do relatório semestral; evento | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-05 | M3 | 3 | C-07 (e caminho anterior em P-09) | Aprovar versão ou solicitar ajuste por bloco | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-06 | M3 | 3 | C-07 | Registrar entrega do relatório à família (falha registrada como falha) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-07 | M4 | 3 | P-08 | Revisar mapa de nivelamento por critério; evento | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-08 | M3 | 3 | P-16 | Criar ou editar observação MISA; evento | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-09 | M3 | 3 | P-19 | Salvar planejamento da aula (privado do professor) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-10 | M5 | 3 | P-06 | Criar pedido de apoio | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-11 | M5 | 3 | P-06 | Responder, complementar ou atualizar pedido | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-13 | M5 | 3 | P-03 | Registrar leitura de orientação | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-14 | M7 | 4 | P-07 | Indicar experiência musical ou Recital | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-15 | M7 | 4 | P-01, P-07 | Registrar disponibilidade do professor para oferta | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-16 | M7 | 4 | P-07, C-12 | Registrar ou alterar apresentação no Recital (edição, repertório) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-17 | M7 | 4 | C-12 | Registrar realização da apresentação; evento | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-18 | M9 | 4 | P-14 | Informar inconsistência cadastral | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-23 | M5 | 3 | C-03 | Conduzir pedido: orientar, solicitar complemento, manter, encerrar, cancelar, reabrir; entradas internas C1; origem do ato | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-25 | M5 | 3 | C-08 | Orientar sobre leitura de nivelamento (finalidade escolhida) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-26 | M4 | 3 | C-06 | Abrir ciclo pedagógico e criar tarefas por Jornada elegível | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-27 | M4 | 3 | C-06 | Atualizar prazo, encerrar ou reabrir ciclo | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-28 | M4 | 3 | C-06, C-08 | Validar ou devolver tarefa ou leitura de nivelamento (com dimensão) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-29 | M4 | 3 | C-08 | Validar ou devolver exceção "Não aplicável" | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-30 | M7 | 4 | C-09, C-12 | Decidir indicação: aprovar, aguardar vaga, não indicar agora, confirmar, cancelar | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-31 | M7 | 4 | C-13 | Criar oferta (Encontro ou Sessão Musical) com condição de acesso | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-32 | M7 | 4 | C-13 | Alterar situação, vagas, data ou horário da oferta | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-33 | M7 | 4 | C-13 | Registrar presença do participante na oferta | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-34 | M9 | 4 | C-10 | Encaminhar, conferir, encerrar ou reabrir inconsistência | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-35 | M6 | 3 | C-11 | Abrir, manter, ajustar, encerrar ou reabrir acompanhamento Singular (campos C1 e compartilhados) | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-36 | M2 | 2 | C-14 | Registrar substituição temporária ou troca definitiva de professor | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-37 | M5 | 3 | C-05 (Jornada completa) | Publicar orientação geral (por etapa, Jornada ou grupo) | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-38 | M10 | 4 | C-01 | Criar ou editar publicação institucional no mural | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-39 | M8 | 4 | C-01, C-03 | Confirmar recebimento, registrar providência, concluir ou devolver encaminhamento | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |
| ESC-40 | M8 | 4 | D-02 | Reenviar ou encerrar encaminhamento com justificativa | Simples | 8 a 12 h | R$ 880 a R$ 2.040 |
| ESC-41 | M8 | 4 | D-02 | Registrar decisão institucional versionada (fundamentação C2; decisão compartilhável); criar ou ajustar encaminhamento; orientar | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-42 | M8 | 4 | D-03 | Registrar concessão extraordinária (modelo provisório `access:<nome>`) | Complexa | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| ESC-60 | M3 | 3 | Várias | Acrescentar evento de atividade à linha do tempo | Média | 14 a 22 h | R$ 1.540 a R$ 3.740 |

Distribuição: 7 simples, 20 médias, 10 complexas. Total das operações: 616 a 964 h.

## 4. Esforço por módulo ou área (referência: AU-1, LF-01B, RR-2)

| Módulo ou área | Esforço | Custo |
| --- | --- | --- |
| M1 | 80 a 132 h | R$ 8.800 a R$ 22.440 |
| M2 | 92 a 148 h | R$ 10.120 a R$ 25.160 |
| M3 | 164 a 260 h | R$ 18.040 a R$ 44.200 |
| M3-M6 | 64 a 104 h | R$ 7.040 a R$ 17.680 |
| M4 | 98 a 154 h | R$ 10.780 a R$ 26.180 |
| M5 | 106 a 166 h | R$ 11.660 a R$ 28.220 |
| M6 | 28 a 44 h | R$ 3.080 a R$ 7.480 |
| M7 | 120 a 192 h | R$ 13.200 a R$ 32.640 |
| M7-M10 | 56 a 92 h | R$ 6.160 a R$ 15.640 |
| M8 | 166 a 266 h | R$ 18.260 a R$ 45.220 |
| M9 | 22 a 34 h | R$ 2.420 a R$ 5.780 |
| M10 | 8 a 12 h | R$ 880 a R$ 2.040 |
| M13 | 128 a 280 h | R$ 14.080 a R$ 47.600 |
| M1/M8 | 88 a 140 h | R$ 9.680 a R$ 23.800 |
| Operação | 72 a 112 h | R$ 7.920 a R$ 19.040 |
| Interface | 56 a 112 h | R$ 6.160 a R$ 19.040 |
| Transversal | 328 a 536 h | R$ 36.080 a R$ 91.120 |

## 5. Esforço por fase (referência: AU-1, LF-01B, RR-2; com 12% de gestão)

| Fase | Escopo | Horas (com gestão) | Faixa de custo | Profissionais | Critério de conclusão | Riscos | Condições para iniciar | Execução paralela |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Preparação: testes das 28 operações, matriz de testes negativos, concorrência, consolidação das duplicadas, regressão visual, contratos | 179 a 296 h | R$ 19.690 a R$ 50.320 | Desenvolvedor sênior; analista de testes | Testes escritos e revisados como especificação | Regras implícitas | Autorização de implementação | Sim, com a CV.1 (referências visuais) |
| 1 | Fundações: servidor, persistência, identidade, gestão de contas, política de acesso, auditoria, versões, ambientes, monitoramento, cópias, referências visuais S | 412 a 672 h | R$ 45.320 a R$ 114.240 | Desenvolvedor sênior; desenvolvedor pleno; apoio de infraestrutura; designer (Stitch) | Testes negativos passando; trilha sem restrito; primeiro ensaio de restauração | Política de acesso subdimensionada | Fase 0; VJ-07 e VJ-14 (infraestrutura); PS-06 C1 | Parcial (visual em paralelo) |
| 2 | Pessoas e Jornadas: M2, titularidade (ESC-36), conector A com simulador | 148 a 237 h | R$ 16.280 a R$ 40.290 | Desenvolvedor sênior; desenvolvedor pleno | Titularidade por período testada; conciliação simulada | Vínculos externos | Fase 1; D-PD-18; D-PD-04, 19 | Sim, com a preparação da fase 3 |
| 3 | Núcleo pedagógico: M3 a M6, linha do tempo, telas S | 551 a 887 h | R$ 60.610 a R$ 150.790 | Desenvolvedores; analista de testes | As 28 regras cobertas; sem regressão visual | Volume de regras | Fase 2 | Sim, com a fase 5a se o Emusys responder |
| 4 | Experiências e governança: M7 a M10, situações sensíveis e R5, concessões e designações, exportações, D-01 e D-04 | 417 a 668 h | R$ 45.870 a R$ 113.560 | Desenvolvedores; analista de testes | Testes de inferência e de impedimento passando | Regras novas do B3 sem protótipo | Fase 3; D-PD-15; PDV-03; canais da R5; PS-06 C2 | Parcial |
| 5 | Integração e homologação técnica: conector B, C e D; testes completos; ensaio cronometrado; implantação | 170 a 358 h | R$ 18.700 a R$ 60.860 | Desenvolvedor sênior; apoio de infraestrutura | Critérios técnicos atendidos; H1 a H5 continuam institucionais | Dependência do fornecedor | Respostas do Emusys; autorizações | 5a em paralelo à fase 3 |
| **Total** | | **1877 a 3118 h** | **R$ 206.470 a R$ 530.060** | | | | | |

**Prazo indicativo [Inferência]:** com dois profissionais em tempo integral (cerca de 300 h por mês somadas), de 6 a 10 meses; com um profissional, de 12 a 20 meses. **Testes técnicos não são homologação institucional:** os marcos H1 a H5 continuam dependentes da Direção.

## 6. Totais por natureza (referência: AU-1, LF-01B, RR-2)

| Natureza | Horas | Custo |
| --- | --- | --- |
| Desenvolvimento (inclui fase 0, testes e documentação técnica) | 1548 a 2560 h | R$ 170.280 a R$ 435.200 |
| Gestão técnica e documentação (12%) | 201 a 334 h | R$ 22.110 a R$ 56.780 |
| Adaptação visual (telas S) | 56 a 112 h | R$ 6.160 a R$ 19.040 |
| Implantação (ambientes, cópias, entrada em produção) | 72 a 112 h | R$ 7.920 a R$ 19.040 |
| **Total sem contingência** | **1877 a 3118 h** | **R$ 206.470 a R$ 530.060** |

**Sensibilidade ao valor-hora** (total sem contingência): a R$ 80/h, R$ 150.160 a R$ 249.440; a R$ 260/h, R$ 488.020 a R$ 810.680.

**Reaproveitamento:** telas Stitch, componentes, regras de `src/domain`, testes existentes e o contrato de versão esperada. Sem esse reaproveitamento, o esforço seria bem maior. As horas acima já o consideram (coluna "Reaproveitamento").

## 7. Custos POS-V1 (fora do orçamento obrigatório da V1.0)

| Item | Esforço estimado | Custo | Observação |
| --- | --- | --- | --- |
| M11 Formação MIL (F, 11 formulários, evidências, anexos) | 120 a 200 h | R$ 13.200 a R$ 34.000 | PDV-04 pendente; anexos dependem da VJ-15 |
| Telas T-01 a T-04 (os serviços já estão na V1.0) | 40 a 64 h | R$ 4.400 a R$ 10.880 | |
| S-11 Suporte técnico | 24 a 40 h | R$ 2.640 a R$ 6.800 | Pode existir fora do Portal |
| A-01 Atendimento | 16 a 28 h | R$ 1.760 a R$ 4.760 | Função fora da V1.0 |
| Interface D-05 (os valores já estão na V1.0) | 16 a 28 h | R$ 1.760 a R$ 4.760 | PDV-06 |
