# Incorporação das telas P finais do Stitch — P-10, P-11 e P-12

Data: 27/09/2026. Situação: **P-11 incorporada e APROVADA (congelada). P-10 e P-12 funcionalmente aprovadas; refinamento de densidade e progressive disclosure aplicado (item 10), aguardando revisão.** É uma incorporação parcial: as diferenças que restaram estão listadas no item 8. P-13 em diante não foi alterada. P-01 a P-09 estão congeladas e seguem idênticas pixel a pixel.

## 1. Estado inicial

- Base oficial: `Portal_Larmonia_P08_P09_Refino_2026-09-26.zip`. HEAD inicial `2cec04c` (aprovação de P-07/P-08/P-09, tag `p07-p09-aprovadas`), árvore limpa. P-01 a P-09 aprovadas e congeladas.
- Referências usadas (Parte 02):
  - `p10_substitui_o` (celular) e `p10_substitui_o_desktop`
  - `p11_pend_ncias_1` e `p11_pend_ncias_2` (dois estados da mesma tela no celular) e `p11_pend_ncias_desktop`
  - `p12_orienta_es` (celular) e `p12_orienta_es_desktop`

## 2. Inventário curto (antes × Stitch)

| Tela | Antes | Stitch final |
|---|---|---|
| P-10 | Cabeçalho antigo; identidade; chips; continuidade anterior; formulário da P-04 antiga | Cartão da autorização (substituição pontual, acesso temporário, titular × substituto, data, horário e sala); continuidade pedagógica em síntese; registro próprio do substituto na coluna lateral |
| P-11 | Grade de cartões iguais ("Abrir pendência"), filtro por tipo e lista de rascunhos | Contagem, busca e filtros em chips; grupos; cartões com tipo, pessoa, contexto e ação específica |
| P-12 | Lista de cartões ("Consultar orientação") que levava à P-06 | Lista à esquerda e detalhe à direita: orientação vigente, próximo passo, pedido original, histórico e resposta à Coordenação. No celular, o item selecionado se expande no lugar |

## 3. Arquivos

- **Novos:**
  - `features/professor/substitution-view.tsx` (P-10)
  - `features/professor/pending-view.tsx` (P-11)
  - `features/professor/orientations-view.tsx` (P-12)
  - `styles/p10-p12.css`
  - este documento
- **Alterados:**
  - `features/professor/records.tsx`: a P-10 usa `SubstitutionView`; campos, validações e salvamento continuam os mesmos, e a apresentação antiga da P-10 foi removida.
  - `features/professor/support.tsx`: `TeacherReply` passou a ser exportado para a P-12, sem outra mudança.
  - `components/molecules/record-layout.tsx`: `RecordTop` ganhou `fallbackScreen`; o padrão continua sendo a Jornada.
  - `templates/screen-page.tsx`
  - `app/layout.tsx` e `prototipo/entry.tsx`

## 4. P-10 — Substituição

- **Autorização:** o cartão mostra aluno (ou dupla/turma com os participantes), modalidade, professor titular (regra existente `teacherOf`), substituto ("você"), data, horário e sala.
- **Acesso temporário:** mostra "Acesso temporário até dd/mm" quando a transição da Coordenação (C-14) tem data de fim. Sem transição registrada, mostra "Acesso restrito a esta aula". A orientação de continuidade da Coordenação aparece quando existe.
- **Continuidade (só síntese):** foco do Momento Atual, última aula (trabalho sob demanda), continuidade registrada pelo titular e estratégias do Momento Atual. Não duplica P-03, P-05, P-12 nem P-13.
- **Planejamento privado:** o planejamento do titular (P-19) **não é exibido**, com aviso explícito. Na base ele já não era mostrado na substituição.
- **Registro próprio:** mesmos campos e regras da base, sem campo inventado. Inclui presença, foco, "O que foi realizado", observação, estratégias, "Continuidade para o professor titular" e motivo da correção. Autoria do substituto, mesma ocorrência e mesma Jornada, versões e vínculo em `approved.substitution`. O registro do titular não é alterado.
- **Dupla/turma:** registro comum e um bloco por participante (presença + observação individual opcional), como na P-04.
- **Estados, só os derivados da base:** "Aula agendada", "Aguardando registro" (aula realizada sem registro) e "Registro salvo · versão n".
- **Retorno:** Agenda → P-10 → "Voltar para a Agenda", mantendo a ocorrência. O link "Voltar à jornada" já existia e foi mantido.

## 5. P-11 — Pendências

