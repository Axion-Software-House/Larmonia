# Incorporação das telas P finais do Stitch — P-04, P-05 e P-06

Data: 26/09/2026. Situação: **P-04, P-05 e P-06 incorporadas (incorporação parcial, com diferenças registradas abaixo); aguardando revisão.** P-07 em diante não foram alteradas. P-01, P-02 e P-03 (aprovadas) sem regressão.

Regra: Portal = fonte de verdade funcional; tela final do Stitch = fonte de verdade visual.

## 1. Estado inicial

- Base: HEAD `4b6a505` (tag `p01-p03-aprovadas`), sobre `f95dba1` — mesmo conteúdo do ZIP `Portal_Larmonia_P02_P03_Stitch_2026-09-26`. Árvore limpa.
- Antes de mudar: build da base guardado para comparação pixel a pixel.

## 2. Inventário curto (antes × Stitch)

| Tela | Antes | Stitch final |
|---|---|---|
| P-04 | Cabeçalho antigo; identidade simples; chips de data/hora; acordeões "Planejamento" e "Continuidade anterior"; três blocos de campos em coluna única; barra "Conferir registro"; histórico de versões e link de volta no fim | Caminho + "Voltar para a Jornada"; título com etiqueta de rascunho; cartão de identidade com Data/Docente/Modalidade; grade 2/3 + 1/3: seções numeradas (1 Trabalho realizado, 2 Leitura da aula, 3 Estratégias e apoios, 4 Continuidade) e painéis Aula anterior, Planejamento prévio, Apoio pedagógico; barra de ações fixa. Celular: acordeões de contexto antes do formulário, seções com marcador colorido, botões de largura total no fim |
| P-05 | Identidade; acordeão "Registros desde a última revisão"; formulário de seis campos sempre aberto | Voltar + caminho; título com "Síntese vigente" e última revisão; síntese em blocos de leitura; decisão docente; registros recentes e histórico de sínteses na lateral |
| P-06 | Identidade; lista de pedidos em cartões antigos; pedido novo em duas etapas; acompanhamento com conversa | Caminho + voltar; título com ícone; pedido ativo com faixa de situação, assunto, última mensagem e ações; "Precisa de apoio sobre outro tema?"; histórico de apoios e Momento Atual na lateral. Celular: coluna única, novo pedido em cartão tracejado, históricos recolhidos |

## 3. Arquivos

Novos: `components/molecules/record-layout.tsx` (RecordTop, RecordTitle, SoftChip, RecordIdentity, ContextPanel), `features/professor/record-views.tsx` (apresentação da P-04 e da P-05), `styles/p04-p06.css`, este documento.

Alterados: `components/organisms/record-form.tsx` (variante **opt-in** `variant="stitch"`; sem ela a saída é a mesma de antes), `features/professor/records.tsx` (LessonRecord separa P-04 da P-10; salvamento extraído sem mudar regra; MomentRecord usa a nova apresentação), `features/professor/support.tsx` (P-06 redesenhada, mesma lógica), `infrastructure/use-back.ts` (parâmetros de fallback e endereço de origem, compatível com o uso anterior), `templates/screen-page.tsx` (P-04/05/06 desenham o próprio cabeçalho), `app/layout.tsx` e `prototipo/entry.tsx` (nova folha).

## 4. Componentes

Um único sistema de formulário para as três telas: a variante Stitch do `RecordForm` (seções numeradas, campos, escolhas visíveis, barra de ações) e as mesmas classes `.lp-form` usadas no formulário do pedido de apoio e no retorno do professor.
Reutilizados: shell, tokens, `Icon`, `Avatar`, `Crumbs`, `useBack`, `lp-link`, `lp-dot`, `ds-label`, `Field`/`TextArea`/`Select`, `ConfirmDialog`, `SupportTimeline`, `JourneyHistory`, `LessonVersionTopics`, `PlanTopics`/`planFor` (P-19 inalterada).
Novos: `RecordTop` (retorno pela trilha real, com rótulo da origem: Jornada, Pendências, Agenda…), `RecordTitle`, `SoftChip`, `RecordIdentity`, `ContextPanel` (painel aberto no computador, acordeão no celular).

