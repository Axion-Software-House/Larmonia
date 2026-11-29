# Decisões da base funcional das telas C (antes do Stitch)

Data: 27/09/2026. Esta é a base funcional final das telas C, que será usada na reconstrução visual C-01 a C-14 no Stitch.

- **Rodadas:**
  1. `9eab42e` "Align C-08 with final MISA model and consolidate C-11 C-12 rules". Base de partida: `744cef4`.
  2. "Finalize C functional base before Stitch redesign" (commit HEAD; ver `ESTADO-GIT.txt`): C-03, C-05 e consolidação da C-12.
- **Escopo:** exclusivamente funcional e documental. Não houve redesign, não houve Stitch e o Design System não mudou.
- **Congeladas:** P-01 a P-16, P-18 e P-19. A regressão pixel a pixel (390 e 1280 px, contra `9eab42e`) deu resultado **idêntico** em todas as telas P e variantes. A P-17 continua sem tela.
- **Nenhuma tela nova:** o mapa oficial continua sendo C-01 a C-14.
- **Matriz P ↔ C:** está em `05-MATRIZ-CONTRATOS-P-C.md`.

## 1. Mapa C-01 a C-14

Todas as telas C passam por `ScreenPage` → `PortalShell`. A maioria é despachada por `Management` (`src/features/coordenacao/management.tsx`). O visual ainda é o anterior ao Stitch.

| ID | Tela | Rota (`/nova` + …) | Função | Código principal | Situação da base funcional |
|---|---|---|---|---|---|
| C-01 | Início da coordenação | `/coordenacao/inicio/` | Prioridades e capacidade de acompanhamento | `coordenacao/overview.tsx` → `CoordinationHome` | Sem alteração |
| C-02 | Central de pedidos | `/coordenacao/pedidos/` | Fila institucional de situações | `overview.tsx` → `SupportQueue` | Sem alteração |
| **C-03** | Análise do pedido | `/coordenacao/pedido/?s=` | Decidir com contexto e preservar o acompanhamento | `support-detail.tsx` → `SupportDetail`, `DecisionForm`; domínio `domain/support.ts` → `decide()` | **Sem "nota interna"**: orientação ao professor separada da justificativa institucional (§3) |
| C-04 | Professores | `/coordenacao/professores/` | Carteiras e necessidades | `directory.tsx` → `TeacherDirectory` | Sem alteração |
| **C-05** | Alunos e jornadas | `/coordenacao/jornada/?j=` | Encontrar pessoas e distinguir jornadas | `management.tsx` + `MisaJourneySummary` + `JourneyHistory coordination` | **MISA alinhada à P-16 final** (§4) |
| C-06 | Ciclos e orientações | `/coordenacao/ciclos/` | Ciclos de nivelamento, relatório e Momento; orientações pedagógicas | `management.tsx` → `Cycles`, `CycleControl` | Sem alteração |
| C-07 | Relatórios | `/coordenacao/relatorios/?j=` | Revisar, devolver e aprovar o relatório (P-09) | `records.tsx` → `ReportRecord coordination`, `closure.tsx` | Sem alteração |
| C-08 | Mapas e evolução | `/coordenacao/nivelamento/?j=` | Conferir leituras e exceções | Instrumental: `LearningMap readOnly` + `MapValidation`. IM1/IM2/IM3: `misa-reading.tsx` → `MisaReading` | Alinhada à P-16 final (rodada 1). Nesta rodada só extraímos o componente `Observation` para um arquivo próprio; a tela ficou pixel-idêntica |
| C-09 | Indicações (experiências) | `/coordenacao/experiencias/` | Analisar indicações e decidir | `professor/experiences.tsx` → `ExperienceList coordination` | Sem alteração de tela. Ver o histórico com transição em §5.4 |
| C-10 | Inconsistências | `/coordenacao/inconsistencias/` | Correções entre operação e Portal | `management.tsx` (C-10) + `institutional/operations.tsx` (A-01) | Sem alteração |
| C-11 | Núcleo Singular | `/coordenacao/singular/?j=` | Suporte pedagógico após triagem humana | `management.tsx` → `SingularPlan` | Consolidada na rodada 1 (sem notas genéricas) |
| **C-12** | Recital Larmonia | `/coordenacao/recital/` | Leitura, decisão, confirmação, preparação e realização | `ExperienceList recital` + `RecitalLayers` + `RecitalTransition` | **Seis camadas consolidadas**, com histórico de transições (§5) |
| C-13 | Encontros Musicais | `/coordenacao/encontros/` | Grupos e experiências coletivas | `ExperienceList meetings` + `offers.tsx` | Sem alteração |
| C-14 | Transições (trocas e substituições) | `/coordenacao/transicoes/?j=` | Acessos e continuidade entre professores | `management.tsx` → `Transitions` | Sem alteração |

