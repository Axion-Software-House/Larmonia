# Incorporação das telas P finais do Stitch — P-16, P-18 e P-19 (bloco final P)

Data: 27/09/2026. Situação: **P-18 e P-19 incorporadas e APROVADAS (congeladas). P-16 funcionalmente aprovada; refinamento de hierarquia visual aplicado (item 10), aguardando revisão.** P-17 não é tela: continua integrada à Jornada (P-03). Nenhuma tela C foi alterada.

## 1. Estado oficial e base

- **Decisão oficial:** P-01 a P-15 estão incorporadas e **APROVADAS** (P-03, P-04, P-08, P-09, P-10, P-12 e P-15 também refinadas) e ficam **congeladas**.
- **Base:** `Portal_Larmonia_P15_Refino_2026-09-27.zip`, commit `c787cbb`.
  - HEAD inicial: `17c667f` ("Registra aprovação de P-13, P-14 e P-15"). A árvore estava limpa.
- **Referências (Parte 03):**
  - `p16_evolu_o_da_crian_a_misa` e `_desktop`
  - `p09_agenda_do_professor` e `_desktop`: **pertencem à P-18 (Agenda)**, apesar do nome interno "p09". A P-09 (Relatório) não foi tocada.
  - `p19_planejar_aula` e `_desktop`

## 2. Inventário (antes × Stitch)

| Tela | Antes | Stitch final |
|---|---|---|
| P-16 | Identidade; cartão da etapa; 6 referências em acordeão com "Registrar observação"; histórico por referência | Cabeçalho da criança com etapa; síntese; dimensões MISA com tríade Resposta/Mediação/Próximo convite; histórico cronológico com filtro por dimensão; "Registrar observação" recolhido |
| P-18 | Barra de dia; faixa da semana; lista expansível | Semana de segunda a sábado com contagem de aulas; filtro Todas/Individual/Turmas e duplas; cartões com horário, etiquetas, ação principal e "Abrir jornada"; painel de contexto da substituição |
| P-19 | Identidade, chips, base à esquerda e formulário | Cabeçalho da aula futura com privacidade; referências consultivas à esquerda; plano da aula (4 campos) à direita; barra de salvar |

## 3. Decisão da Direção sobre a P-16 (27/09/2026)

A definição pedagógica mais recente prevalece sobre a limitação da base antiga. Com isso:

- **Observação:** passa a permitir:
  - Dimensão(ões) MISA (Movimento, Interação, Som, Acolhimento), opcional;
  - Referência observada: uma das **6 referências oficiais** da etapa, preservadas;
  - Resposta observada;
  - Mediação;
  - Próximo convite, opcional.
- **Sem classificação:** nenhuma dimensão é nível, nota, score ou percentual. Nenhuma é obrigatória, e elas não funcionam como checklist.
- **Registros antigos:** não são migrados. Continuam válidos sem dimensão e sem próximo convite, e aparecem como "Não registrado".
- **Filtro por dimensão:** considera só as observações que têm a marcação.
- **Próximo convite:** não é tarefa, meta nem pendência (não entra em `attention()`).

## 4. Arquivos

- **Novos:**
  - `features/professor/evolution-view.tsx` (P-16)
  - `features/professor/agenda-view.tsx` (P-18)
  - `features/professor/plan-view.tsx` (P-19)
  - `styles/p16-p19.css`
  - este documento
- **Alterados:**
  - `templates/screen-page.tsx`: P-16, P-18 e P-19 usam as novas telas e têm título próprio.
  - `organisms/record-form.tsx`: nova opção `display: "checks"` (marcações múltiplas opcionais, só na variante Stitch), sem efeito nas outras telas.
  - `features/professor/overview.tsx`: saiu a `ProfessorAgenda` antiga (a P-01 não muda).
  - `features/professor/planning.tsx`: saiu a apresentação antiga `LessonPlan`. Continuam `plannable`, `planFor`, `plans`, `planFields`, `PlanTopics` e `NextPlanSummary`, esta usada na P-03 congelada.
  - `app/layout.tsx` e `prototipo/entry.tsx`: importam o CSS novo.
- **Reutilizados:**
  - `RecordTop`, `RecordTitle`, `SoftChip`, `Avatar`, `RecordForm` (stitch)
  - `lessonAttention`, `schedule`, `weekdays`, `moveDay`, `teacherOf`
  - `plannable`, `planFor`, `PlanTopics`
  - os filtros em chips (`lp-pend-filters`)
- **Sem alteração:** a `Evolution` antiga em `learning.tsx` continua existindo só dentro da P-08/C-08 de crianças da Iniciação Musical (tela congelada). Grava no mesmo registro e preserva os campos novos.

## 5. P-16 — Evolução da Criança (MISA)

- **Etapa:** vem da matrícula (IM1/IM2/IM3 no núcleo da Jornada). Não há seletor de etapa.
- **Página:**
  - Cabeçalho com a criança, a etapa (resumo e faixa de idade), o instrumento e o professor.
  - Cartão da etapa com o foco do Momento Atual (quando existe), as 4 dimensões MISA e o aviso de documentação descritiva e não classificatória.
