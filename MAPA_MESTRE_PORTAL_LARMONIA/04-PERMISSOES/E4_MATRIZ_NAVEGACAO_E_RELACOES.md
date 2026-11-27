# MMA-01 · E4 · Matriz de navegação e relações

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

121 relações origem → destino: 70 documentadas no mapa de rotas do Professor (TR01) e 51 extraídas de links do protótipo nas telas C, D e S (arquivo e linha). Para as telas C, D e S não há documento de navegação equivalente ao TR01: as ligações indicam navegação existente no protótipo, não regra funcional. Versão filtrável no mapa interativo (Navegação e relações) e em `E4_MATRIZ_NAVEGACAO.csv`.

## 1. Relações entre telas

| Origem | Nome | Destino | Nome | Ação | Tipo | Fundamento |
| --- | --- | --- | --- | --- | --- | --- |
| P-01 | Início | P-03 | Ficha do aluno | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| P-01 | Início | P-04 | Registrar aula | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| P-01 | Início | P-10 | Aula de substituição | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| P-01 | Início | P-11 | Pendências | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| P-01 | Início | P-12 | Orientações | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| P-01 | Início | P-18 | Agenda | Saída documentada: Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | Documentada | TR01; TR01 |
| S-01 | Acesso ao Portal | P-01 | Início | Entrada documentada: Login (S-01), menu | Documentada | TR01 |
| P-02 | Meus alunos | P-03 | Ficha do aluno | Saída documentada: P-03 (Jornada), P-14, P-18 | Documentada | TR01; TR01 |
| P-02 | Meus alunos | P-14 | Informar inconsistência | Saída documentada: P-03 (Jornada), P-14, P-18 | Documentada | TR01; TR01 |
| P-02 | Meus alunos | P-18 | Agenda | Saída documentada: P-03 (Jornada), P-14, P-18 | Documentada | TR01 |
| P-01 | Início | P-02 | Meus alunos | Entrada documentada: Menu, P-01 | Documentada | TR01 |
| P-03 | Ficha do aluno | P-04 | Registrar aula | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-05 | Revisar Momento Atual | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-06 | Pedir apoio | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-07 | Indicar uma experiência | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-08 | Nivelamento MIL | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-16 | Evolução individual · Iniciação Musical | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-09 | Relatório semestral | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-13 | Histórico do aluno | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-14 | Informar inconsistência | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-19 | Planejar aula | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01; TR01 |
| P-03 | Ficha do aluno | P-17 | Orientação pedagógica integrada | Saída documentada: P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | Documentada | TR01 |
| P-04 | Registrar aula | P-03 | Ficha do aluno | Saída documentada: P-03, P-06 (pedir apoio), versões | Documentada | TR01 |
| P-04 | Registrar aula | P-06 | Pedir apoio | Saída documentada: P-03, P-06 (pedir apoio), versões | Documentada | TR01; TR01 |
| P-18 | Agenda | P-04 | Registrar aula | Entrada documentada: P-03, P-18, P-11, P-01 | Documentada | TR01; TR01 |
| P-11 | Pendências | P-04 | Registrar aula | Entrada documentada: P-03, P-18, P-11, P-01 | Documentada | TR01 |
| P-05 | Revisar Momento Atual | P-03 | Ficha do aluno | Saída documentada: P-03; versões | Documentada | TR01 |
| P-11 | Pendências | P-05 | Revisar Momento Atual | Entrada documentada: P-03, P-11, P-19 | Documentada | TR01 |
| P-19 | Planejar aula | P-05 | Revisar Momento Atual | Entrada documentada: P-03, P-11, P-19 | Documentada | TR01; TR01 |
| P-06 | Pedir apoio | P-03 | Ficha do aluno | Saída documentada: P-03, P-12; acompanhamento do mesmo pedido | Documentada | TR01 |
| P-06 | Pedir apoio | P-12 | Orientações | Saída documentada: P-03, P-12; acompanhamento do mesmo pedido | Documentada | TR01 |
| P-12 | Orientações | P-06 | Pedir apoio | Entrada documentada: P-03, P-04, P-12, P-11 | Documentada | TR01; TR01 |
| P-11 | Pendências | P-06 | Pedir apoio | Entrada documentada: P-03, P-04, P-12, P-11 | Documentada | TR01 |
| P-07 | Indicar uma experiência | P-03 | Ficha do aluno | Saída documentada: P-03; ofertas da Coordenação | Documentada | TR01 |
| P-11 | Pendências | P-07 | Indicar uma experiência | Entrada documentada: P-03, P-11 | Documentada | TR01 |
| P-08 | Nivelamento MIL | P-03 | Ficha do aluno | Saída documentada: P-03; versões. Para IM1/2/3, mostra a Evolução antiga embutida (congelada) | Documentada | TR01 |
| P-11 | Pendências | P-08 | Nivelamento MIL | Entrada documentada: P-03, P-11 | Documentada | TR01 |
| P-09 | Relatório semestral | P-03 | Ficha do aluno | Saída documentada: P-03; devolução por bloco | Documentada | TR01 |
| P-11 | Pendências | P-09 | Relatório semestral | Entrada documentada: P-03, P-11 | Documentada | TR01 |
| P-10 | Aula de substituição | P-18 | Agenda | Saída documentada: P-18 ("Voltar para a Agenda"), P-03 | Documentada | TR01 |
| P-10 | Aula de substituição | P-03 | Ficha do aluno | Saída documentada: P-18 ("Voltar para a Agenda"), P-03 | Documentada | TR01 |
| P-18 | Agenda | P-10 | Aula de substituição | Entrada documentada: P-18 (ocorrência), P-01, P-11 | Documentada | TR01; TR01 |
| P-11 | Pendências | P-10 | Aula de substituição | Entrada documentada: P-18 (ocorrência), P-01, P-11 | Documentada | TR01 |
| P-18 | Agenda | P-11 | Pendências | Entrada documentada: Menu, P-01, P-18, P-15 (rascunhos) | Documentada | TR01; TR01 |
| P-15 | Perfil e suporte | P-11 | Pendências | Entrada documentada: Menu, P-01, P-18, P-15 (rascunhos) | Documentada | TR01; TR01 |
| P-12 | Orientações | P-03 | Ficha do aluno | Saída documentada: P-06 (mesmo caso), P-03; resposta pelo fluxo da P-06 | Documentada | TR01 |
| P-11 | Pendências | P-12 | Orientações | Entrada documentada: Menu, P-01, P-11, P-13 | Documentada | TR01 |
| P-13 | Histórico do aluno | P-12 | Orientações | Entrada documentada: Menu, P-01, P-11, P-13 | Documentada | TR01; TR01 |
| P-13 | Histórico do aluno | P-04 | Registrar aula | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-10 | Aula de substituição | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-05 | Revisar Momento Atual | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-06 | Pedir apoio | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-07 | Indicar uma experiência | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-08 | Nivelamento MIL | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-09 | Relatório semestral | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-13 | Histórico do aluno | P-16 | Evolução individual · Iniciação Musical | Saída documentada: P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | Documentada | TR01 |
| P-14 | Informar inconsistência | P-03 | Ficha do aluno | Saída documentada: P-03; acompanhamento (C-10 / A-01) | Documentada | TR01 |
| P-14 | Informar inconsistência | C-10 | Inconsistências | Saída documentada: P-03; acompanhamento (C-10 / A-01) | Documentada | TR01 |
| P-14 | Informar inconsistência | A-01 | Fila do Atendimento | Saída documentada: P-03; acompanhamento (C-10 / A-01) | Documentada | TR01 |
| P-15 | Perfil e suporte | P-14 | Informar inconsistência | Entrada documentada: P-03, P-02, P-15 | Documentada | TR01 |
| P-15 | Perfil e suporte | P-02 | Meus alunos | Saída documentada: P-02, P-11 (rascunhos), S-01 (encerrar sessão); chamados técnicos | Documentada | TR01 |
| P-15 | Perfil e suporte | S-01 | Acesso ao Portal | Saída documentada: P-02, P-11 (rascunhos), S-01 (encerrar sessão); chamados técnicos | Documentada | TR01 |
| P-16 | Evolução individual · Iniciação Musical | P-03 | Ficha do aluno | Saída documentada: P-03 | Documentada | TR01 |
| P-17 | Orientação pedagógica integrada | P-03 | Ficha do aluno | Saída documentada: P-03 `?secao=orientacoes#orientacoes-pedagogicas` | Documentada | TR01 |
| P-18 | Agenda | P-03 | Ficha do aluno | Saída documentada: P-03, P-04, P-10, P-19, P-11 (voltando com dia e posição) | Documentada | TR01 |
| P-18 | Agenda | P-19 | Planejar aula | Saída documentada: P-03, P-04, P-10, P-19, P-11 (voltando com dia e posição) | Documentada | TR01; TR01 |
| P-19 | Planejar aula | P-03 | Ficha do aluno | Saída documentada: P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18 | Documentada | TR01 |
| P-19 | Planejar aula | P-04 | Registrar aula | Saída documentada: P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18 | Documentada | TR01 |
| P-19 | Planejar aula | P-10 | Aula de substituição | Saída documentada: P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18 | Documentada | TR01 |
| P-19 | Planejar aula | P-18 | Agenda | Saída documentada: P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18 | Documentada | TR01 |
| C-01 | Visão geral | C-03 | Detalhe da situação | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:132; codigo/src/features/coordenacao/home-view.tsx:156; codigo/src/features/coordenacao/home-view.tsx:241 |
| C-01 | Visão geral | C-07 | Revisão de relatórios | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:179; codigo/src/features/coordenacao/home-view.tsx:743 |
| C-01 | Visão geral | C-11 | Núcleo Singular | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:200 |
| C-01 | Visão geral | C-10 | Inconsistências | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:223 |
| C-01 | Visão geral | C-02 | Central de acompanhamento | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:603 |
| C-01 | Visão geral | C-08 | Acompanhamento de nivelamentos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:792 |
| C-01 | Visão geral | C-12 | Recital Larmonia | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/home-view.tsx:829 |
| C-02 | Central de acompanhamento | C-03 | Detalhe da situação | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/overview.tsx:470 |
| C-03 | Detalhe da situação | C-02 | Central de acompanhamento | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/support-detail.tsx:216; codigo/src/features/coordenacao/support-detail.tsx:240 |
| C-03 | Detalhe da situação | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/support-detail.tsx:397 |
| C-03 | Detalhe da situação | C-11 | Núcleo Singular | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/support-detail.tsx:401 |
| C-04 | Professores | C-03 | Detalhe da situação | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/teachers-view.tsx:408 |
| C-04 | Professores | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/teachers-view.tsx:467 |
| C-04 | Professores | C-14 | Trocas e substituições | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/teachers-view.tsx:527 |
| C-04 | Professores | F-10 | Síntese de desenvolvimento | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/teachers-view.tsx:554 |
| C-05 | Alunos | C-10 | Inconsistências | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/students-view.tsx:281; codigo/src/features/coordenacao/students-view.tsx:388 |
| C-05 | Alunos | C-08 | Acompanhamento de nivelamentos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/students-view.tsx:497 |
| C-05 | Alunos | C-04 | Professores | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/students-view.tsx:507 |
| C-06 | Ciclos pedagógicos | C-08 | Acompanhamento de nivelamentos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/cycles-view.tsx:519 |
| C-06 | Ciclos pedagógicos | C-07 | Revisão de relatórios | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/cycles-view.tsx:531 |
| C-07 | Revisão de relatórios | C-06 | Ciclos pedagógicos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/reports-view.tsx:223 |
| C-07 | Revisão de relatórios | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/reports-view.tsx:499 |
| C-08 | Acompanhamento de nivelamentos | C-06 | Ciclos pedagógicos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/levelings-view.tsx:319; codigo/src/features/coordenacao/levelings-view.tsx:700 |
| C-08 | Acompanhamento de nivelamentos | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/levelings-view.tsx:636 |
| C-09 | Experiências musicais | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/experiences-view.tsx:485 |
| C-09 | Experiências musicais | C-12 | Recital Larmonia | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/experiences-view.tsx:607 |
| C-10 | Inconsistências | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/inconsistencies-view.tsx:649 |
| C-10 | Inconsistências | C-04 | Professores | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/inconsistencies-view.tsx:659 |
| C-10 | Inconsistências | C-14 | Trocas e substituições | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/inconsistencies-view.tsx:666 |
| C-10 | Inconsistências | A-01 | Fila do Atendimento | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/inconsistencies-view.tsx:675 |
| C-11 | Núcleo Singular | C-03 | Detalhe da situação | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/singular-view.tsx:621 |
| C-11 | Núcleo Singular | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/singular-view.tsx:645 |
| C-11 | Núcleo Singular | C-14 | Trocas e substituições | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/singular-view.tsx:652 |
| C-12 | Recital Larmonia | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/recital-view.tsx:916 |
| C-12 | Recital Larmonia | C-09 | Experiências musicais | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/recital-view.tsx:920 |
| C-13 | Encontros e Sessões | C-09 | Experiências musicais | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/encounters-view.tsx:500; codigo/src/features/coordenacao/encounters-view.tsx:772; codigo/src/features/coordenacao/encounters-view.tsx:839 |
| C-14 | Trocas e substituições | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/coordenacao/transitions-view.tsx:799 |
| D-01 | Visão institucional | C-06 | Ciclos pedagógicos | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:417 |
| D-01 | Visão institucional | C-02 | Central de acompanhamento | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:471 |
| D-01 | Visão institucional | C-11 | Núcleo Singular | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:475 |
| D-01 | Visão institucional | C-12 | Recital Larmonia | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:515 |
| D-01 | Visão institucional | C-13 | Encontros e Sessões | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:550 |
| D-01 | Visão institucional | C-01 | Visão geral | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-home.tsx:569 |
| D-02 | Situações sensíveis | C-03 | Detalhe da situação | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-sensitive.tsx:639 |
| D-02 | Situações sensíveis | C-11 | Núcleo Singular | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-sensitive.tsx:658 |
| D-02 | Situações sensíveis | C-14 | Trocas e substituições | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-sensitive.tsx:677 |
| D-03 | Governança de acessos | C-14 | Trocas e substituições | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-access.tsx:492; codigo/src/features/institutional/direction-access.tsx:590 |
| D-03 | Governança de acessos | D-04 | Auditoria | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-access.tsx:689 |
| D-04 | Auditoria | C-05 | Alunos | Link no protótipo | Link no código do protótipo | codigo/src/features/institutional/direction-audit.tsx:599 |
| S-01 | Acesso ao Portal | S-04 | Recuperar acesso | Link no protótipo | Link no código do protótipo | codigo/src/features/access/access.tsx:258 |
| S-04 | Recuperar acesso | S-01 | Acesso ao Portal | Link no protótipo | Link no código do protótipo | codigo/src/features/access/access.tsx:549 |