## 5. P-04 — Registrar aula

- Mesmos campos, nomes, obrigatoriedade, rascunho (`lesson:<ocorrência>`), conferência, versões e autoria. Só mudam agrupamento e textos de ajuda.
- 1 Trabalho realizado: confirmação de realização (quando a Agenda ainda não marca a aula), foco, o que foi trabalhado.
- 2 Leitura da aula: participação com os estados oficiais "Não informada / Presente / Ausente" como escolhas visíveis (mesmos valores; mesma validação que exige Presente ou Ausente) e observação. Nota orientadora: linguagem observável, sem notas, escores ou nível. Em dupla/turma: registro comum + bloco por participante; a observação individual é opcional ("só quando necessário"). Nenhum nível ou conclusão coletiva.
- 3 Estratégias e apoios (opcional): o campo livre existente. Os chips do Stitch não foram criados (não há lista oficial).
- 4 Continuidade pedagógica: "O que retomar" (continua opcional, como na base) e, na correção, "Motivo da correção" (obrigatório).
- Lateral: Continuidade anterior (foco, orientação deixada para hoje, trabalho sob demanda); Planejamento prévio só quando existe plano do autor para a ocorrência — consulta, com o aviso "o registro reflete o que realmente aconteceu"; nada é copiado para o registro nem marcado como feito. Apoio pedagógico: pedidos em acompanhamento e acesso à P-06, sem alertas automáticos. Versões do registro quando houver.
- Salvar a aula não altera o Momento Atual nem a Jornada além do que já fazia (evento de registro). Conflito de versão e edição só pelo autor continuam.
- A P-10 (substituição), que compartilha o componente, renderiza exatamente como antes (comparação pixel a pixel idêntica).

## 6. P-05 — Momento Atual

- Síntese vigente em leitura: os seis campos oficiais nos três tópicos (Direção da jornada, Trabalho em desenvolvimento, Continuidade), com versão, data e autoria.
- Revisão docente: "Revisar Momento Atual" abre o mesmo formulário (mesmos campos obrigatórios, rascunho `moment:<jornada>`), conferência e **nova versão**; a anterior vai para o histórico. Um rascunho em andamento reabre a revisão.
- Etiqueta "Revisão pendente" com o mesmo critério da pendência existente (não confirmado ou data de revisão vencida).
- Lateral: aulas registradas desde a última revisão (resumo sob demanda), todos os registros da jornada (o mesmo conteúdo de antes) e link para a Linha do tempo; Histórico de sínteses com as versões anteriores.
- Nada é calculado para a P-08; nenhum campo novo.

## 7. P-06 — Pedido de apoio

- Lista: pedidos em acompanhamento (situação real, assunto, início, última mensagem pública, próximo passo) com "Abrir acompanhamento"; cartão "Novo pedido de apoio"; histórico de pedidos encerrados; Momento Atual para consulta.
- Pedido novo: as mesmas duas etapas, assuntos oficiais, estratégias, "Prioridade percebida" (campo já existente da percepção do professor), contexto adicional, conferência. O contexto da jornada (aluno, jornada, professor) é mostrado; nada é preenchido automaticamente além disso.
- Regra de pedido ativo duplicado preservada (mensagem do domínio na conferência).
- Acompanhamento: situação, responsável e data de retorno definidos pela coordenação (já existentes), conversa pública, contexto do pedido, retorno/complemento do professor. Após enviar, o pedido entra no fluxo institucional existente ("Aguardando orientação").
- Sem SLA, protocolo, severidade, criticidade ou chat. Não mistura com P-14 nem suporte técnico.

## 8. Navegação

P-03 → P-04/P-05/P-06 → "Voltar para a Jornada do Aluno" volta à mesma jornada. Vindo de Pendências, o botão diz "Voltar para Pendências" e retorna para lá. Depois de enviar um pedido novo, voltar leva à lista de pedidos (não ao formulário vazio). O link "Voltar à jornada"/"Voltar à jornada do grupo" continua na barra de ações da P-04.

## 9. Diferenças remanescentes