- **Referências:** as 6 da etapa aparecem em acordeão, com a última observação (tríade) e a quantidade de registros. Quando não há registro, a referência mostra "Ainda não observada", sem pendência.
- **Registrar observação:**
  - Fica recolhido; o professor escolhe a referência e preenche data, dimensões (opcional), resposta, mediação (opcional, como antes) e próximo convite (opcional).
  - Há conferência antes de salvar. A data não pode ser futura.
- **Edição:** só da observação do próprio autor, com checagem de versão. A versão anterior é preservada, incluindo dimensões e próximo convite.
- **Histórico:**
  - Cronológico, com filtro por dimensão (contagens só das observações marcadas).
  - Detalhes sob demanda: mediação, próximo convite, etapa, versões e "Editar".
  - As etapas anteriores ficam separadas.
- **Separação da P-08:** não cria mapa nem usa níveis.

## 6. P-18 — Agenda

- **Dias:** a semana vai de segunda a sábado. Domingo não entra, e as setas saltam de semana em semana. A data livre continua disponível ("Consultar data").
- **Dia escolhido:** fica em `state.professor.date` (mesma regra), e o filtro de formato fica no rascunho `agenda-view`.
- **Ocorrências:** só as reais de `schedule()`: individual, dupla e turma.
- **Aula cancelada:** etiqueta "Aula cancelada", horário e nome riscados e ícone próprio (não depende só de cor). Fica apenas "Abrir jornada", sem ação incompatível.
- **Substituição:** etiqueta e borda próprias; a ação leva à **P-10 da ocorrência**. O painel "Contexto da substituição" mostra aluno, titular e orientação da Coordenação, mas nunca o plano do titular.
- **Pendências:** vêm de `lessonAttention()` (a mesma fonte da P-01/P-11). "Registrar aula" leva à P-04 da ocorrência. As demais ficam em "Precisa da sua atenção".
- **Planejamento:** "Planejar aula" ou "Consultar planejamento" (P-19 da ocorrência) só aparece para aula futura planejável. Nada é gerado automaticamente.
- **Retorno:** o dia e a posição da lista são preservados ao voltar da P-03, P-10 ou P-19.
- **Sem:** percentual, meta ou produtividade. A contagem de aulas por dia só descreve a rotina.

## 7. P-19 — Planejar aula

- **Plano opcional por ocorrência futura (`plannable`):** não gera pendência nem percentual.
- **Contexto:** aula futura (data e horário), modalidade, individual ou grupo com participantes, autor e "Trocar aula" (só entre ocorrências planejáveis reais).
- **Privacidade:** o plano é privado do professor autor. Não há botão de compartilhar, e a P-10 e a Agenda não expõem o plano de outro autor.
- **Campos:** os 4 oficiais. Objetivo e Atividades só são obrigatórios ao salvar, com conferência antes.
- **Rascunho:** o mesmo da base, "Rascunho preservado ao sair desta tela". Não há autosave novo.
- **Versões:** v1, v2… com a anterior preservada; o histórico fica sob demanda.
- **Revalidação e conflito:** as mesmas de antes (situação/participantes e versão).
- **Referências consultivas:**
  - Momento Atual (com link para a P-05);
  - continuidade da aula anterior (P-04) ou orientação da aula;
  - orientações do Singular;
  - referências individuais dos outros participantes, sob demanda.
  - Ficam abertas no computador e recolhidas no celular e no tablet.
- **Nada é pré-preenchido:** a base antiga copiava o foco do Momento Atual e a continuidade para os campos. Isso foi retirado conforme a regra "não gerar plano automaticamente; o professor é autor".
- **Planejar não é registrar:** salvar não cria registro de aula nem altera Momento Atual ou mapa.
- **Aula cancelada ou passada:** não pode ser planejada; um plano existente fica somente para consulta.
- **Aula coletiva:** um plano por ocorrência coletiva ("Vale para toda a aula").

## 8. Diferenças remanescentes

**Sem fonte real (não implementado):**

1. P-16: "Pergunta norteadora", "Núcleo Kids", "colaboração Prof.ª Vitória" e textos de síntese.
2. P-18:
   - "Acontecendo agora", "Agora na sala" (a base não tem hora real);
   - "Intervalo pedagógico & Almoço";
   - "Finalizada há 1h";
   - "Nível 1" no subtítulo;
   - "Cancelada pelo responsável (Aviso prévio)" (a base só tem o estado "Cancelada");
   - "Recomendação para hoje".
3. P-19:
   - "Salvar rascunho" e "Descartar rascunho" (o rascunho da base é automático);
   - "Rascunho salvo às 10:42";
   - "Modo edição";
   - contagem de caracteres;
   - chips de repertório ("66 BPM");
   - "Planejar com flexibilidade";
   - "apontamentos para inspiração".

**Diferenças visuais escolhidas:**

4. Duas colunas a partir de 1200 px, como nas telas anteriores.
5. No celular, a Agenda mostra o painel de substituição depois da lista, e o resumo "Neste dia" fica oculto (as mesmas informações estão nos cartões).