## 2. Relações entre fluxos e telas

| Fluxo | Telas na ordem dos passos |
| --- | --- |
| FX-01 Jornada Musical | (sem tela) → (sem tela) → (sem tela) → P-02 → P-03 → C-05 → P-13 → D-01 |
| FX-02 Registro pedagógico da aula | (sem tela) → P-18 → P-19 → P-04 → P-10 → P-05 → P-13 → C-05 |
| FX-03 Pedido de apoio | P-06 → C-02 → C-03 → C-03 → D-02 → P-12 → (sem tela) → D-01 |
| FX-04 Nivelamento e MISA | C-06 → P-08 → C-08 → C-08 → P-13 → P-16 → C-08 → C-06 |
| FX-05 Relatório semestral | C-06 → P-09 → C-07 → C-07 → P-09 → C-07 |
| FX-06 Núcleo Singular | C-11 → C-11 → C-11 → C-11 → C-11 → C-11 → C-14 → P-04 → C-11 |
| FX-07 Experiências musicais (indicações) | P-07 → C-09 → C-09 → P-07 → C-09 |
| FX-08 Recital Larmonia | C-12 → P-07 → C-12 → C-12 → C-12 → C-12 → C-12 → C-12 |
| FX-09 Encontros e Sessões Musicais | C-13 → C-13 → C-13 → P-07 → C-13 → C-13 → P-07 → C-13 → C-13 |
| FX-10 Ocorrências e situações sensíveis | D-02 → D-02 → D-02 → C-03 → D-02 → D-02 |
| FX-11 Governança de acessos | (sem tela) → (sem tela) → (sem tela) → D-03 → D-03 → D-04 → (sem tela) |
| FX-12 Integração Emusys (somente leitura) | (sem tela) → (sem tela) → (sem tela) → (sem tela) → C-10 → P-14 → C-10 → C-14 |