## 2. Decisão C-08 ↔ P-16 (rodada 1, mantida)

**A C-08 se adapta à P-16 final, e não o contrário.** A P-16 não foi alterada.

- **Mesma fonte, sem cópia:**
  - A C-08 lê o **mesmo registro** da P-16, `state.professor.approved.evolution`.
  - Campos: `person`, `stage`, `reference`, `date`, `text` (resposta), `support` (mediação), `next` (próximo convite), `dimensions` (MISA), `author`, `at` e `versions`.
- **Jornada IM1, IM2 ou IM3:** a C-08 mostra `MisaReading`:
  - as dimensões MISA;
  - as 6 referências oficiais da etapa;
  - as observações, com filtro por dimensão e versões anteriores;
  - a ação existente "Orientar continuidade".
- **Registros antigos** aparecem com **"Dimensão não registrada"**, sem inferência.
- **Coordenação só consulta:** não há edição nem nova versão.
- **MISA não é nivelamento:** não há níveis, nota, percentual, média ou promoção.

## 3. C-03: orientação ao professor × decisão institucional (sem "nota interna")

### 3.1 O que existia

- **Seletor na C-03:** o `DecisionForm` tinha um seletor "Tipo de registro" com duas opções:
  - "Resposta ao professor";
  - **"Nota interna"**.
- **Como a "Nota interna" era gravada:** criava uma entrada `{kind: "decision", internal: true}` no log do pedido, com texto livre, **sem ação, responsável, prazo ou mudança de situação**. Funcionava como um campo livre restrito e permanente, próximo de um diário.
- **Filtro do professor:** as telas do Professor (P-03, P-06, P-11, P-12, P-13) recebem só `publicLog()`, que exclui entradas `internal`.
- **Dados:** os dados demonstrativos (`legacy-v18.json`) **não tinham nenhuma** entrada `internal`. A função só existia na interface e nos testes.

### 3.2 O que foi feito

**1. A opção "Nota interna" saiu da interface**

- O seletor "Tipo de registro" foi removido.
- A C-03 não cria mais nenhum registro restrito solto.

**2. Uma decisão tem duas partes, no mesmo formulário e no mesmo ato**

| Parte | Campo | Visibilidade | Onde fica |
|---|---|---|---|
| Conteúdo compartilhável | "Orientação ao professor", "Pedido de complemento ao professor", "Informação ao professor sobre esta decisão" ou "Síntese e motivo do encerramento" (o rótulo acompanha o próximo passo) | Professor: P-06, P-12 (orientações), P-13 | Log público: `kind: "orientation"` ou `"decision"`, `internal: false` |
| Justificativa institucional da decisão (opcional) | "Justificativa institucional da decisão · opcional" | **Só a Coordenação** | Entrada própria `{kind: "decision-record", internal: true, decision: <próximo passo>, changes, author, at}`, logo após a entrada pública da mesma decisão |

- **A justificativa não é um diário:**
  - só existe **vinculada a uma decisão**, com próximo passo, responsável, prioridade, prazo, autoria, data e as mudanças da decisão (`changes`);
  - sem justificativa, nenhuma entrada restrita é criada.
- **O domínio aceita** `justification` em `DecisionInput`.
  - A entrada restrita é criada só quando `internal: false` e a justificativa não está vazia.

**3. Conferência antes de salvar**

A tela de conferência mostra separadamente:

- **"Visível ao professor"**;
- **"Justificativa institucional (restrita)"**.

**4. Histórico da C-03**

A etiqueta "Nota interna" foi trocada:

- **"Justificativa institucional · restrita à Coordenação"** para `decision-record`;
- **"Registro institucional anterior · restrito à Coordenação"** para entradas antigas `internal: true`.

**5. Compatibilidade (nada foi descartado)**

- **Entradas antigas** `internal: true` continuam preservadas, com autoria, data, conteúdo e histórico, e restritas à Coordenação. Não foram migradas nem reescritas.
- **O domínio `decide()` ainda aceita `internal: true`** (formato antigo), só para compatibilidade de dados e integrações. Por isso os testes `tests/migration.test.ts` e `tools/verify_native_routes.cjs` continuam válidos sem alteração.
- **A interface não usa mais esse formato.** Há teste de código garantindo que `support-detail.tsx` não tem "Nota interna" nem `internal: true`.
- **Portal legado:** o portal de referência (`dist/*.js`, verificado por `npm run test:legacy`) ainda tem a "Nota interna" antiga. Ele é só a referência histórica e não faz parte do Portal Next.