- **Fonte única:** `attention()`, a mesma da P-01 e dos fluxos. A contagem é idêntica nas duas telas, e a pendência some quando o fluxo de origem é concluído. Não existe "marcar como resolvido".
- **Tipos e filtros:** agrupados pelo fluxo de origem (Registros de aula, Orientações e pedidos, Relatórios, Nivelamento, Momento Atual, Experiências). A contagem de cada filtro vem dos itens reais. A busca guarda o mesmo rascunho de filtros de antes.
- **Densidade:** cada grupo mostra 3 itens e oferece "Mostrar mais n" (os demais continuam acessíveis). A paginação só aparece se houver mais de uma página.
- **Ação específica em cada cartão:** Registrar aula, Responder orientação, Complementar pedido, Ajustar relatório, Revisar mapa, Revisar Momento Atual, Informar repertório. Todas abrem o fluxo de origem com os mesmos parâmetros.
- **Novas orientações para leitura:** recolhidas e **não contadas** como pendência, como no Início.
- **Rascunhos em andamento:** "Retomar rascunho" abre exatamente o mesmo registro.
- **Celular:** as duas referências são estados da mesma tela (lista completa e lista filtrada), sem rotas extras. Comparações: estado 1 = "Todas"; estado 2 = filtro "Registros de aula".

## 6. P-12 — Orientações

- **Fonte:** pedidos de apoio com orientação pública da Coordenação, a mesma da lista anterior.
- **Resumo visível sem abrir nada:** aluno/Jornada, assunto, orientação vigente (autor e data), próximo passo, prazo de retorno quando existe e estado.
- **Estados e filtros derivados da base:** Novas (não lidas), "Próximo passo com você", "Com a Coordenação", Encerradas.
- **Próximo passo:** vem do estado real: aplicar a orientação e registrar o retorno, enviar complemento, aguardar a Coordenação ou acompanhamento encerrado.
- **Sob demanda:** pedido original do professor e histórico do acompanhamento (autoria, data e ordem).
- **Resposta:** o mesmo formulário da P-06 ("Seu retorno" / "Complementar informações"), com a mesma regra de domínio. Não é chat.
- **Vínculos:** "Abrir pedido de apoio" leva ao mesmo caso na P-06; "Abrir jornada" leva à P-03. A P-03 continua só com a síntese.
- **Encerramento:** mostra o aviso de que encerrar não fecha a Jornada nem outros acompanhamentos.
- **Sem:** Notas Pedagógicas, anotação interna, "Salvar anotação interna" ou nota restrita da Coordenação.

## 7. Navegação

- Agenda → P-10 → Agenda.
- P-11 → fluxo de origem → P-11, com o estado atualizado.
- P-12 → P-06 (mesmo caso) → P-12.
- P-11 → rascunho → mesmo registro.

## 8. Diferenças remanescentes

**Sem fonte real na base (não implementado):**

1. P-10:
   - "Válido até às 12h00" (a base guarda só a data de fim);
   - titular real na demonstração (sem troca de docente, a base usa o professor padrão);
   - "Pós-Aula Ativo" e "Salvar rascunho" (o rascunho é automático);
   - sala e horário "Espaço" além dos da ocorrência;
   - "Consultar planejamento da aula" (privado).
2. P-10: acesso "encerrado". A base guarda a data de fim, mas não bloqueia depois dela; por isso não foi criado um estado.
3. P-11:
   - grupos "Hoje e Recentes" e "Dias Anteriores" (só os registros de aula têm data; o agrupamento é por fluxo);
   - "Urgente" e "há 5 dias" (sem urgência artificial);
   - "Histórico resolvido";
   - "Modo tudo em ordem";
   - barra de progresso;
   - "Registro geral do encontro coletivo" (não é um tipo de pendência na base).
4. P-11: prazos. As pendências da base não trazem prazo próprio; não foi criado um.
5. P-12:
   - "Salvar anotação interna" (excluído por decisão);
   - número do pedido;
   - "Canal pedagógico integrado";
   - orientações de turma coletiva (a base liga orientação a pedido de apoio).
6. P-12: abrir o detalhe não marca a orientação como lida (a leitura continua ocorrendo na P-06 e ao enviar o retorno, como antes).

**Diferenças visuais escolhidas:**

7. Duas colunas a partir de 1200 px, como nas telas anteriores.
8. P-10: a área do registro fica fixa ao rolar no computador.

## 9. Testes

