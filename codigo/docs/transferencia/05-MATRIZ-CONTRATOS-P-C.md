# Matriz de contratos P ↔ C

Data: 27/09/2026. Base funcional final das telas C, antes do Stitch.

**Regra geral:** a tela C trabalha sobre o **mesmo objeto** que a tela P cria, sem cópia e sem estrutura paralela.

- **Autoria e data:** cada perfil só escreve o que é seu, com autoria e data.
- **O que o professor vê:** só o que foi explicitamente classificado como compartilhável.
- **Aviso sobre a autorização:**
  - Hoje ela é uma projeção de interface (protótipo sem backend).
  - Em produção, precisa ser garantida pelo servidor (ver `04-DECISOES-BASE-TELAS-C.md`, §6).

## Matriz

| Tela P | Tela C | Objeto compartilhado | Quem cria | Quem revisa | Quem pode editar | O que retorna ao Professor | Histórico / versionamento |
|---|---|---|---|---|---|---|---|
| **P-06** Pedido de Apoio | **C-02** Central · **C-03** Análise | `supports[]`: pedido, contexto, estratégias, prioridade do professor, `log[]` | Professor (P-06), com um pedido aberto por assunto | Coordenação (C-03) | **Professor:** complemento e retorno, que entram no `log`. **Coordenação:** situação, responsável, prioridade da coordenação e prazo, sempre por decisão com conferência. Ninguém apaga nem reescreve o `log` | Orientação, pedido de complemento ou informação da decisão (`publicLog`: `kind` "orientation" ou "decision", `internal: false`). **Nunca** a justificativa institucional (`decision-record`, `internal: true`) | `log[]` só cresce (`author`, `at`, `changes`, anterior → posterior); conflito por `expectedLogLength`; entradas antigas `internal` preservadas |
| **P-12** Orientações | **C-03** | O mesmo `supports[]` (entradas `kind: "orientation"` públicas) | Coordenação (orientação na C-03) | — | Coordenação publica. Professor lê e responde pelo fluxo da P-06 (`reply`) | Só a orientação e o retorno pedido. A P-12 não tem notas pedagógicas nem é chat | `orientationKey` e leitura (`professor.read`); retorno do professor no `log` |
| **P-09** Relatório Semestral | **C-07** Relatórios | `professor.reports[j]`: blocos, versões, `decisions[]` | Professor, por blocos | Coordenação: devolve por bloco ou aprova a versão | Professor cria novas versões. A Coordenação registra decisões e não reescreve o texto | Devolução por bloco, comentário e aprovação | Versões encadeadas (`previous`); `decisions[]` com autoria; conflito de versão |
| **P-08** Mapa de Nivelamento | **C-08** (instrumental) | `maps[j]`: leitura por conteúdo, nas dimensões oficiais do instrumento | Professor | Coordenação valida exceções ("Não aplicável", com justificativa e vigência) e pode "Orientar continuidade" | Professor (novas versões). A Coordenação não edita a leitura | Validação ou devolução da exceção. A orientação de continuidade chega como pedido "Leitura pedagógica" (P-06/P-12) | Versões do mapa; ciclos na C-06 |
| **P-16** Evolução da Criança (MISA) | **C-05** Jornada · **C-08** (IM1/IM2/IM3) | `professor.approved.evolution[]`: etapa, referência, `dimensions`, resposta (`text`), mediação (`support`), próximo convite (`next`) | Professor (P-16) | Coordenação consulta. A mesma `Observation` aparece nas duas telas C | Só o professor autor (nova versão). A Coordenação **não edita** | A ação "Orientar continuidade" (C-08) vira um pedido "Leitura pedagógica" (P-06/P-12). MISA não tem nível, nota ou percentual | `versions[]` da observação; registros antigos sem dimensão aparecem como "Dimensão não registrada", sem migração |
| **P-07** Experiências | **C-09** Indicações · **C-12** Recital · **C-13** Encontros | `indications[]` (camadas 1 a 4), `presentations[]` (camadas 5 e 6), `coordination.offers[]` (C-13) | Professor indica (camada 1) e prepara a apresentação do Recital (camada 5) | Coordenação decide (camada 2), registra a família (3), confirma (4), vincula oferta (C-13) e registra a realização (6) | **Professor:** a própria indicação e a apresentação (nova versão com motivo). **Coordenação:** as camadas 2, 3, 4 e 6. Indicar não confirma; decisão favorável não confirma | Decisão, participação e "Devolutiva da Coordenação" (`response`) na P-07. Pendência "Informar repertório do Recital" quando confirmado sem apresentação | `indications.history[]` (estado anterior + `transition`: autoria, data, anterior → posterior, justificativa); `presentations.version` / `previous` / `reason`; eventos |
| **P-14** Informar Inconsistência | **C-10** Inconsistências (+ A-01) | `inconsistencies[]` | Professor informa (não corrige a origem) | Coordenação: devolutiva, encaminhamento ao Atendimento, conferência da sincronização, encerramento. Atendimento corrige na origem (Emusys) | Professor não altera depois de enviar. Coordenação e Atendimento registram ações | Devolutiva e situação (por exemplo "Devolutiva disponível", "Sincronização conferida", "Encerrada") | Conflito de versão (`assertVersion`); `syncCheckedAt`; `operationalStatus` do Atendimento |
| **P-03** Jornada · **P-06** · **P-12** | **C-11** Núcleo Singular | `professor.singular[j]` (plano versionado) + pedidos "Acompanhamento Singular" em `supports[]` | Coordenação, após triagem humana (o professor pode pedir pela P-06) | Coordenação (revisão com data) | Só a Coordenação edita o plano. O professor responde pela P-06 | Só as orientações necessárias: foco, estratégias, próxima revisão e orientações. Sem diagnóstico, sem notas genéricas | Versões do plano com autoria; encerrar a conversa na C-03 **não** encerra o Singular |
| **P-10** Substituição · **P-18** Agenda | **C-14** Transições | `coordination.transitions[]` (tipo, professor, vigência, orientação de continuidade, ocorrências) + `coordination.teachers` (troca definitiva) | Coordenação | Coordenação | Coordenação. O substituto faz **registro próprio**, com autoria, na mesma Jornada | Continuidade autorizada e orientação de continuidade na P-10; agenda da substituição na P-18. **Nunca** o plano privado do titular (P-19) | Transições acumuladas com `at` e `id`; aulas do substituto com autoria própria |