### 3.3 Contrato com o professor

- A Coordenação decide internamente, e o professor **não** recebe automaticamente tudo.
- A P-12 e a P-06 recebem só:
  - a orientação;
  - o pedido de complemento;
  - a informação explicitamente escrita no campo compartilhável.
- Verificação em React e em navegador: a justificativa não aparece em nenhuma destas telas:
  - P-03, P-06, P-11, P-12, P-13.

## 4. C-05: consulta MISA alinhada à P-16 final (mesma fonte e mesmo componente da C-08)

### 4.1 O que existia

A lista "Registros da jornada" da C-05 (`JourneyHistory coordination`) mostrava a "Evolução individual" na leitura anterior:

- só referência, texto e mediação;
- sem dimensões MISA;
- sem próximo convite;
- sem etapa;
- sem versões.

### 4.2 O que foi feito

**1. Componente único**

- `Observation` saiu de `misa-reading.tsx` para `src/features/coordenacao/misa-observation.tsx`, junto com `dimsOf` e `recent`.
- A C-05 e a C-08 usam **o mesmo componente** sobre **o mesmo registro** (`approved(state).evolution`).
- Não é possível que uma mostre a leitura antiga e a outra a nova.

**2. Histórico da C-05**

- No modo Coordenação, cada "Evolução individual" é renderizada com `Observation`, que mostra:
  - data, autoria e etapa;
  - referência;
  - dimensões MISA ou "Dimensão não registrada";
  - resposta;
  - mediação;
  - próximo convite;
  - versões anteriores.
- Cada item tem o link "Consultar evolução da criança (MISA)" para a C-08.
- **O modo Professor (P-03) não mudou.** A regressão confirma.

**3. Resumo na Jornada IM**

- `MisaJourneySummary` é um bloco recolhido "Evolução da criança · MISA (IMx)" que aparece só em Jornadas IM1/IM2/IM3.
- Ele traz:
  - o aviso "sem níveis, nota ou percentual";
  - as 3 observações mais recentes da etapa;
  - o link para a consulta completa na C-08, com filtros por dimensão.

**4. Registros antigos:** aparecem com "Dimensão não registrada" e "Próximo convite: Não registrado". Não há migração nem inferência.

**5. Perfil**

- A C-05 continua em `/coordenacao/jornada/?j=`, com a identidade e o menu da Coordenação.
- Os links levam a C-08, C-03, C-07 e C-09, nunca a rotas P.
- A pessoa selecionada (`j`) é preservada.
- Nenhuma rota P foi reutilizada com troca de papel.

**6. Finalidade**

- **C-05:** consulta institucional da Jornada.
- **C-08:** acompanhamento da evolução, com filtros e com a ação "Orientar continuidade".
- **As duas mostram exatamente a mesma observação.** Isso foi verificado comparando o texto renderizado nas duas telas.

## 5. C-12: seis camadas oficiais do Recital

### 5.1 Princípios aplicados

- Não existe status global: cada camada tem campo e valores próprios.
- Nenhum estado novo foi criado e nenhum valor persistido foi renomeado.
- Nenhuma camada atualiza outra automaticamente. As **regras explícitas** existentes são:
  - **Confirmar participação** exige, ao mesmo tempo: decisão "Favorável", condições "Sim" e família "Confirmou interesse" ou "Não se aplica".
  - **Preparar apresentação** exige participante com participação "Confirmada".
  - **Participação confirmada sem apresentação** gera, em `attention()`, a pendência do professor "Informar repertório do Recital" (P-07). É uma pendência, não uma mudança de estado.
  - **Realização** só pode ser registrada uma vez por apresentação.
- **Regra dos 3 minutos:** cada apresentação ou canção dura de 1 a 180 segundos (`PresentationForm`). A regra vale só para as apresentações do Recital.

### 5.2 Inventário do domínio atual (C-12 e P-07)