## 9. Testes

- **Checagens automáticas:**
  - `npm run typecheck`, `npm run build`, `npm test` e `npm run test:legacy`: ok. Os contratos continuam valendo: P-16 IM1/IM2/IM3 (`evolution:`), P-19 (`plan:`, situação e conflito) e agenda sem domingo.
  - O projeto não tem ESLint. `prettier --check` nos arquivos alterados: ok.
- **Navegador (Playwright), `qa_p16_19.py`, 50 de 50 verificações:**
  - **P-16:**
    - etapa pela matrícula, 6 referências e 4 dimensões;
    - sem nível, percentual ou promoção;
    - histórico, registro antigo preservado sem dimensão;
    - filtro por dimensão;
    - resposta obrigatória, dimensões e próximo convite opcionais;
    - autoria, versão na edição, sem mapa;
    - volta à P-03.
  - **P-18:**
    - segunda a sábado e ocorrências reais;
    - cancelada (texto e risco, sem ação);
    - P-10 da ocorrência e pendência igual à soma dos cartões;
    - "Registrar aula" → P-04;
    - filtro preservado e navegação por semana;
    - P-19 e volta com a posição;
    - P-03 e volta no mesmo dia.
  - **P-19:**
    - contexto, 4 campos sem pré-preenchimento e obrigatoriedade só ao salvar;
    - consulta de referência e volta com o rascunho;
    - plano coletivo único com autor;
    - não cria registro nem muda Momento/Mapa;
    - v2 com a anterior e histórico;
    - sem pendência;
    - substituto sem o plano privado;
    - cancelada bloqueada e passada só para consulta.
  - Celular sem rolagem lateral e sem erros na página.
- **Regressão dos blocos anteriores:**
  - P-13 a P-15: 53 de 53.
  - P-10 a P-12: 31 de 31.
  - P-07 a P-09: 33 de 33.
  - P-04 a P-06: 23 de 24; a falha é a mesma diferença de maiúsculas no próprio teste, já conhecida.
- **Larguras 360, 390, 768, 900, 1024, 1200, 1280 e 1440:** sem rolagem horizontal.
- **Regressão pixel a pixel contra `17c667f`, em 390 e 1280:** idênticas.
  - P-01 a P-15, com as variantes (P-03g, P-04g, P-06s/n, P-10 com ocorrência) e as variantes de Iniciação Musical (P-03, P-08 e C-08 da Lia)
  - S-01
  - C-01, C-03, C-05, C-07, C-09, C-10, C-11, C-12, C-13, C-14

## 10. Refinamento da P-16: hierarquia MISA

27/09/2026. A Direção aprovou P-18 e P-19 e aprovou a P-16 funcionalmente, com ajuste pedido só na hierarquia visual. Domínio, formulário, histórico, autoria e versões não mudaram. P-01 a P-15, P-18 e P-19 não foram tocadas.

- **Leitura principal:** logo após a criança e a etapa vem a seção **Dimensões MISA** (Movimento, Interação, Som, Acolhimento).
  - Cada dimensão mostra a **observação real mais recente marcada com ela**: data, referência, autor e a tríade Resposta observada / Mediação / Próximo convite.
  - O botão "Ver observações (n)" filtra o histórico por aquela dimensão.
  - Sem registro, a dimensão mostra o estado neutro "Ainda sem observação marcada nesta dimensão.", sem pendência.
  - Não há resumo gerado: só o conteúdo registrado.
- **Camada secundária:** o bloco recolhido "Referências da etapa IMx · n observadas · m ainda sem registro". Ao abrir, mostra exatamente as 6 referências oficiais, com a última observação e "Registrar observação nesta referência", como antes.
- **Histórico:** registros antigos sem dimensão aparecem como "Dimensão não registrada", sem inferência. Filtro, versões e edição continuam.
- **Formulário:** sem mudança funcional.
- **Celular:** dimensões recolhidas ("toque para ver"), como na referência.
- **Validação:**
  - typecheck, build, `npm test`, `npm run test:legacy` e `prettier --check`: ok.
  - `qa_p16_19.py`: 57 de 57, com sete verificações novas de hierarquia, observação mais recente por dimensão, estado neutro, referências recolhidas com contagem, "Ver observações" e "Dimensão não registrada".
  - Larguras 360 a 1440: sem rolagem horizontal.
- **Regressão pixel a pixel contra `5466a6a`, em 390 e 1280:** idênticas.
  - P-01 a P-15, P-18, P-19
  - Variantes (P-03g, P-04g, P-06s e P-08 da Lia)

## 11. Aprovação final e fechamento do conjunto P

27/09/2026: a Direção aprovou a P-16 (incorporada e refinada), a P-18 e a P-19 (incorporadas), que ficam **congeladas**. Base: commit `39e039b`.

Com isso, o conjunto de telas P do perfil Professor está **completo, aprovado e congelado**:

- P-01 a P-16, P-18 e P-19;
- P-17 integrada à Jornada (P-03), sem tela própria.

As telas C ainda não foram alteradas e começam a partir desta base.