## Contratos auxiliares

| Tela P | Tela C | Objeto | Contrato |
|---|---|---|---|
| P-01 / P-11 Pendências | C-06 Ciclos | `coordination.cycles[].tasks` → `attention()` | Tarefas de ciclo viram pendência. A pendência some ao concluir o fluxo de origem; não existe "marcar como resolvido" |
| P-03 / P-17 (sem tela) | C-06 Orientações pedagógicas | `coordination.guidance` → `applicableGuidance()` | Orientação por núcleo, etapa, instrumento, pessoa ou grupo. Leitura registrada por professor |
| P-19 Planejar Aula | nenhuma | `plans` (`planFor`) | Plano **privado do autor**. Não aparece em nenhuma tela C nem para o substituto |

## Verificação

- **`tools/verify_base_c_final.cjs`** (roda em `npm test`), em React com os callbacks reais. São 46 verificações:
  - C-03, testes A–J mais a compatibilidade;
  - C-05/C-08, testes A–F;
  - C-12/P-07, etapas 1–8, independência e histórico.
- **`qa-navegador/qa_base_c_final.py`**, em navegador real: 35 de 35.
- **`tools/verify_native_routes.cjs`**, `tests/*.test.ts` e o QA de navegador das telas P, que mantêm os demais contratos.