| Objeto / função | Arquivo | Uso |
|---|---|---|
| `indications[]` | estado (`PortalState.indications`) | Indicação do professor e decisões da Coordenação (Recital, Prática de Banda, Encontros, Sessões, outras) |
| `indicationFields`, `indicationInitial`, `saveIndication(person)` | `features/professor/experiences.tsx` | Criação da indicação (P-07). Nasce com `state: "Em análise"`, `participation: "Não confirmada"`, `history: []` |
| `experience-decision:<id>` (RecordForm `onSave`) | `experiences.tsx` → `ExperienceList coordination` | Decisão da Coordenação (C-09, C-12, C-13): grava `state`, `conditions`, `family`, `participation`, `response`, `offerId`, além de `history[0] = {estado anterior…, transition}` |
| `presentations[]` + `PresentationForm` (`presentation:<pessoa>:<id>`) | `experiences.tsx`; aberto pela P-07 | Preparação: `song`, `composer`, `arrangement`, `duration`, `eventDate`, `formation`, `members`, `roles`, `preparation`, `accompaniment`, `care`, `reason`, `author`, `version`, `previous` (versões) |
| `performance:<id>` (RecordForm `onSave`) | `experiences.tsx` (Coordenação) | Realização: `presentations[].preparation = "Realizada"` e um registro em `lessons[]` com `focus: "Experiência realizada · <música>"` e presença por participante |
| `RecitalLayers`, `RecitalTransition` | `experiences.tsx` | Leitura das seis camadas e do histórico com transições (só com `recital`) |
| `attention()` | `domain/selectors.ts` | Pendência "Informar repertório do Recital" (P-07) |
| `event(…)` | `domain/records.ts` | Eventos: "Indicação enviada", "Decisão da experiência", "Apresentação preparada", "Experiência realizada" |
| Exportações CSV | `experiences.tsx` | Participantes confirmados e apresentações (C-12) |

### 5.3 Mapa valor atual → camada semântica

| Valor atual (persistido) | Campo | Camada |
|---|---|---|
| "Apto para esta edição" | `indications.reading` | 1 · Leitura pedagógica (professor) |
| "Apto com acompanhamento" | `indications.reading` | 1 · Leitura pedagógica |
| "Continuar em preparação para outra oportunidade" | `indications.reading` | 1 · Leitura pedagógica (**não** é a preparação da camada 5) |
| "Avaliar com a Coordenação" | `indications.reading` | 1 · Leitura pedagógica |
| `contribution`, `evidence`, `care`, `author`, `date` | `indications` | 1 · Leitura pedagógica (fundamentos da indicação) |
| "Em análise" | `indications.state` | 2 · Decisão da Coordenação (valor inicial) |
| "Pedir complemento" | `indications.state` | 2 · Decisão da Coordenação |
| "Favorável" | `indications.state` | 2 · Decisão da Coordenação (**não** confirma participação) |
| "Continuar em preparação" | `indications.state` | 2 · Decisão da Coordenação: o aluno segue em preparação pedagógica (**não** é a preparação da apresentação da camada 5) |
| "Não" / "Sim" | `indications.conditions` | 2 · Decisão da Coordenação (condições institucionais conferidas) |
| texto livre | `indications.response` ("Orientação / justificativa") | 2 · Decisão da Coordenação. **Compartilhado com o professor** como "Devolutiva da Coordenação" na P-07 (contrato existente) |
| "Aguardando" | `indications.family` | 3 · Resposta da família |
| "Confirmou interesse" | `indications.family` | 3 · Resposta da família (**não** é aprovação pedagógica) |
| "Não participará" | `indications.family` | 3 · Resposta da família |
| "Não se aplica" | `indications.family` | 3 · Resposta da família |
| "Não confirmada" | `indications.participation` | 4 · Confirmação de participação (valor inicial) |
| "Confirmada" | `indications.participation` | 4 · Confirmação: o aluno está incluído nesta edição |
| "Cancelada" | `indications.participation` | 4 · Confirmação (participação cancelada) |
| "Em preparação" · "Repertório definido" · "Em ensaio" · "Pronto para apresentação" | `presentations.preparation` | 5 · Preparação da apresentação |
| música, autoria, arranjo, duração (≤ 180 s), data, formação, participantes e funções, acompanhamento, cuidados | `presentations` | 5 · Preparação da apresentação |
| "Realizada" | `presentations.preparation` | 6 · Realização |
| "Presente" / "Ausente" + observação individual | `lessons[focus="Experiência realizada · …"].members[].presence/note` | 6 · Realização (participou / não participou, por aluno) |
| `history[]` (estado anterior + `transition`) | `indications.history` | Histórico das camadas 2 a 4 |
| `version` + `previous` + `reason` | `presentations` | Histórico da camada 5 |

**Valores citados no pedido que NÃO existem no domínio.** Não foram criados:

