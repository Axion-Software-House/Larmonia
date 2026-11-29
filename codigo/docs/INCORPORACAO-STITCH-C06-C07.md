# Incorporação Stitch · Etapa 4 · C-06 Ciclos Pedagógicos e C-07 Revisão de Relatórios

Data: 03/11/2026. Base: commit a853e09 (Etapa 3 aprovada). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-06 Ciclos Pedagógicos e C-07 Revisão de Relatórios, desktop (1280) e mobile (390).
- Integração C-06 → tarefa → P-09 → C-07 → devolução ou aprovação → nova versão → entrega.
- Fora do escopo e sem alteração: C-01 a C-05, C-08 em diante, telas P, perfil Direção, shell.

## 2. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/cycles.ts` (novo) | Leituras: tipos, público elegível, estrutura por tipo, situação das tarefas, contagens reais, situação do relatório na fila, versões. Não grava nada. |
| `src/features/coordenacao/cycles-view.tsx` (novo) | C-06: lista de ciclos, abertura (`cycle-create`), ciclo selecionado, quadro de tarefas, Jornadas vinculadas, prazo e encerramento, histórico. |
| `src/features/coordenacao/reports-view.tsx` (novo) | C-07: fila de revisão, abas por situação, filtros, cinco blocos, devolução por bloco, decisão, histórico de versões, entrega. |
| `src/features/coordenacao/closure.tsx` | `CycleControl` dividido em `CycleActions` e `TaskReviewForm`, sem mudar regras. |
| `src/features/coordenacao/management.tsx` | C-06 e C-07 passam a usar as novas telas. Orientações e mural seguem iguais, abaixo da C-06. |
| `src/styles/c06-c07.css` (novo) | Escopo `.lk-*`. |
| `src/domain/navigation.ts` | Parâmetro `c` (ciclo) na rota. |
| `tools/verify_native_routes.cjs` | Abertura de ciclo com `?novo=1`; escala da C-07 pela nova marcação. |

## 3. Mapeamento Stitch → regras do Portal

| Stitch | Portal |
| --- | --- |
| Tipos do ciclo | Só os três existentes: Nivelamento (`Revisão do mapa`), Relatório Semestral (`Relatório semestral`), Revisão da Jornada (`Revisão do Momento Atual`). |
| Estados Em andamento, Em preparação, Concluído | Aberto e Encerrado. Não existe estado de preparação; "prazo vencido" é rótulo sobre ciclo aberto, sem encerrar. |
| Responsáveis, aprovadores, forma de entrega, início do período, periodicidade, versão da matriz | Sem fonte no domínio. Não foram criados. |
| Rascunho do professor | Rascunho é só local (navegador do professor). A tarefa aparece como "Aguardando envio do professor". |
| Quadro de acompanhamento | Contagens reais de `taskStatus`: aguardando envio, enviados em revisão, devolvidos, aprovados (e entregues à família no relatório). Sem indicador de produtividade. |
| "Registrar orientação" por bloco | Devolução existente de um bloco por decisão: o botão do bloco preenche a decisão com o bloco e a orientação fica nele. |
| Aprovação e entrega | Aprovação congela a versão. Entrega é etapa separada, só após aprovação, com falha registrada como falha. |

## 4. Regras preservadas

- Abrir ciclo gera uma tarefa por Jornada elegível, ligada ao ciclo, com a versão de partida igual à versão existente. Recarregar não reprocessa.
- Público elegível: Jornadas da base, fora de outra carteira, sem registros de teste. Nivelamento exclui a Iniciação Musical (IM1, IM2, IM3 usam a observação MISA). Pedido incompatível é recusado com mensagem.
- Nenhum ciclo abre ou encerra sozinho. Encerrar exige todas as tarefas concluídas.
- Relatório com exatamente cinco blocos: Conteúdos e experiências, Evoluções percebidas, Aspectos em desenvolvimento, Próximos objetivos, Observações. A Coordenação não edita o texto do professor.
- Versão devolvida não pode ser aprovada. Nova versão da P-09 preserva as anteriores. Versão aprovada fica congelada; mudança posterior gera nova versão.
- Entrega só da versão aprovada vigente; "Falha na entrega" nunca conta como entregue.
- Direção atua pela competência já existente (mesmos formulários, com autoria da Direção). Perfil Direção não foi alterado.
- Sem identificadores técnicos na interface (ciclos aparecem pelo nome).

## 5. Convenção temporal

- A data de referência do portal é `today` = 14/09/2026 (`domain/records.ts`), a mesma da C-01. A C-06 usa essa data para marcar "prazo vencido". A referência global não foi alterada.
- Divergência documentada (já existente, mantida): carimbos de registro (`stamp`, abertura, decisões, envios) usam o relógio real, e a data da entrega não pode ser futura pelo relógio real (regra anterior da entrega). Num mesmo registro não se mistura demo e real: o prazo é comparado só com `today`; autoria e data de cada ação são sempre do relógio real.

## 6. Validação

- `tsc --noEmit`, `npm test`, `npm run test:legacy`, `npm run build`: aprovados.
- QA C-06/C-07 (`qa_c06_c07.py`): 56 de 56 (abertura, tarefas, elegibilidade, matriz, navegação, blocos, devolução, nova versão, aprovação, congelamento, entrega, falha, histórico, permissões, 1280 e 390).
- Regressão: C-01 66/66, C-02/C-03 66/66, C-04/C-05 84/84, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido da base, inalterado).
- Pixels contra a853e09 em 1280 e 390: todas as rotas idênticas, exceto C-06 e C-07.