## 3. Relações entre telas, contratos e operações

| Tela | Contratos | Operações do protótipo | Operações propostas |
| --- | --- | --- | --- |
| P-01 | Nenhum | ESC-15 | Nenhuma |
| P-02 | Nenhum | Nenhuma | Nenhuma |
| P-03 | Nenhum | ESC-13 | Nenhuma |
| P-04 | CT-09 | ESC-01 | Nenhuma |
| P-05 | Nenhum | ESC-03 | Nenhuma |
| P-06 | Nenhum | ESC-10, ESC-11, ESC-12 | Nenhuma |
| P-07 | CT-03, CT-05, CT-17 | ESC-14, ESC-15, ESC-16 | ESC-63, ESC-76 |
| P-08 | CT-13 | ESC-07 | Nenhuma |
| P-09 | CT-19 | ESC-04, ESC-05 | ESC-77, ESC-78 |
| P-10 | Nenhum | ESC-02 | Nenhuma |
| P-11 | Nenhum | Nenhuma | Nenhuma |
| P-12 | Nenhum | Nenhuma | Nenhuma |
| P-13 | CT-12 | ESC-57 | Nenhuma |
| P-14 | Nenhum | ESC-18 | Nenhuma |
| P-15 | Nenhum | ESC-19, ESC-20, ESC-21 | Nenhuma |
| P-16 | CT-13 | ESC-08 | Nenhuma |
| C-01 | Nenhum | ESC-38, ESC-39, ESC-61 | Nenhuma |
| C-02 | CT-06 | Nenhuma | ESC-64 |
| C-03 | CT-06, CT-07 | ESC-23, ESC-24, ESC-39 | ESC-64, ESC-65, ESC-66 |
| C-04 | Nenhum | Nenhuma | Nenhuma |
| C-05 | Nenhum | ESC-37 | Nenhuma |
| C-06 | Nenhum | ESC-26, ESC-27, ESC-28 | Nenhuma |
| C-07 | CT-19 | ESC-05, ESC-06, ESC-58 | ESC-77, ESC-78 |
| C-08 | CT-12 | ESC-25, ESC-28, ESC-29 | Nenhuma |
| C-09 | CT-01 | ESC-30 | Nenhuma |
| C-10 | INT-01 | ESC-34 | Nenhuma |
| C-11 | CT-09, CT-20 | ESC-35 | ESC-79, ESC-80, ESC-81 |
| C-12 | CT-01, CT-11 | ESC-16, ESC-17, ESC-30, ESC-62 | ESC-70, ESC-71, ESC-72 |
| C-13 | CT-02, CT-04, CT-05, CT-16, CT-17 | ESC-31, ESC-32, ESC-33 | ESC-63, ESC-75, ESC-76 |
| C-14 | CT-10 | ESC-36 | Nenhuma |
| D-01 | Nenhum | Nenhuma | Nenhuma |
| D-02 | CT-07, CT-14, CT-15, CT-21 | ESC-40, ESC-41, ESC-61 | ESC-65, ESC-66, ESC-73, ESC-74, ESC-82, ESC-83, ESC-84 |
| D-03 | CT-15, PROC-01, CT-21 | ESC-42, ESC-61 | ESC-74, ESC-82, ESC-83, ESC-84 |
| D-04 | Nenhum | Nenhuma | Nenhuma |
| S-01 | Nenhum | Nenhuma | Nenhuma |
| S-02 | Nenhum | ESC-50 | Nenhuma |
| S-03 | Nenhum | Nenhuma | Nenhuma |
| S-04 | Nenhum | ESC-51, ESC-61 | Nenhuma |
| S-05 | Nenhum | Nenhuma | Nenhuma |
| S-06 | Nenhum | Nenhuma | Nenhuma |
| S-07 | Nenhum | Nenhuma | Nenhuma |
| S-08 | Nenhum | Nenhuma | Nenhuma |
| S-09 | Nenhum | Nenhuma | Nenhuma |
| S-10 | Nenhum | Nenhuma | Nenhuma |
| P-18 | Nenhum | ESC-53, ESC-57 | Nenhuma |
| P-19 | Nenhum | ESC-09 | Nenhuma |

## 4. Áreas mais interligadas

Soma de relações de navegação, contratos, operações, linhas da matriz de permissões e passos de fluxo por tela.

| Tela | Nome | Ligações |
| --- | --- | --- |
| D-02 | Situações sensíveis | 29 |
| P-03 | Ficha do aluno | 28 |
| C-13 | Encontros e Sessões | 25 |
| C-11 | Núcleo Singular | 24 |
| C-12 | Recital Larmonia | 24 |
| C-03 | Detalhe da situação | 23 |
| P-07 | Indicar uma experiência | 21 |
| C-05 | Alunos | 17 |
| P-13 | Histórico do aluno | 16 |
| D-03 | Governança de acessos | 16 |
