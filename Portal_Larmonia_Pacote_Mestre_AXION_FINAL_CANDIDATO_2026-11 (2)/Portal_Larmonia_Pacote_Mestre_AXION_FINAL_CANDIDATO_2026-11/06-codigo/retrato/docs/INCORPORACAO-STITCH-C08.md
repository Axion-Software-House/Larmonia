# Incorporação Stitch · Etapa 5 · C-08 Acompanhamento de Nivelamentos

Data: 04/11/2026. Base: commit c0603f5 (Etapas 1 a 4 aprovadas). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-08 desktop (1280) e mobile (390), no shell da Coordenação já incorporado.
- Integração com P-08 (mesma fonte), P-16 (MISA), P-11 (pendência da devolução) e C-06 (ciclo de Nivelamento).
- Fora do escopo e sem alteração visual: C-01 a C-07 (exceto o link de contexto na lista de tarefas de Nivelamento da C-06), telas P, perfil Direção, C-09 em diante.

## 2. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/levelings.ts` (novo) | Leituras: estrutura pedagógica por núcleo, ciclos de Nivelamento, tarefa da Jornada, situação, exceções "Não aplicável", leitura por dimensão. Não grava nada. |
| `src/features/coordenacao/levelings-view.tsx` (novo) | C-08: visões Instrumental e MISA, filtros, fila, detalhe com as duas dimensões, exceções, validação, orientação e histórico. |
| `src/features/coordenacao/closure.tsx` | `ExceptionForm` extraído de `MapValidation` (mesmas regras e id `exception:`). `TaskReviewForm` grava a autoria da decisão e ganha a variante da C-08 (`leveling-review:`), com os mesmos valores do domínio. |
| `src/features/coordenacao/management.tsx` | C-08 passa a usar `LevelingsView`. O formulário "Orientar continuidade" (`reading-support:`) foi movido sem mudança de regra. |
| `src/features/coordenacao/cycles-view.tsx` | Na lista de tarefas de um ciclo de Nivelamento, link "Abrir no acompanhamento" para a C-08 (Jornada e ciclo). "Analisar" continua. |
| `src/domain/selectors.ts` | Pendência da P-11: quando a devolução indica a dimensão, ela aparece antes da orientação ("Conteúdo Técnico: …"). |
| `src/styles/c08.css` (novo) | Escopo `.ln-*`, sobre `.lr-*` e `.lk-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio da C-08 e folha de estilo. |
| `tools/verify_native_routes.cjs` | Escala da C-08 pela nova marcação da fila (20 linhas, sem formulários). |

## 3. Fontes e estruturas pedagógicas

- **Formação Musical:** `state.maps[jornada]` da P-08, critério a critério (`nível-dimensão-critério`). Dimensões: 1 Conteúdo Musical e 2 Conteúdo Técnico. As colunas Foco pedagógico e Indicadores de progressão são referência da matriz (aparecem em "Dados de apoio") e não viram dimensões.
- **Base Musical:** o domínio usa a matriz do instrumento (`pedagogy.matrices[instrumento]`), como diz a regra existente ("Base Musical utiliza o mapa do instrumento"). A MIL (cap. 8.3) confirma os mesmos cinco níveis, percorridos de forma lúdica e mais longa. A C-08 identifica a estrutura como "Matriz MIL de {instrumento} aplicada na Base Musical (mesmos cinco níveis, percurso lúdico)". Não existe matriz específica da Base nos dados (ver pendências).
- **Iniciação Musical (IM1, IM2, IM3):** MISA, pelo mesmo `MisaReading` da P-16/C-05. Sem níveis, sem dimensões instrumentais, sem validação de nível, fora dos ciclos de Nivelamento (a C-06 já exclui a IM).
- **Níveis:** "Nível 1" a "Nível 5" com o título da matriz, exatamente como a P-08. Não há nível global, soma de dimensões, nota ou ranking.
- **Leituras por critério:** Em desenvolvimento, Alcançado, Consolidado (e Não observado, não exibido como leitura). "Não aplicável" é contado à parte, como exceção.

## 4. Situação da leitura (estados existentes)

Pela tarefa do ciclo de Nivelamento (`taskStatus`):

| Domínio | C-08 |
| --- | --- |
| Aguardando professor (versão ≤ partida) | Aguardando envio do professor |
| Em análise | Aguardando validação |
| Devolvido para ajuste | Devolvido para revisão |
| Concluído | Validado |
| Sem tarefa, com mapa | Leitura registrada fora de ciclo |
| Sem tarefa, sem mapa | Sem leitura registrada |

Rascunho do professor é só local (P-08) e não aparece. Uma leitura enviada nunca aparece como validada sem decisão.

## 5. Validação e devolução

- Formulário existente da análise da tarefa, com rótulos da C-08: "Validar leitura" grava `Concluído`; "Devolver para revisão" grava `Devolvido para ajuste` com a dimensão ou "Exceção Não aplicável" (`review.dimension`). Orientação obrigatória.
- Regras mantidas: não valida antes do envio; não valida versão devolvida; não valida enquanto houver exceção não validada.
- Acrescentado (aditivo): `author` na decisão e no histórico da tarefa, também quando a decisão vem da C-06.
- O mapa do professor não é alterado pela decisão (conteúdo, evidências, versão, autor, data e versões anteriores preservados). A validação de exceção continua gravando `validation` e `validationHistory` no critério, como já fazia.
- A devolução chega ao professor pela P-11, com a dimensão; o reenvio na P-08 gera nova versão, e a C-08 mostra a orientação como "Orientação da versão anterior" na dimensão.

## 6. Não aplicável

- Justificativa, duração (Temporária ou Permanente), revisão prevista, situação (`exceptionStatus`), última decisão com autoria e data, histórico de validação.
- Regras mantidas: validar exige justificativa e revisão futura (temporária); mudar a exceção invalida a decisão; temporária com revisão passada vira "Revisão vencida" e não vira permanente; vigência só muda pela P-08.
- Não aciona o Núcleo Singular: nenhuma ação da C-08 cria suporte, encaminhamento ou alerta. O aviso institucional aparece em cada exceção.

## 7. Referência temporal

| Informação | Fonte |
| --- | --- |
| Data do registro da leitura | `map.date`, gravada pela P-08 com a data de referência do portal (`today` = 14/09/2026) |
| Prazo do ciclo | `cycle.deadline`, gravado pela C-06; "vencido" pela data de referência (C-06) |
| Vigência de Não aplicável | `review`, gravada pela P-08 |
| Revisão vencida | `exceptionStatus` com a data atual do sistema, regra existente da P-08 e da C-08 |
| Data da validação ou devolução | carimbo da decisão (`stamp`, relógio real) |

Divergência documentada, não alterada: a C-01 conta as exceções vencidas pela data de referência (14/09/2026), enquanto P-08 e C-08 usam a data atual do sistema. Uma revisão prevista entre as duas datas aparece como vigente na C-01 e vencida na P-08/C-08. A C-08 seguiu a P-08 para que a mesma Jornada tenha a mesma leitura nas duas telas. A unificação depende de decisão.

## 8. Permissões (protótipo estático)

Sem servidor (ver seção 9 de `INCORPORACAO-STITCH-C06-C07.md`). Ações que precisarão de autorização no servidor: validar leitura, devolver leitura (com dimensão), validar ou devolver exceção Não aplicável, alterar vigência (hoje só pela P-08), registrar orientação de continuidade. Endpoints propostos (não existem): `POST /nivelamentos/{jornada}/versoes/{v}/decisoes`, `POST /nivelamentos/{jornada}/excecoes/{criterio}/validacoes`, `POST /jornadas/{jornada}/orientacoes`. O servidor deve validar identidade, perfil, competência, versão e autoria.

## 9. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-08 (`qa_c08.py`): 103 de 103.
- Regressão: QA C-06/C-07 56/56 e 69/69, C-01 66/66, C-02/C-03 66/66, C-04/C-05 84/84, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra c0603f5: todas as rotas idênticas, exceto C-08 e C-08 (IM).

## 10. Pendências e incompatibilidades Stitch × domínio

- **Nível por dimensão ("Nível 3 registrado"):** não existe no domínio; a leitura é por critério. A C-08 mostra "N de M critérios com leitura" e a contagem por leitura, como a P-08.
- **Nomes dos níveis:** a orientação da etapa cita Iniciante, Iniciante 2, Intermediário, Intermediário 2, Avançado; a MIL (parte 2) usa "Iniciante em consolidação" e "Intermediário em consolidação"; a P-08 usa "Nível 1" a "Nível 5". Mantido o padrão da P-08 até decisão.
- **Matriz própria da Base Musical:** não existe nos dados; a regra existente usa a matriz do instrumento.
- **Versão da matriz:** não existe campo.
- **Matrícula (Stitch "Matrícula 2024-089"):** sem fonte; não exibida (sem identificadores na interface).
- **Evidência audiovisual e "Ouvir trecho":** sem fonte; a evidência é o texto por dimensão da P-08.
- **Devolução por critério específico:** o domínio registra a decisão por tarefa; a C-08 indica a dimensão ou a exceção, não um critério isolado.
- **Validação MISA:** não existe no domínio; a visão MISA é consulta e orientação.
- **"Comparar com Versão 1":** substituído pelo histórico de versões com as decisões; a comparação lado a lado não existe no domínio.