## 7. Pendências

- Campos do Stitch sem fonte no domínio (seção 3) aguardam decisão da Direção.
- O ramo da Coordenação em `ReportRecord` (`records.tsx`) ficou sem uso; mantido sem alteração para não mexer em P.
- Autorização real por perfil depende de backend; aqui é regra de interface.

## 8. Refinamento final (04/11/2026)

Só apresentação. Regras, dados e estrutura do desktop da C-07 não mudaram.

- **C-06, desktop e mobile:** Orientações pedagógicas e Gestão do Mural Larmonia passaram a ser seções complementares recolhíveis (`Complement`, `<details>` em `cycles-view.tsx`), com título, resumo e contagem real. O conteúdo continua no documento (formulários, buscas, históricos) e a seção abre sozinha quando a rota traz um item dela (`item-guidance…`, `item-mural…`).
- **C-06 mobile:** Jornadas e docentes vinculados, Prazo e encerramento e Histórico do ciclo iniciam recolhidos. Identificação, tipo, situação, configuração, quadro de tarefas e "Novo ciclo" ficam visíveis.
- **C-07 mobile:** Histórico de versões inicia recolhido, com resumo visível ("N versões · atual: versão X, situação"). Outros relatórios inicia recolhido quando há relatório aberto (sem relatório aberto a fila fica visível). Tentativas de entrega já era recolhível; a linha de situação da entrega continua visível, com a falha. Cabeçalho mais denso: ciclo em linha inteira, datas em duas colunas, chips abaixo do nome.
- Arquivos: `cycles-view.tsx`, `management.tsx` (só o envoltório das duas seções), `reports-view.tsx`, `c06-c07.css`.

## 9. Diagnóstico de permissões (abrir ciclo, encerrar ciclo, devolver, aprovar, registrar entrega)

**Conclusão: não existe autorização no servidor, porque não existe servidor.** O Portal é exportação estática do Next.js (`next.config.ts`: `output: "export"`). Não há rotas de API, `route.ts`, `middleware.ts`, chamadas `fetch` ou serviço externo no código. Toda gravação é a função `onSave` do formulário, executada no navegador, gravando na `sessionStorage` (`larmonia-integrated-v1`, `infrastructure/session-repository.ts`). O arquivo `06-CONTRATO-BACKEND-EMUSYS.md`, citado em `features/access/access.tsx`, não existe no repositório.

Evidências executadas (`qa-navegador/qa_refino_c06_c07.py`, linhas EVID):

1. Aprovar uma versão na C-07 sem login: aprovada, com zero requisições de escrita ao servidor (só GET de arquivos estáticos).
2. Editar a `sessionStorage` à mão marca como aprovado um relatório devolvido, sem decisão registrada, e a C-07 exibe "Aprovado".
3. O parâmetro `?acting=direcao` define a autoria como Direção (`use-acting-author.ts`), sem sessão autenticada.
4. Depois da área do Professor, a rota da Coordenação abre diretamente com o formulário de abertura de ciclo disponível.

| Ação | Onde está hoje (cliente) | Endpoint | Permissão necessária | Risco |
| --- | --- | --- | --- | --- |
| Abrir ciclo | `cycle-create`, `cycles-view.tsx` | Nenhum. Proposto: `POST /ciclos` | Coordenação ou Direção | Qualquer pessoa com a URL cria ciclos e tarefas para todos os professores. |
| Encerrar ciclo | `cycle-control`, `CycleActions` em `closure.tsx` | Nenhum. Proposto: `POST /ciclos/{id}/encerramento` | Coordenação ou Direção; servidor confere que todas as tarefas estão concluídas | Encerramento com pendências por manipulação do estado. |
| Devolver relatório | `report-decision:<pid>:<versão>`, `reports-view.tsx` | Nenhum. Proposto: `POST /relatorios/{pid}/versoes/{v}/decisoes` (ação Solicitar ajuste) | Coordenação ou Direção, e só sobre versão em análise | Devolução com autoria falsa; orientação alterada sem rastro. |
| Aprovar versão | mesmo formulário (ação Aprovar) | Nenhum. Mesmo endpoint, ação Aprovar | Coordenação ou Direção; servidor congela o conteúdo | Aprovação de versão devolvida ou alterada; congelamento não garantido. |
| Registrar entrega | `delivery:<pid>:<versão>`, `ReportDelivery` em `closure.tsx` | Nenhum. Proposto: `POST /relatorios/{pid}/versoes/{v}/entregas` | Perfil autorizado à entrega; só versão aprovada vigente | Entrega registrada sem aprovação ou falha apagada; família recebe versão errada. |

Os endpoints acima são proposta para o backend, não existem hoje.

**Correção recomendada (backend, fora deste protótipo):** a identidade e o perfil devem vir da sessão autenticada no servidor, nunca da URL (`acting`) ou do navegador. Cada ação acima vira uma chamada ao servidor, que confere o perfil, confere a regra (versão em análise para decidir, versão aprovada para entregar, tarefas concluídas para encerrar), grava autoria e data pelo próprio servidor e devolve o estado. A `sessionStorage` deixa de ser fonte de verdade. Testes negativos obrigatórios: Professor, Atendimento, Técnico e visitante sem sessão recebem recusa nas cinco ações, também por chamada direta. Não foi criado nenhum sistema paralelo de permissões no cliente, porque ele não protegeria nada.