- `npm run typecheck`, `npm run build`, `npm test`, `npm run test:legacy`: ok. O contrato da P-10 ("Continuidade nativa") continua valendo. Lint: o projeto não tem ESLint; `prettier --check`: ok.
- Navegador (Playwright), 27 de 27 verificações:
  - **P-10:** link da Agenda, contexto da autorização, planejamento privado não exposto, registro próprio v1 com autoria, registros do titular intactos, vínculo `approved.substitution`, estado "Registro salvo", correção exige motivo, retorno à Agenda, dupla.
  - **P-11:** contagem igual à P-01 (antes e depois), sem "marcar resolvido", filtro por tipo, busca, resolução pelo fluxo de origem (17 → 16, refletida na P-01), rascunho retomado.
  - **P-12:** orientação, próximo passo e prazo visíveis; sem notas internas; retorno com autoria e ordem; estado atualizado; link para o mesmo caso na P-06 e volta.
- Regressão dos blocos anteriores (P-04 a P-09): 23/23 e 33/33.
- Larguras 360, 390, 768, 900, 1024, 1200, 1280 e 1440: sem rolagem horizontal.
- Regressão pixel a pixel contra `2cec04c`, em 390 e 1280: idênticas.
  - P-01 a P-09, com as variantes da P-03, P-04 e P-06
  - P-13 a P-16, P-18, P-19
  - C-01, C-03, C-05, C-07, C-08, C-09, C-11, C-12, C-13, C-14

## 10. Refinamento de densidade (P-10) e progressive disclosure (P-12)

Sem redesign e sem alteração de domínio, dados, permissões, estados ou versionamento. P-01 a P-09 e P-11 não foram tocadas.

**P-10**

- Os campos "O que foi realizado", "Observações relevantes", "Estratégias e apoios" e "Continuidade para o professor titular" começam mais baixos e crescem com o conteúdo (`field-sizing: content`). Nenhum campo foi removido e nenhum chip foi criado.
- O aviso de planejamento privado virou uma linha discreta com cadeado, ainda explícita: "O planejamento do titular é privado e não é compartilhado na substituição."
- Não foram criados "Salvar rascunho", planejamento compartilhado, horário de expiração, "Pós-Aula Ativo" nem novos estados.
- Altura no celular (390): 2557 → 2437 px.

**P-12**

- A arquitetura voltou a ser lista + item selecionado expandido + detalhes sob demanda.
- **Visível sem abrir nada:** aluno/Jornada, assunto, orientação vigente (autoria e data), próximo passo, prazo e a ação "Responder à Coordenação".
- **Retorno:** "Seu retorno" fica recolhido atrás de "Responder à Coordenação" ("Enviar complemento" quando o estado pede complemento). Ao abrir, o formulário da P-06 é o mesmo: campos, rascunho, autoria, validação, envio e regra de domínio. É possível recolher sem perder o rascunho, e um rascunho existente reabre o formulário.
- **Sob demanda:** pedido original e histórico completo, ambos fechados.
- **Vínculos:** "Abrir jornada" (P-03) e "Abrir pedido de apoio" (P-06, mesmo caso), em linha de links.
- **Celular:** o item selecionado expande no lugar, e as demais orientações continuam visíveis logo abaixo.
- **Computador:** lista à esquerda e detalhe à direita, como antes.
- **Alturas:**

  | Largura | Antes | Depois |
  |---|---|---|
  | 390 | 2429 px | 1780 px |
  | 1280 | 1592 px | 1243 px |

- Continua sem chat, sem Notas Pedagógicas e sem "Salvar anotação interna".

**Validação**

- Typecheck, build, `npm test`, `npm run test:legacy`: ok. `prettier --check` nos arquivos alterados: ok.
- Fluxos P-10/P-12: 31 de 31. O teste passou a verificar o formulário recolhido até ser pedido, o pedido e o histórico fechados, o rascunho preservado ao recolher, e o aluno e o assunto visíveis.
- Regressão dos blocos anteriores: P-07 a P-09 33 de 33. P-04 a P-06 23 de 24; a falha é a mesma diferença de maiúsculas no texto do próprio teste, já registrada antes.
- Larguras 360, 390, 768, 900, 1024, 1200, 1280 e 1440: sem rolagem horizontal.
- Regressão pixel a pixel contra `58ee7e7`, em 390 e 1280: idênticas.
  - P-01 a P-09, com as variantes da P-03, P-04 e P-06
  - P-11
  - P-13 a P-16, P-18, P-19, C-03

## 11. Aprovação final

27/09/2026: a Direção aprovou P-10, P-11 e P-12, que ficam **congeladas**. Base: commit `993f114`. Com isso, P-01 a P-12 estão incorporadas, revisadas, aprovadas e congeladas. O protótipo clicável publicado reúne todas elas para os testes. O próximo bloco (P-13 em diante) começa a partir desta base.