Sem fonte real na base (não implementado):
1. P-04: matrícula, polo/semestre, foto; contador de caracteres; chips de estratégias; campo geral "O que funcionou" (a base tem observação por participante); "Cancelar e descartar" e "Salvar rascunho" (o rascunho já é automático — mostrado como "Rascunho preservado").
2. P-05: cinco blocos com "Estratégias que vêm funcionando" em chips (a base tem seis campos oficiais em três tópicos); ação separada "Manter Momento Atual" — manter é revisar e concluir sem mudanças, gerando nova versão; cartão da orientação da coordenação (fica na P-03/P-12); "Ciclo".
3. P-06: "Trilha pedagógica"; tempo decorrido ("há 4 dias"); rótulos de estado do Stitch (usa as situações reais).

Diferenças visuais escolhidas:
4. Duas colunas a partir de 1200 px (como P-01 a P-03); entre 851 e 1199 px os painéis de contexto ficam em grade acima do formulário.
5. Campos sem borda como no Stitch no computador; no celular com borda, como a referência mobile.
6. P-05: o formulário fica recolhido até "Revisar Momento Atual" (divulgação progressiva).

## 10. Testes

- `npm run typecheck`, `npm run build`, `npm test`, `npm run test:legacy`: ok. Lint: sem ESLint no projeto; `prettier --check` nos arquivos alterados ok.
- Navegador (Playwright): registro salvo v1 com participação, conferência, modo de correção exige motivo, dupla com bloco por participante e confirmação de realização, plano só para consulta, P-04 não altera o Momento Atual, P-05 salva v2 e mostra versão vigente, P-06 bloqueia duplicado, cria pedido e registra complemento; retorno P-03 ↔ P-04/05/06 e P-11 → P-04 → P-11; teclado no celular esconde a navegação inferior.
- Larguras 360, 390, 768, 900, 1024, 1200, 1280, 1440 (P-04 individual e dupla, P-05, P-06 lista, acompanhamento e novo): sem rolagem horizontal.
- Regressão pixel a pixel contra a base aprovada (390 e 1280): P-01, P-02, P-03 (individual e grupo), P-07, P-08, P-09, P-10, P-11, P-12, P-13, P-14, P-15, P-16, P-18, P-19, C-01, C-03, C-05, C-11, C-14 — todas idênticas.

## 11. Refinamento de densidade da P-04 (26/09/2026, 2ª rodada)

Pedido: aproximar densidade e ritmo vertical da referência, sem mudar função.

- Estratégias e apoios: o campo livre continua (sem chips); começa com uma linha (44 px, antes ~115 px) e cresce com o conteúdo.
- Leitura da aula / observação: começa com ~2 linhas (76 px) e cresce com o conteúdo.
- Continuidade pedagógica: 88 px no computador e 76 px no celular, crescendo com o conteúdo.
- Crescimento por `field-sizing: content` (limite de 22rem, depois rolagem; redimensionamento manual mantido). Navegadores sem esse recurso mantêm a altura anterior.
- Altura total da página: 1280 px 1921 → 1777; 390 px 2468 → 2312.
- Nenhum campo, regra, rascunho ou versão alterado; "O que foi trabalhado" sem mudança. P-01, P-02, P-03, P-05, P-06 e P-10 idênticas pixel a pixel antes/depois (390 e 1280). P-07 em diante não alteradas.

## 12. Aprovação

26/09/2026 — Direção: P-04 (incorporada e refinada em densidade), P-05 e P-06 incorporadas e **aprovadas**; bloco congelado (base `3a103f2`). A diferença de altura remanescente da P-04 decorre de conteúdo funcional real e foi aceita. Aprovadas também as decisões de não inventar chips de estratégias, não fabricar planejamento, não criar botão falso de rascunho e não remover conteúdo real para igualar alturas.

Regra aprovada para os próximos blocos: fidelidade ao Stitch = reproduzir a arquitetura visual sem fabricar dados, estados, taxonomias ou funcionalidades. Quando a base tem mais conteúdo que o exemplo, preservar função e hierarquia, usar divulgação progressiva e aceitar diferença de altura justificada.