- "Apto" isolado;
- "Ainda não apto";
- "Não avaliado";
- "Não indicado nesta edição";
- "Sem retorno";
- "Ausência" como estado da indicação.

Os equivalentes reais estão no mapa acima: por exemplo, "Continuar em preparação" (decisão) e "Ausente" (presença na realização).

### 5.4 Histórico das decisões (autoria, data, anterior → posterior e justificativa)

- **Como era:**
  - Cada decisão da Coordenação já preservava o estado anterior (`history` com o snapshot da indicação). Não havia sobrescrita silenciosa.
  - Porém o snapshot não dizia **quem** decidiu, **quando** nem **o que mudou**.
- **O que foi acrescentado:** cada item do `history` passou a ter `transition`:
  ```
  transition: {
    at, author,
    changes: ["Decisão: Em análise → Favorável", "Condições: Não → Sim", …],
    justification
  }
  ```
  - `changes` lista só as camadas que mudaram: decisão, condições, família e participação.
  - Foi uma adição, sem novo estado e sem mudança dos valores existentes.
- **Onde aparece:** a C-12 mostra, em "Histórico de decisões", a data, a autoria, as transições e a justificativa. Mostra também a "Última decisão" na camada 2.
- **C-09 e C-13:**
  - usam o mesmo `onSave`, então os dados delas também passam a guardar `transition`;
  - **a tela delas não mudou** (regressão idêntica): continuam com a linha "estado · participação · devolutiva".
- **P-07:** a tela do professor lê só `state`, `participation` e `response` do histórico. Não mudou.

### 5.5 Ambiguidades de nomenclatura que continuam (decidir antes de criar estados no Stitch)

1. **"Preparação" com três sentidos:**
   - "Continuar em preparação para outra oportunidade" (camada 1);
   - "Continuar em preparação" (camada 2);
   - "Em preparação" (camada 5).
   - A C-12 agora explica isso na camada 5 ("Não se confunde com 'Continuar em preparação' das camadas 1 e 2"), mas os valores persistidos continuam iguais.
   - **Sugestão para decidir:** no redesign, exibir a decisão da camada 2 como "Não participa desta edição · seguir preparando", sem renomear o dado.
2. **Um campo para duas camadas:** `presentations.preparation` guarda a preparação (camada 5) e a realização ("Realizada", camada 6). A separação é feita na leitura.
3. **`indications.state` compartilhado:** também é a decisão das demais experiências (C-09 e C-13).
4. **Campo "Orientação / justificativa" (`response`) compartilhado:** o mesmo texto é a justificativa da decisão e a devolutiva mostrada ao professor na P-07.
   - É diferente da C-03, onde agora há separação.
   - Separar aqui mudaria a P-07 congelada.
   - Fica registrado para decisão.
5. **Uma decisão, várias camadas:** o formulário da C-12 grava as camadas 2 a 4 num único ato (campos agrupados por camada). A independência é garantida porque:
   - cada campo é próprio;
   - só o que muda aparece em `transition.changes`;
   - há teste verificando que nenhuma camada muda outra.
   - Separar em formulários por camada é uma decisão de interação para o Stitch.

## 6. Pendências para produção real

1. **Backend:** autenticação, autorização por perfil no servidor e auditoria confiável.
   - Hoje o estado fica na `sessionStorage` e o parâmetro `acting` é só demonstração.
   - A restrição "só a Coordenação" das justificativas da C-03 é **uma projeção de interface** (`publicLog`). Em produção, ela precisa ser garantida pelo servidor.
2. **Integração Emusys:** matrícula, etapa IM, agenda e vínculos. A documentação da API ainda precisa ser obtida.
3. **Governança de dados sensíveis:** permissões e retenção para as justificativas institucionais (C-03) e para o Singular (C-11).
4. **Recital:** decidir as ambiguidades 1 a 5 de §5.5 antes de criar novos estados no Stitch.
5. **Portal legado de referência** (`dist/*.js`): mantém a "Nota interna" antiga, só como referência histórica. Não faz parte do Portal Next.
6. **Lint:** não há ESLint configurado no projeto. A verificação estática é o `tsc --noEmit` em modo strict, mais o Prettier nos arquivos alterados.

### Pendências resolvidas nesta rodada

- **C-03 "Nota interna"** (pendência 3 da rodada 1): resolvida em §3.
- **C-05 histórico sem MISA** (pendência 4 da rodada 1): resolvida em §4.
- **C-12 histórico sem autoria e transição:** resolvida em §5.4.
