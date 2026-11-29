# Adendo à Governança Oficial v1.1 · referências oficiais e interpretação da MIL

Data: 11/11/2026. Fundamento: `DECISOES_INSTITUCIONAIS_MIL_APROVADAS_2026-11-11.md` (MIL-01 a MIL-12).

## 1. Natureza deste adendo

- A **Governança Oficial v1.1 permanece vigente e preservada sem alteração** em `governanca-oficial-v1.1/`. Isso inclui:
  - a fonte normativa;
  - as matrizes;
  - o Guia Funcional atualizado;
  - os requisitos de backend.
- Este adendo **acrescenta interpretações aprovadas**. Não modifica permissões, competências nem categorias de informação.
- Em caso de dúvida, lê-se a v1.1 em conjunto com este adendo. Nenhuma das duas reescreve a outra.

## 2. Planejamento privado e continuidade pedagógica (MIL-10)

| Regra da v1.1 | Interpretação aprovada |
| --- | --- |
| DI-08, categoria E: planejamento privado do professor, sem acesso da Coordenação nem da Direção | **Mantida.** A P-19 continua destinada ao planejamento privado. A Coordenação e a Direção não têm acesso automático ao conteúdo integral |
| Continuidade pedagógica nas substituições e trocas (DI-06) | A continuidade é garantida por registros de aula, Momento Atual, mapas, relatórios, orientações, informações de continuidade e registros compartilháveis do Núcleo Singular. Esses meios atendem ao que a MIL pede na mudança de professor (Parte 3, 15.13: foco atual, aspectos consolidados, apoios, repertórios, formas de participação, pontos de atenção) |
| Referência da MIL ao planejamento como instrumento de continuidade (Parte 3, 11.1) | Atendida pelos meios acima, sem abrir o planejamento privado |

## 3. Núcleo Singular e planejamento compartilhado (MIL-10)

| Ponto | Interpretação aprovada |
| --- | --- |
| "Planejamento compartilhado" no Nível 2 (MIL Parte 3, 14.13) e "acompanhamento [...] no planejamento das aulas" (MIL Parte 2, 10.3) | Acontece por meio das **discussões, decisões e registros pedagógicos compartilháveis do Singular** (C-11 e seus registros). **Não exige acesso ao planejamento individual privado** |
| Participação plena da Direção no Singular (v1.1) | **Preservada sem alteração** |
| Decisão colaborativa da MIL (titular, professor do Singular e coordenação) | Preservada. A participação da Direção soma-se a ela. Seu registro explícito nas decisões colaborativas é pendência futura (EF-05), sem autorização de desenvolvimento |

## 4. Relatórios (MIL-11)

| Ponto | Regra aprovada |
| --- | --- |
| Periodicidade | Semestral, como definição institucional que complementa os "relatórios periódicos" da MIL |
| Destinatário | Para alunos adultos e da terceira idade, a comunicação sobre a Jornada é dirigida prioritariamente ao próprio aluno. A comunicação com familiares observa o contexto e as autorizações pertinentes |
| Portal | Implementação inalterada; ajustes de linguagem como pendência (EF-07) |

## 5. Referências pedagógicas para o desenvolvimento futuro

| Tema | Regra aprovada | Efeito no Portal atual |
| --- | --- | --- |
| Nomenclatura dos níveis (MIL-04) | Iniciante, Iniciante 2, Intermediário, Intermediário 2, Avançado. "Em consolidação" só como explicação pedagógica | Nenhum: o Portal não exibe esses nomes |
| Base Musical (MIL-06) | Mesmo nivelamento da Formação; matrizes dos instrumentos; o documento "Base Musical" é referência complementar | Nenhum: o Portal já segue esta regra |
| Canto (MIL-05) | Uma modalidade com duas matrizes oficiais, Infantil e Adulto | Matriz unificada mantida até análise de migração (EF-06) |
| Tom de Voz e Narrativa 2026 (MIL-07, MIL-08) | Orientam os textos e as mensagens futuras do Portal | Sem revisão automática de telas |
| Hierarquia (MIL-09) | Confirmada; matrizes de níveis subordinadas aos fundamentos da MIL | Nenhum |

## 6. Complemento ao Guia Funcional atualizado

O texto de `governanca-oficial-v1.1/GUIA_FUNCIONAL_ATUALIZADO.md` permanece como está. Os pontos abaixo **somam-se** a ele:

| Tela | Complemento |
| --- | --- |
| P-08 e C-08 (nivelamento) | Nomes institucionais dos níveis conforme MIL-04, para qualquer exibição futura. Base Musical compartilha a matriz do instrumento (já registrado no Guia; confirmado por MIL-06) |
| P-09 e C-07 (relatório semestral) | Periodicidade semestral confirmada (MIL-11). Onde o Guia diz "envio à família", ler: **à família ou, para alunos adultos e da terceira idade, prioritariamente ao próprio aluno**, conforme contexto e autorizações |
| P-19 (planejamento) | Privado, sem acesso automático da Coordenação e da Direção (MIL-10) |
| C-11 (Núcleo Singular) | Os registros compartilháveis do Singular são o meio do planejamento compartilhado previsto na MIL (MIL-10) |
| Textos das telas | Textos futuros seguem o Tom de Voz e a Narrativa 2026 (MIL-07, MIL-08) |

## 7. Complemento aos requisitos do backend

O texto de `governanca-oficial-v1.1/REQUISITOS_BACKEND_ATUALIZADOS.md` permanece como está. Os pontos abaixo somam-se a ele **apenas onde necessário**:

| Nº | Requisito complementar | Origem |
| --- | --- | --- |
| RB-MIL-1 | As referências curriculares (matrizes de níveis) são dados versionados com identificação do documento oficial de origem. Os nomes dos níveis seguem MIL-04 | MIL-04 |
| RB-MIL-2 | Não existe escala de níveis própria da Base Musical. A Jornada da Base usa a matriz do instrumento; o documento "Base Musical" é referência complementar, não matriz de nivelamento | MIL-06 |
| RB-MIL-3 | A modalidade Canto admite duas matrizes oficiais (Infantil e Adulto). A escolha da matriz e a migração da matriz unificada dependem de análise curricular específica | MIL-05 |
| RB-MIL-4 | O registro compartilhável do Singular é objeto distinto do planejamento privado. O teste negativo "D → planejamento privado" (já previsto) estende-se à Coordenação e ao professor do Singular | MIL-10 |
| RB-MIL-5 | O destinatário do relatório considera a idade do aluno: aluno adulto ou da terceira idade como destinatário prioritário; familiares conforme contexto e autorização registrada | MIL-11 |

**Nenhum requisito acima autoriza implementação.** Backend, schema SQL e integração Emusys continuam fora do escopo.
