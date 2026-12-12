# Progresso das telas da V1.0 (VIS_TAREFAS_AXION_V1.6)

Atualizado em 06/12/2026. Registro de continuidade: o que está pronto, onde está e o que falta. Fonte das tarefas: `documentacao/01-auditoria-afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md`.

## Como retomar

1. `cd codigo && docker compose up -d banco && npm run dev` (porta 4173, Portal na raiz desde 06/12/2026; login em `/login/`).
2. Conferir `git log --oneline --graph develop` e as branches `feature/*` abertas.
3. Verificação antes de cada commit: `npx tsc --noEmit && npm test` (Fase 0 com 14 `todo` intocados).
4. Gitflow local: `feature/<nome>` a partir de `develop`; commits convencionais em inglês, sem atribuição de IA; `git merge --no-ff` em `develop` com a mensagem `merge: feature/<nome> into develop`. Em 06/12/2026 o `develop` foi enviado ao GitHub até `2824a07`; os commits seguintes (Agenda, calendário, Pendências, Orientações e este registro) estão só no `develop` local até nova autorização de push.

## Concluído e mesclado em `develop`

| Tarefa | Telas | Branch | Arquivos principais |
|---|---|---|---|
| Login como entrada, sem seletor de demonstração; card centralizado no celular; sem rolagem em telas baixas | S-01, S-04 | `feature/access-and-system-screens`, `feature/report-rectification` | `src/app/login/page.tsx`, `src/features/access/access.tsx`, `src/styles/access.css` |
| VT-01 a VT-09 · telas de sistema | S-02, S-03, S-05 a S-10 | `feature/access-and-system-screens` | `src/features/institutional/system-screens.tsx`, `src/styles/s-estados.css`, `docs/RECONSTRUCAO-TELAS-S.md` |
| VT-20 · retificação do relatório (CT-19, P-R7) | P-09, C-07 | `feature/report-rectification` | `src/domain/report-rectification.ts`, `report-view.tsx`, `reports-view.tsx`, `src/styles/rt-retificacao.css` |
| VT-15 · Nível 3 na P-04 (CT-09) | P-04, P-13 | `feature/lesson-singular-level` | `records.tsx`, `record-views.tsx`, `timeline-view.tsx` |
| VT-13 · marco consolidado (CT-12) | P-13 | `feature/consolidated-milestone` | `src/domain/milestones.ts`, `src/styles/tl-marco.css` |
| VT-10 + VC-03, VC-04, VC-05, D6 · Encontros (CT-02 a 05, 16, 17) | C-13, P-07, C-09 | `feature/encounters-availability` | `src/domain/encounter-flow.ts`, `encounters-view.tsx`, `offers.tsx`, `src/styles/c13-nucleos.css` |
| VT-12 · edições do Recital (CT-11) | C-12 | `feature/recital-editions` | `src/domain/recital-editions.ts`, `recital-view.tsx`, `src/styles/c12-edicoes.css` |

Decisões do responsável pelas telas registradas nesta rodada:
- ícones do login continuam `lucide-react`;
- autorização para alterar `tools/verify_native_routes.cjs` (fluxo de ofertas v1.6);
- teste da divergência DV-10 atualizado para o CT-19 (a parte da regra no servidor segue registrada como divergência).

## Concluído pelos agentes paralelos e mesclado em `develop`

| Tarefa | Telas | Branch | Arquivos principais |
|---|---|---|---|
| VT-11 + VT-18 · Conselho Pedagógico Singular e Nível 3 (CT-20, CT-10) | C-11 | `feature/singular-council` | `src/domain/singular-council.ts`, `singular-level3.ts`, `src/styles/c11-conselho.css` |
| VT-14 + VC-08 · Jornada completa (D-PD-07) e titular único | C-05, P-03 | `feature/journey-full-view` | `src/domain/journey-view.ts`, `journey-full-view.tsx`, `src/styles/c05-jornada.css` |
| VT-19 + VC-13, VC-14, VC-15, VC-17 · Direção | D-01 a D-04, P-06, P-12, C-03 | `feature/direction-controls` | `src/domain/central-audit.ts`, `occurrences.ts`, `impediments.ts`, `direction-signature.ts`, `attribution-pending.ts` |
| VC-06 + VC-18 · fila de demandas (CT-06, CT-07, CT-18) | C-02, C-03, P-06 | `feature/support-queue-ownership` | `src/domain/support-queue.ts`, `queue-card.tsx`, `src/styles/c02-fila.css` |
| VC-01 + VC-12 · justificativa interna × devolutiva; MISA só na P-16 (CT-01, CT-13) | C-09, P-07, P-08 | `feature/c09-internal-note-misa-link` | `src/domain/experience-internal-note.ts`, `learning.tsx` |

**Todas as tarefas VT-01 a VT-20 estão implementadas no protótipo** (VT-17 e VT-18: mantido o aprovado). Verificação final em `develop`: `tsc` sem erros; `npm test` 145/145 e Fase 0 com 96 aprovados e 14 `todo`; `npm run build` ok; 28 rotas alteradas respondem 200.

## Pontos para a conferência com a Direção (decisões tomadas sem referência)

- Composições sem referência Stitch (VIS-AX): telas S, C-13, C-11, C-12, P-13 (marco), C-05 (Jornada completa) e controles D.
- C1 no recorte do Conselho: recusado sempre (o CT-20 diz "por padrão", sem dizer quem autoriza exceção).
- Assumir a condução do Conselho (D3/P-R4) e designação excepcional (CT-21) não implementados no protótipo.
- Segunda diretora fictícia "Diretora 2 · Direção (demonstração)"; impedimento não bloqueia reenviar/encerrar encaminhamento devolvido nem registrar ocorrência (a confirmar).
- Responsável da fila (`holder`, por conta) separado do "Responsável pelo próximo passo" (texto livre já existente).
- ~~P-02 e P-03 ainda exibem "Iniciação Musical · IMx" em vez dos nomes D-PD-25 (KIDS + etapa).~~ Anotação do protótipo: ligadas ao servidor, as etiquetas mostram o nome do núcleo do banco (`KIDS`) e a etapa (IM1 a IM3). "Iniciação Musical" segue só como nome pedagógico da MIL (referência MISA, P-16), conferido em 12/12/2026.

VT-17 (P-13) e VT-18 (C-11): manter o que está aprovado; nenhuma composição nova.

## Pendências fora das telas

- Conferência visual e funcional pela Direção antes da homologação (VIS §3.7).
- Servidor, sessão e permissões reais: F1.3/F1.4/F2 (dependem de autorização da Direção).
- Supabase foi cogitado: muda a decisão F1.1 (PostgreSQL local + Better Auth) e exige autorização da Direção e análise jurídica (C-02).
- ~~`npm run test:visual` exige Playwright, ausente do `package.json`.~~ Resolvido em 12/12/2026 (ver "Itens técnicos do backend · 12/12/2026").


## Novo padrão visual (06/12/2026)

Renovação pedida pelo responsável pelo projeto, com cada etapa aprovada pela Direção à medida que ficou pronta. Detalhes, decisões e divergências do Stitch estão em `docs/INCORPORACAO-STITCH-P01.md` e `docs/RECONSTRUCAO-TELAS-S.md`.

| Entrega | Telas | Branch principal | Arquivos principais |
|---|---|---|---|
| Marca: favicon, cores da logo, login com movimento sutil, placeholders | S-01, S-04 | `feature/login-brand-refresh`, `feature/access-placeholders` | `public/marca/`, `src/app/icon.png`, `tokens.css`, `access.tsx`, `access.css` |
| Portal na raiz (sem `/nova`; rotas antigas redirecionam, `/nova/api/*` reescrito) | todas | `feature/remove-nova-base-path` | `next.config.ts`, `vercel.json` |
| Shell: menu lateral azul recolhível, menu do perfil com Sair, topo "Área › Tela", menu do celular no topo, sino com painel, toasts, barras de rolagem | todas | `feature/app-shell-brand`, `feature/sidebar-profile-menu`, `feature/notifications-popover`, `feature/brand-toasts`, `feature/mobile-top-menu`, `feature/sidebar-collapse-motion` | `portal-shell.tsx`, `ds-shell.css`, `notifications-bell.tsx`, `toast-stack.tsx`, `ds-toast.css` |
| Início do Professor visual (cartão com o nome, números, linha do tempo, gráficos, mural) | P-01 | `feature/teacher-home-*` | `overview.tsx`, `tv-home.css`, `charts.tsx`, `day-timeline.tsx`, `demo-mural.ts` |
| Meus alunos (lista por padrão ou cartões, situação padronizada, filtros em menu suspenso) | P-02 | `feature/teacher-students-visual`, `feature/students-*` | `roster.tsx`, `ts-students.css`, `dropdown.tsx` |
| Agenda (semana como gráfico, calendário próprio, cronograma por situação) | P-18 | `feature/teacher-agenda-visual`, `feature/brand-date-picker` | `agenda-view.tsx`, `ta-agenda.css`, `date-picker.tsx` |
| Pendências (lista por padrão ou cartões, por tipo, gráfico, orientações para leitura, rascunhos) | P-11 | `feature/teacher-pending-visual` | `pending-view.tsx`, `tp-pending.css` |
| Orientações (situação, filtro, detalhe com ações lado a lado) | P-12 | `feature/teacher-guidance-visual` | `orientations-view.tsx`, `tg-guidance.css` |
| Jornada do aluno (cabeçalho com ações, números, cartões com faixa por tipo) | P-03 | `feature/teacher-journey-visual` | `journey.tsx`, `tj-journey.css` |
| Registrar aula (cabeçalho, números da aula, painéis e seções com faixa) | P-04 | `feature/teacher-lesson-record-visual` | `record-views.tsx`, `record-layout.tsx`, `tr-record.css` |
| Pedido de apoio (cabeçalho, números, cartões na cor da situação, acompanhamento em janela modal) | P-06 | `feature/teacher-support-visual` | `support.tsx`, `tsp-support.css`, `modal.tsx`, `ds-modal.css` |
| Perfil e suporte (identidade no cabeçalho, números, mosaico de cartões tingidos; sem o cartão Sessão, pois Sair fica no menu do perfil) | P-15 | `feature/teacher-profile-visual` | `profile-view.tsx`, `tpf-profile.css` |
| Correções: modal sem cartões cortados e placeholders em todo campo de registro | todas | `feature/modal-and-placeholders` | `ds-modal.css`, `field.tsx`, `record-form.tsx` |
| Peças compartilhadas: cabeçalho, números e cartões tingidos | todas | `feature/shared-screen-blocks` | `screen-hero.tsx`, `kpis.tsx`, `tile.tsx`, `ds-tiles.css` |
| Telas restantes do professor | P-05, P-07, P-08, P-09, P-10, P-13, P-14, P-16, P-19 | `feature/remaining-screens-visual` | `record-hero.tsx`, `tpx-professor.css` |
| Coordenação | C-01 a C-14 | `feature/remaining-screens-visual` | `registry-ui.tsx`, `tc-coordination.css` |
| Direção, sistema, Atendimento e Técnico | D-01 a D-05, S-02 a S-11, A-01, T-01 a T-04 | `feature/remaining-screens-visual` | `screens.tsx`, `operations.tsx`, `td-direction-system.css` |

**Receita para as próximas telas:**
1. Cartão de cabeçalho `tv-welcome`, com a data do servidor (`useHojeServidor`).
2. Quatro blocos `tv-kpis`.
3. Cartão de busca e filtros com `Dropdown`.
4. Cartões padronizados com faixa na cor do tipo ou situação e ações lado a lado do mesmo tamanho.
5. Gráfico informativo (`RankedBars`, `SegmentedBar`, `ColumnChart`), sem meta nem desempenho docente.
6. No celular: cabeçalho compacto, botões de largura total e sem rolagem lateral.

**Preferências do responsável pelo projeto:** sem cartões azuis grandes nem degradê nos cartões; tela colorida com as cores da logo; filtros em menu suspenso; sem botões que não levem a lugar perceptível.

**Pendências:**
- recadastrar os webhooks do Emusys sem `/nova` (back-end);
- levar o calendário próprio aos campos de data nativos restantes (ex.: filtros De/Até da D-04, que aceitam vazio);
- telas de `/formacao/` (F-xx): aguardam o design próprio;
- linha do tempo da jornada (P-03/P-13): incluir os candidatos da LT-1 ampliada (D3) só depois da avaliação pedagógica da Coordenação;
- ligar o mural da P-01 a `GET /api/professor/mural/` (hoje lê as publicações fictícias de `demo-mural.ts`);
- limpar regras antigas sem uso em `p07-p09.css`, `p13-p15.css`, `p16-p19.css` e `c*.css` (cabeçalhos `lr-hero`, `lp-tl-head`, `lp-sub-hero`…);
- seletor "Outra jornada" da P-13 continua `<select>` nativo porque `tools/verify_identity.cjs` lê esse contrato;
- chips de situação com contagem da D-02 a D-04 ainda não viraram menu suspenso;
- `npm run test:visual` não roda neste ambiente (Playwright não instalado);
- verificar o alerta do Dependabot (1 alto) no branch principal.

## Rodada de 07/12/2026 (tarde e noite)

Tudo mesclado em `develop` local; **sem push** (`origin/develop` em `00b8ff1`). Detalhes de cada entrega em `docs/INCORPORACAO-STITCH-P01.md`.

| Entrega | Telas | Branch | Arquivos principais |
|---|---|---|---|
| Mural: estado vazio no padrão novo | P-01 | `feature/mural-empty-state` | `overview.tsx` |
| Registrar aula em passo a passo (uma etapa por vez) | P-04 | `feature/lesson-record-*` | `record-steps.tsx`, `record-views.tsx`, `trn-lesson.css` |
| Avatares sempre redondos | todas | `feature/round-avatars` | `ds-avatar.css` |
| Jornada com linha do tempo alternada, marco consolidado (CT-12) e ações em cartões | P-03 | `feature/journey-*` | `journey-timeline.tsx`, `journey.tsx`, `tj-journey.css` |
| Substituição em passo a passo e pílulas instrumento/núcleo/etapa em todo cabeçalho de registro | P-10 e telas com `RecordHero` | `feature/substitution-wizard` | `substitution-view.tsx`, `record-hero.tsx` |
| Toasts "Falta preencher" para campos obrigatórios (todo o portal) | todas | `feature/larmonia-toasts` | `toast-stack.tsx`, `portal-provider.tsx`, `ds-toast.css`, `field.tsx` |
| Jornada da dupla/turma com linha do tempo das aulas e cartões de participantes | P-03 (grupo) | `feature/group-journey` | `group-journey.tsx`, `tj-journey.css` |
| Novo pedido de apoio em modal; toasts acima de modais | P-06 | `feature/support-request-modal` | `support.tsx`, `toast-stack.tsx` |
| Lateral do pedido de apoio sem link repetido | P-06 | `feature/support-clean-links` | `support.tsx` |
| Linha do tempo visual do aluno e cartão em 3 partes | P-13 | `feature/history-timeline` | `timeline-view.tsx`, `tlh-history.css` |
| Blocos de "Ver detalhes" com a mesma linguagem | P-13, P-03 | `feature/timeline-cards-everywhere` | `tlh-history.css` |
| Mapa de nivelamento no padrão novo | P-08 | `feature/leveling-map-visual` | `map-view.tsx`, `tmv-map.css` |
| Momento Atual em modal (P-05 e direto da Jornada, só para o titular); conferência dos registros em blocos | P-05, P-03, todas as conferências | `feature/moment-modal` | `records.tsx` (`momentReview`, `MomentReview`), `record-views.tsx` (`MomentReviewModal`), `record-form.tsx`, `ds-modal.css`, `tj-journey.css` |

**Decisões pendentes com o responsável pelo projeto:**
- **P-04 no celular:** os painéis de contexto devem vir antes dos botões? Isso exige mexer no `RecordForm` comum.
- **Linha do tempo da P-03:** levar o cartão em 3 partes da P-13 também para ela?
- **Sair do menu:** avisar sobre rascunhos não enviados? Afeta todos os perfis.
- **LT-1 ampliada:** os candidatos na linha do tempo dependem da avaliação pedagógica da Coordenação.

**Próximas candidatas:** P-07, P-09, P-16, P-19, P-05 e P-14 ainda têm cabeçalho novo e cartões internos antigos. Depois vêm Coordenação e Direção.


## Rodada de 08/12/2026 (noite) · segundo fator e Direção

| O que | Telas | Branch | Arquivos principais |
| :--- | :--- | :--- | :--- |
| Segundo fator opcional para Direção e Coordenação (a Direção revogou a D5) | login, todas as APIs | `feature/optional-second-factor` | `server/identidade/competencias.ts`, `docs/DECISAO-SEGUNDO-FATOR-OPCIONAL.md`, 3 testes da Fase 1 |
| Visão institucional em largura total, no estilo leve (Notion suave): Panorama com propriedades, Atenção como lista com legenda, Expansão como galeria com capa; sem o cartão "Acessar Coordenação" e sem a nota da D-02 | D-01 | `feature/direction-home-layout` | `direction-home.tsx`, `d01.css`, `td-direction-system.css` |

Contas de teste (`direcao@`, `coordenacao@`, `professor@larmonia.test`) entram só com a senha. Na D-01 os cartões se chamam `di-stat`, porque a D-03 reaproveita `di-card`.

**Decisões pendentes com o responsável pelo projeto:**
- **"Acessar Coordenação" no menu lateral da Direção:** retirar? Exige mudar `tools/verify_direction_home.cjs`.
- **`todo` "RQ-29 MFA"** em `tests/fase0/negativos.test.cjs`: ajustar o texto para a regra nova?
- **Manifestação formal da Direção** sobre o segundo fator: anexar em `documentacao/` quando existir por escrito.

**Próximas:** D-02 a D-05 no mesmo padrão da D-01 (todas ainda com largura máxima de 1200px). Conferir a D-01 no celular.


## Rodada de 09/12/2026 · Direção, Atendimento e Área Técnica no padrão leve

| O que | Telas | Branch | Arquivos principais |
| :--- | :--- | :--- | :--- |
| Login aparece antes de abrir os registros da sessão | S-01 | `feature/direction-overview-colorful` | `access.tsx`, `portal-provider.tsx` |
| Padrão leve e colorido: indicadores, linha do tempo com cor por tipo, detalhe em mini-cartões, formulários em cartões numerados | D-01 a D-05 | `feature/direction-overview-colorful` | `direction-light.tsx`, `direction-*.tsx`, `direction-settings.tsx`, `dv-direcao-visao.css` |
| Menu lateral da Direção com os grupos "Acesso à Coordenação" e "Técnico e administrativo" (sub-links abertos no próprio menu, também no modo compacto) | D-01 a D-05, A-01, T-01 a T-04 | `feature/direction-overview-colorful` | `portal-shell.tsx`, `screen-page.tsx`, `ds-shell.css` |
| Fila do Atendimento no padrão leve, sem o aviso "Você está na Conferência administrativa" | A-01 | `feature/direction-overview-colorful` | `attendance-queue.tsx` |
| Área Técnica no padrão leve; `operations.tsx` removido | T-01 a T-04 | `feature/direction-overview-colorful` | `technical-area.tsx`, `screens.tsx` |

Testes ajustados com autorização do responsável: título dos eventos da D-04 no VT-19 (nomes das páginas) e retirada da exigência do aviso "não tem autenticação" em `verify_direction_home.cjs` e `verify_direction_sensitive.cjs`.

Os indicadores do Emusys na T-01 aparecem como "Ainda não disponível" até a ligação com o serviço real; nada é inventado.

**Próximas:** as telas do Professor que ainda usam o `RecordHero`, a Coordenação (C-01 a C-14, F-10, F-11) e as telas de sistema (S-02 a S-11), no mesmo padrão leve.

## Rodada de 09/12/2026 (noite) · acesso, telas de sistema e Perfil e suporte

**Aprovadas pela Direção como finalizadas** (comunicado do responsável pelo projeto): S-01 Acesso ao Portal, S-02 Notificações, S-04 Recuperar acesso e S-06 Carregamento. Também aprovadas: todas as telas do Professor (P-01 a P-19, F-01 a F-09). A F-12 foi retirada (`docs/DECISAO-RETIRADA-AREA-MINISTRANTE.md`).

| O que | Telas | Branch | Arquivos principais |
| :--- | :--- | :--- | :--- |
| Só entra quem tem sessão válida: o `proxy.ts` confere a sessão no servidor antes de cada tela e manda para o acesso com `voltar`. Ficam abertos o acesso, a recuperação de acesso e a API, que confere a sessão em cada rota | todas | `feature/system-screens-and-profile` | `src/proxy.ts`, `domain/acesso.ts` (`destinoAposEntrada`), `login/page.tsx`, `access.tsx` |
| Telas de estado no centro da área de conteúdo, no padrão leve (topo na cor do tom, selo de ícone, mini-cartões) | S-03, S-05, S-07 a S-10 | `feature/system-screens-and-profile` | `system-screens.tsx`, `s-estados.css` |
| "Perfil e suporte" para Direção, Coordenação, Atendimento e Técnico, no layout do P-15, com foto, gráficos dos chamados e suporte em modal. A tela avulsa "Suporte técnico" deixou de existir: o código S-11 passou a ser esse perfil | S-11, P-15 | `feature/system-screens-and-profile` | `staff-profile.tsx`, `profile-view.tsx` (`ProfilePhoto`, `SupportTile`), `modal.tsx` (`open`), `tpf-profile.css` |

- A foto agora se troca pelo ícone de câmera sobre a bolinha do perfil, no P-15 e na S-11.
- O link "Fale com o suporte" do login virou "Precisa de ajuda para entrar? Fale com a Coordenação".
- O botão "Falar com o suporte" das telas de erro leva ao perfil de quem está logado.
- A regressão visual (`npm run test:visual`) não roda nesta máquina, porque o Playwright não está instalado. Com o login obrigatório, ela vai precisar de uma sessão de teste.

**Próximas:** Coordenação (C-01 a C-14, F-10 e F-11) no padrão leve.

## Professor ligado ao servidor (F2) · 09/12/2026

Autorização da Direção para o perfil Professor informada pelo responsável pelo projeto. Decisões: só servidor, tela a tela, sem recuo para o `sessionStorage`; fluxos cruzados com C/D ficam quebrados até essas áreas serem ligadas. Branch `feature/teacher-server-reads`.

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Pendências e novidades no servidor, mesmas regras de `attention()`/`teacherAttention()`: registro de aula (P-04/P-10), retorno ou complemento de apoio, relatório devolvido, mapa sem avaliação ou com exceção devolvida/vencida, Momento Atual, repertório do Recital, tarefas de ciclo; orientações novas como novidade | P-01, P-02, P-18 (P-11 na próxima entrega) | `src/server/servicos/professor/pendencias.ts`, `src/app/api/professor/pendencias/route.ts`, `tests/fase1/professor-pendencias.test.ts` |
| Contratos das respostas e conversão para `Occurrence`/`Attention` (funções puras) | — | `src/domain/professor-servidor.ts`, `tests/professor-servidor.test.ts` |
| Leitura autenticada (sem cache; 401 volta ao `/login/`), carregamento na composição da S-06 e falha na da S-07/S-03 | — | `src/infrastructure/api-portal.ts`, `src/features/professor/servidor.tsx`, `FalhaLeitura` em `system-screens.tsx` |
| Início, Meus alunos e Agenda lendo do servidor, com a mesma composição aprovada | P-01, P-02, P-18 | `overview.tsx`, `roster.tsx`, `agenda-view.tsx`, `day-timeline.tsx`, `mural.tsx` |
| Agenda fictícia de desenvolvimento (5 semanas em torno de hoje, origem `portal`, só banco local) | — | `tools/carga-agenda-ficticia.mjs`, `npm run db:agenda-ficticia` |

Verificador: `tools/verify_native_routes.cjs` ajustado com autorização do responsável (duas asserções da P-02 que dependiam do estado de demonstração).

**Decisões de implementação a validar:**
- registro de aula fica pendente a partir do dia da aula (`data <= current_date`, mesma regra que o servidor usa para aceitar o registro), sem considerar o horário;
- "Revisar Momento Atual" usa a regra do servidor (sem Momento Atual ou revisão vencida), que inclui Jornada sem Momento registrado; o protótipo só listava Momentos existentes;
- P-02 mostra as aulas da data de referência até o sábado da semana seguinte;
- "duplas" e "turmas" contadas por conjunto de participantes (o servidor não tem identificador de grupo);
- destino do botão do mural aceito só como caminho interno ou `https://`.

### Entrega 2 · ciclo da aula (P-19, P-04, P-10)

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Leitura do registro ampliada: docente responsável na data, continuidade da aula anterior com participante em comum e Singular ativo com o rótulo oficial do nível (só para o titular) | P-04, P-10, P-19 | `src/server/servicos/professor/registro-aula.ts`, `tests/fase1/professor-ciclo-aula.test.ts` |
| Registrar aula e Aula de substituição leem e gravam no servidor (versão esperada, chave de operação, motivo da correção); recusas do servidor aparecem na conferência sem perder o rascunho | P-04, P-10 | `records.tsx` (`LessonRecord`), `record-views.tsx`, `substitution-view.tsx` |
| Planejar aula: aulas planejáveis pela agenda, plano privado e versões pelo servidor; Momento Atual, continuidade e Singular das rotas da Jornada | P-19 | `plan-view.tsx` |
| Formulário comum com gravação assíncrona (`onSubmit`) e conferência que espera o servidor; envio `enviarApi` e chave `novaChave` | todas as telas ligadas | `record-form.tsx`, `confirm-dialog.tsx`, `api-portal.ts` |
| Agenda relê aulas e pendências depois de registrar ou planejar no modal | P-18 | `agenda-view.tsx`, `lesson-modal.tsx` |

Verificadores e testes ajustados com autorização do responsável: `tools/verify_native_routes.cjs` (P-04→C-05, C-14→P-10, P-04 por modalidade, P-19), `tools/verify_direction_audit.cjs` (ponto 7 da P-10: substituto vindo do servidor, sem nome fixo) e os 7 testes de `tests/fase0/registros-professor.test.cjs` (ESC-01, CT-09, ESC-02, ESC-09), migrados para o harness com API simulada (`tests/fase0/harness.cjs`), com os mesmos nomes e critérios.

**Pendências desta etapa:**
- P-03, P-05, P-11, P-14 e as demais telas P ainda leem o estado de demonstração; o modal de registro e o de planejamento abertos a partir delas recebem ids do protótipo e mostram "Selecione uma aula na Agenda" até serem ligadas;
- o fluxo P-04 → C-05 (aula registrada aparecendo na Coordenação) deixou de ser verificado até a Coordenação ser ligada;
- período e orientação da substituição (C-14) não aparecem na P-10: o servidor ainda não os fornece ao substituto;
- "Vínculos encerrados" da P-02 e a orientação da Coordenação na substituição da P-18 aguardam leitura própria no servidor;
- o servidor não valida o esquema de `acaoDestino` do mural (ver `mural-configuracoes.ts`);
- `npm run test:visual` não roda neste ambiente (Playwright ausente).

### Entrega 3 · Pendências, Momento Atual e Jornada (P-11, P-05, P-03)

Branch atualizada com a `develop` em `6115a24` (46 commits; conflitos resolvidos em `confirm-dialog.tsx`, que ficou com a versão da `develop` e já trata as recusas do servidor como S-03/S-07 a S-10, em `system-screens.tsx` e neste documento).

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Pendências da P-11 pela mesma rota da P-01, P-02 e P-18; aulas recentes pela agenda do servidor | P-11 | `pending-view.tsx` |
| Momento Atual lido e gravado no servidor (P-05 e modal da P-03), com histórico de versões e aulas desde a última revisão | P-05, P-03 | `records.tsx` (`useMomentReview`), `record-views.tsx` |
| Nova leitura `GET /api/professor/jornadas/{id}/aulas/` (versão vigente de cada aula, só a participação e a observação desta Jornada) | P-03, P-05, P-13 | `jornadas.ts` (`listarAulasDaJornada`), rota `jornadas/[id]/aulas` |
| Jornada individual e de dupla/turma pelo servidor: detalhe e titular, aulas, Momento Atual, Singular compartilhado, apoios, indicações, mapa ou MISA, relatório, marcos, orientações (com "Marcar como consultada") e agenda | P-03 | `jornada-servidor.tsx`, `journey.tsx`, `journey-timeline.tsx`, `group-journey.tsx` |

Testes: `tests/fase1/professor-pendencias.test.ts` (ciclo aberto e encerrado, orientação nova e leitura) e `tests/fase1/professor-ciclo-aula.test.ts` (aulas da Jornada). Com a autorização geral do responsável para as telas P desta rodada: `verify_native_routes.cjs` (P-03, P-11 e P-17 nos fluxos C-06/C-08/C-11 → P) e a Fase 0 (VC-08 e CF-10 na P-03; ESC-03 na P-05) migrada para a API simulada; o harness passou a escolher a rota de prefixo mais longo.

**Decisões de implementação a validar:** na P-03 sumiu a idade do aluno (o servidor não a guarda) e o histórico das versões do Singular (o professor só recebe a versão vigente compartilhada); grupo de dupla/turma = aulas com os mesmos participantes.

**Faltam ligar:** P-06, P-07, P-08, P-09, P-12, P-13, P-14, P-15 e P-16 (ver entrega 4).

### Entrega 4 · demais telas do Professor (P-06 a P-16)

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Inconsistência: lista e envio pelo servidor (ESC-18); DV-09 resolvida | P-14 | `issue-view.tsx`, `docs/fase1/F1_CONTROLE_DIVERGENCIAS_PENDENTES.md` |
| Pedidos de apoio e Orientações: pedidos do servidor reconstruídos no modelo `Support` (o servidor passou a enviar `registro`, as mesmas entradas públicas, com a assinatura no lugar da autoria interna, GOV-06); pedido novo, retorno e leitura pelo servidor | P-06, P-12 | `apoio.ts` (`registro`), `support.tsx` (`ApoioServidor`), `orientations-view.tsx` |
| Linha do tempo: eventos com as leituras da Jornada no servidor; "Outra jornada" pelo identificador da pessoa | P-13 | `timeline-view.tsx`, `jornada-servidor.tsx` |
| Relatório: leitura, envio (também na retificação autorizada) e pedido de retificação pelo servidor; a C-07 segue no protótipo | P-09 | `records.tsx` (`TeacherReport`), `report-view.tsx`, `relatorioComoReport` |
| Mapa: matriz publicada, mapa e exceções do servidor; "Não observado" não é gravado; a C-08 segue no protótipo | P-08 | `learning.tsx` (`TeacherLearningMap`, `MapaEditor`) |
| Evolução da criança: observações MISA lidas e gravadas no servidor (recusadas até a homologação, regra 10) | P-16, P-08 (IM) | `evolution-view.tsx`, `learning.tsx` (`Evolution servidor`) |
| Experiências: edições do Recital, ofertas do núcleo, indicações, disponibilidade por data e preparação da apresentação pelo servidor | P-07 | `experience-view.tsx`, `experiences.tsx` (`PresentationForm`) |
| Perfil: nova leitura `GET /api/professor/perfil/` (nome e e-mail da própria conta) e carteira pelo servidor | P-15 | `perfil.ts`, `profile-view.tsx` |

Testes: Fase 1 com a assinatura GOV-06 no apoio e o perfil; Fase 0 migrada para a API simulada (ESC-04, DV-10, ESC-05, ESC-07, ESC-08, ESC-16/17, DV-04 ×3, CT-01, VC-12, DV-11 resolvida na P-09, ESC-18 ×2, VC-15); verificadores com a autorização geral: `verify_native_routes.cjs`, `verify_base_c_final.cjs`, `verify_identity.cjs` (seletor da P-13 com servidor simulado nos 8 cenários) e `verify_temporal.cjs` (a P-06 deixou de carimbar data no navegador). O harness ganhou `stubJornada`.

**Decisões de implementação a validar:**
- P-07: as edições do Recital vêm do servidor (só "Em preparação" abrem indicação); a data da apresentação virou campo de data (vazio = "A definir"), no lugar das três datas fixas do protótipo; a "Programação institucional" passou a listar as datas das ofertas publicadas para o núcleo, com "Posso participar"/"Não posso";
- P-13 e P-03: sem idade do aluno e só a versão vigente de cada aula e do Singular (o professor não recebe as anteriores);
- P-15: foto, preferências e chamados de suporte técnico continuam no navegador: o servidor não tem esse modelo de dados (exige decisão e migração, regras 1 e 7).

**Pendências desta etapa:**
- Coordenação (C-xx) e Direção (D-xx) seguem no estado de demonstração; os fluxos P → C (pedido de apoio, relatório, indicação, inconsistência) só se encontram quando essas áreas forem ligadas;
- P-15: modelo de dados para foto, preferências e chamados de suporte técnico;
- o menu lateral e o sino de notificações ainda usam o nome e os avisos do estado de demonstração.

## Coordenação ligada ao servidor (F2) · 10/12/2026

Pedido do responsável pelo projeto em 10/12/2026, depois da mescla do Professor na `develop` (`73d58d6`). Mesmo modelo do Professor: só servidor, tela a tela, sem recuo para o `sessionStorage`. Branch `feature/coordination-server-reads`. Ordem: primeiro as telas que reencontram fluxos do Professor já ligados (C-02/C-03, depois C-07, C-10, C-06), depois C-08, C-09, C-11, C-12, C-13 e, por último, C-01, C-04, C-05 e C-14 (precisam de leituras novas no servidor). A Direção (D-xx) continua no estado de demonstração.

Autorização do responsável (10/12/2026), válida para todas as telas C: ajustar só os trechos de `tools/verify_*.cjs` que exercitam telas C no estado de demonstração (ensaio numa cópia antes) e migrar os testes da Fase 0 para a API simulada do harness, sem apagar nem desativar nada.

### Entrega 1 · Central de Acompanhamento e Detalhe da Situação (C-02, C-03)

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Fila no servidor com o que a tela mostra: descrição da Jornada, responsável pelo próximo passo, autoria do pedido (AUD-22), situação do encaminhamento aberto da Direção (B2.2), quem pode assumir (CT-06) e o tamanho do histórico | C-02 | `src/server/servicos/coordenacao/pedidos.ts` (`listarFila`) |
| Pedido completo com o histórico no modelo do domínio (entradas internas C1 e autoria pela assinatura, GOV-06), pessoa, núcleo, encaminhamentos e o que a sessão pode fazer (assumir, transferir/devolver, reatribuir) | C-03 | `pedidos.ts` (`lerPedidoCoordenacao`) |
| Contratos e conversão para `Support` (funções puras) | — | `src/domain/coordenacao-servidor.ts`, `tests/coordenacao-servidor.test.ts` |
| Leituras da Coordenação e contexto de atuação (A6.2: só quem tem Coordenação e Direção informa com qual atua) | — | `src/features/coordenacao/servidor.tsx`; `EsperaServidor` aceita o perfil |
| C-02 lendo a fila do servidor, com a data de hoje do servidor para "Vencidos" | C-02 | `overview.tsx` |
| C-03 lendo o pedido; "visto" (ESC-24), decisão (ESC-23) e Momento Atual vigente pelo servidor | C-03 | `support-detail.tsx` |
| Assumir, transferir, devolver e reatribuir (ESC-64 a 66) pelo servidor | C-02, C-03 | `queue-card.tsx` |
| Encaminhamento da Direção: leitura com o pedido e atos da Coordenação (ESC-39) pelo servidor | C-03 | `forwarding-card.tsx` |

Testes: Fase 1 com os dados novos da fila e do pedido (`tests/fase1/coordenacao-apoio.test.ts`, inclusive que a fundamentação da Direção não chega à Coordenação); Fase 0 migrada para a API simulada (VC-06 em `fila-demandas.test.cjs`; VC-15 em `direcao-controles.test.cjs`; CT-06, CT-07 e CT-18 seguem testando o domínio com o mesmo contexto fictício, agora montado no teste). Verificadores com a autorização: `verify_base_c_final.cjs` e `verify_native_routes.cjs` ganharam uma API simulada que projeta o estado como o servidor (a decisão da C-03 passa pela mesma `decide()`), sem mudar nenhuma asserção; `verify_temporal.cjs` tirou a C-03 da lista de carimbos no navegador (a decisão é carimbada no servidor).

**Decisões de implementação a validar:**
- a autoria do pedido na C-02 é a do registro do pedido; sem esse registro, "Autoria não informada" (AUD-22), como antes;
- o destinatário da orientação continua sendo quem fez o pedido ou, sem registro, o titular vigente da Jornada (lido do servidor);
- a C-02 usa a data de hoje do servidor (sem resposta, a data de referência), como as telas do Professor.

**Pendências desta etapa:**
- C-01 (Início) ainda conta os pedidos pelo estado de demonstração; entra na última entrega;
- na entrada "Demanda assumida", a linha de natureza mostra "Natureza não informada": o domínio (`act-nature.ts`) não classifica os atos de fila; é o mesmo comportamento do protótipo, não mudado aqui.

Conferência no navegador (10/12/2026, banco local com dados fictícios: conta `coordenacao@exemplo.invalid` com o núcleo Formação Musical 7+ pelo PROC-01 e dois pedidos do professor fictício): login com a sessão real, C-02 com os dois pedidos ("Novo pedido", "Disponível na fila", "Assumir"), C-03 com pessoa, núcleo e docente; "Assumir" grava e passa a "Em condução · Coordenação Fictícia A" com Transferir e Devolver; "Orientar o professor" (requer resposta) grava a orientação e a justificativa restrita em entradas separadas, e o pedido vai para "Aguardando professor". Sem erros no console.

### Entregas 2 a 4 · demais telas da Coordenação (C-01, C-04 a C-14) · 10 e 11/12/2026

Branch `feature/coordination-server-completion`, mesclada na `develop` em `ce1aafa` e enviada ao GitHub em 11/12/2026.

| Commit | Entrega | Telas | Arquivos principais |
|---|---|---|---|
| `9777bdd` | Leituras novas no servidor: visão da Coordenação, Jornadas (lista e detalhe), professores, transições, nivelamento e conselhos; relatórios, ciclos, ofertas, Singular e Recital ampliados; migração `20261221120000_periodo_titularidade_motivo` (motivo da substituição ou troca definitiva em `periodo_titularidade`, ESC-36, com o gatilho de histórico cobrindo o campo novo) | — | `src/server/servicos/coordenacao/{visao,jornadas,professores,transicoes}.ts`, `nivelamento.ts`, `relatorio.ts`, rotas `api/coordenacao/{visao,jornadas,professores,transicoes,nivelamento,conselhos}`, `tests/fase1/coordenacao-leituras.test.ts` |
| `81214c1` | Ciclos, Relatórios e Inconsistências pelo servidor; mural e gestão da Coordenação | C-06, C-07, C-10 | `cycles-view.tsx`, `reports-view.tsx`, `inconsistencies-view.tsx`, `closure.tsx`, `management.tsx`, `mural-management.tsx`, `src/domain/coordenacao-servidor.ts`, `tools/api-simulada-coordenacao.cjs` |
| `8198222` | Mapas/Nivelamento (com leitura MISA), Experiências, Conselho Singular, Recital, Encontros e Ofertas pelo servidor; a P-07 passou a usar as mesmas leituras | C-08, C-09, C-11, C-12, C-13 | `levelings-view.tsx`, `misa-reading.tsx`, `experiences-view.tsx`, `singular-view.tsx`, `recital-view.tsx`, `encounters-view.tsx`, `offers.tsx`, `professor/experiences.tsx` |
| `07e1aa2` | Início, Alunos e Professores, Jornada completa e Transições (substituição e troca definitiva com motivo) pelo servidor | C-01, C-04, C-05, C-14 | `home-view.tsx`, `students-view.tsx`, `teachers-view.tsx`, `directory.tsx`, `journey-full-view.tsx`, `transitions-view.tsx`, `components/organisms/journey-history.tsx` |

Testes e verificadores, com a autorização de 10/12/2026 para as telas C: Fase 1 `coordenacao-leituras.test.ts` (novo), `persistencia.test.ts` (lista de migrações) e `titularidade-servico.test.ts`; Fase 0 migrada para a API simulada da Coordenação (`concorrencia`, `consolidacao`, `coordenacao-institucional`, `jornada-completa`, `registros-professor`, `conselho-singular`, `experiencias`, `justificativa-misa`); `verify_native_routes.cjs`, `verify_base_c_final.cjs` e `verify_direction_audit.cjs` com a API simulada. No push de 11/12/2026 a Fase 0 terminou com 96 aprovados, 14 `todo` e nenhuma falha.

Migração `20261221120000_periodo_titularidade_motivo` aplicada no Supabase em 11/12/2026, a pedido do responsável (27 de 27 migrações; ensaio numa transação desfeita antes; conferência depois sem acesso da API do Supabase às tabelas).

## Direção ligada ao servidor (F2) · 10/12/2026

Pedido do responsável pelo projeto em 10/12/2026: "fazer a Direção inteira" (D-01 a D-05; A-01 e T-01 a T-04 ficam fora). Mesmo modelo do Professor e da Coordenação. Branch `feature/direction-server-reads`, a partir de `feature/coordination-server-reads` (`e138312`). Autorização do responsável para ajustar verificadores e migrar a Fase 0 das telas D, nas mesmas condições das telas P e C.

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Lista de situações com decisão vigente, estado da situação institucional e impedimentos ativos | D-02 | `src/server/servicos/direcao/situacoes.ts` (`listarSituacoes`), `GET /api/direcao/situacoes/` |
| Situação completa: leitura existente (decisões com a fundamentação, C2; encaminhamentos) mais pedido, histórico no modelo do domínio, titular, Singular ativo (sem conteúdo), trocas, impedimentos, diretoras e se a sessão pode decidir | D-02 | `situacoes.ts` (`lerSituacaoCompleta`), `GET /api/direcao/situacoes/{id}/` |
| Decisão (ESC-41) pelo servidor; impedimento (CT-15), ocorrências (CT-14) e atos do encaminhamento (reenvio, encerramento) pelas rotas existentes; os fluxos sensíveis respondem com a trava jurídica do servidor (C-01) | D-02 | `direction-sensitive.tsx`, `direcao-servidor.tsx` |
| Visão institucional agregada (panorama, atenção, decisões, encaminhamentos, ciclos, relatórios, nivelamento, pedidos e Singular, Recital, ofertas), na data do servidor | D-01 | `src/server/servicos/direcao/visao.ts`, `GET /api/direcao/visao/`, `nivelamento.ts` (`resumoExcecoesNivelamento`), `direction-home.tsx` |
| Configurações versionadas (ESC-43) pelo servidor; o histórico passou a trazer a data do registro | D-05 | `mural-configuracoes.ts` (`lerConfiguracoes`), `direction-settings.tsx` |
| Contratos e conversões (funções puras) | — | `src/domain/direcao-servidor.ts`, `tests/direcao-servidor.test.ts` |

Testes: Fase 1 com `direcao-visao.test.ts` (novo), a lista e a situação completa em `direcao-decisoes.test.ts` e a data do registro em `direcao-mural-configuracoes.test.ts` (139/139). Fase 0 e verificadores com a autorização: a API simulada da Direção (`tools/api-simulada-direcao.cjs`) projeta o estado fictício como o servidor e grava com as mesmas funções de domínio (`saveRecord`, `applyDecision`, `orientFromDirection` com GOV-06, `assertCanDecide`, `saveOccurrence`, `actOnForwarding`, `institutional-overview.ts`); usada por `verify_direction_sensitive.cjs`, `verify_direction_home.cjs`, `verify_native_routes.cjs` (linha da D-02) e pelo harness (`h.usarApiDirecao`, VC-13, VC-14, VC-15 e VC-17). Nenhuma asserção foi afrouxada; as gravações viraram `onSubmit`.

`needsInstitutionalAttention` aceita a data de referência (a D-02 usa a do servidor); a chamada em `attentionItems` deixou de passar o índice do `filter` como argumento.

**Decisões de implementação a validar:**
- D-01: "registros de teste" fica 0 (o servidor não marca Jornada de teste); trocas na atenção = troca definitiva com início futuro e substituição programada ou em vigor (`periodo_titularidade`);
- D-02: "trocas" no detalhe = quantidade de períodos de titularidade além do primeiro; o impedimento é registrado escolhendo a diretora (a demonstração usava nomes fixos);
- D-05: textos "nesta sessão" passaram a "no Portal".

Conferência no navegador (10/12/2026, banco local com dados fictícios: conta `direcao2@exemplo.invalid`): D-01 com o panorama do banco; D-02 com a situação do pedido fictício e decisão registrada (encaminhamento "Enviado" à Coordenação, decisão no histórico); painel de ocorrências com a mensagem da trava jurídica; D-05 sem versão registrada. Sem erros no console.

**Pendentes (decisão do responsável):**
- D-03: o modelo do servidor (concessão extraordinária: beneficiário, escopo, justificativa, início, fim) não tem papel, situação, versões nem encerramento, e a DI-07 pede objeto próprio com situação e versões, mas os estados da concessão (pendência 5) e a segregação solicitante × aprovador (pendência 2) aguardam a Direção; continua no estado de demonstração;
- o sino ainda vem do estado de demonstração (o nome no menu lateral foi ligado depois; ver "D-03 e nome no menu lateral").

### D-04 · Auditoria Institucional (10/12/2026)

Com o "pode dar continuidade" do responsável (10/12/2026), a D-04 foi ligada com uma migração de leitura. (A D-03 foi ligada depois; ver a seção seguinte.)

| Entrega | Arquivos principais |
|---|---|
| Migração `20261217120000_direcao_consulta_auditoria`: função `consultar_auditoria` (`SECURITY DEFINER`, dono `larmonia_auditoria`, `EXECUTE` só para `larmonia_app`), que devolve só os campos referenciais. A tabela continua só de acréscimo e sem `SELECT` para a aplicação | `prisma/migrations/20261217120000_direcao_consulta_auditoria/migration.sql` |
| Leitura só da Direção: decisões (D-02) e configurações (D-05) versionadas, lidas das próprias tabelas, e eventos da auditoria central (ato, autoria, data; sem conteúdo), com referência legível só no pedido de apoio e no Singular | `src/server/servicos/direcao/auditoria.ts`, `GET /api/direcao/auditoria/` |
| D-04 monta as entradas com a mesma `auditEntries`; o bloco VT-19 ("Eventos do Núcleo Singular e do Detalhe da situação") lê os eventos do pedido e do Singular da auditoria central | `direction-audit.tsx`, `direction-controls.tsx` (`CentralAuditBlock` aceita os eventos), `direcao-servidor.ts` (`eventoComoEntrada`, `eventoCentral`, `registrosDaAuditoria`) |

Testes: Fase 1 `direcao-auditoria.test.ts` (novo; inclui que a aplicação continua sem `SELECT` na tabela) e a lista de migrações em `persistencia.test.ts` (140/140). Com a autorização: `verify_direction_audit.cjs` com a API simulada; as verificações de domínio não mudaram; na tela, o aviso passou de "consulta demonstrativa" para a consulta no servidor, a base vazia é renderizada sem pedidos nem Singular e a contagem considera só as fontes do servidor (a concessão da D-03 e a formação seguem conferidas no domínio). VT-19 da Fase 0 com a API simulada.

Migração aplicada no banco local de desenvolvimento (procedimento de `migracao-local-windows`); não aplicada no Supabase.

**Decisões de implementação a validar:**
- o indicador e a fonte "Eventos pedagógicos" da D-04 passam a contar todos os eventos da auditoria central (contas, matriz, pedidos e outros), não só os pedagógicos; o texto aprovado não foi mudado;
- rótulos dos eventos pelo prefixo da operação (`areaDaOperacao`), com o código do ato (ex.: "Pedido de apoio · ESC-23");
- concessões (D-03), ocorrências e impedimentos aparecem na D-04 só como eventos referenciais, não como registros versionados.

### D-03 e nome no menu lateral (10/12/2026)

Com o "faz os restos, tem permissão" do responsável (10/12/2026). A D-03 leva ao servidor o comportamento da tela aprovada, sem inventar o que está pendente na DI-07.

| Entrega | Arquivos principais |
|---|---|
| Migração `20261218120000_direcao_concessoes_versionadas`: papel, situação registrada (Ativo, Revogado, Encerrado), versão, raiz e versão anterior na concessão extraordinária; cada versão é uma linha imutável (a anterior só recebe o encerramento; o gatilho de proteção passou a cobrir os campos novos); Revogado ou Encerrado já nasce encerrada | `prisma/migrations/20261218120000_direcao_concessoes_versionadas/migration.sql`, `prisma/schema.prisma` |
| Primeira versão com papel e situação; lista (só a Direção) com versões, impedimentos, diretoras e se a sessão decide; nova versão com versão esperada, sem autoconcessão e com CT-15 pela situação institucional da concessão (`concessao:<id>`, esc-42); impedimento da concessão; profissionais com conta como destinatários | `impedimento.ts` (`registrarConcessaoExtraordinaria`), `src/server/servicos/direcao/concessoes.ts`, `GET/POST /api/direcao/concessoes/`, `POST …/{id}/versao/`, `POST …/{id}/impedimento/`, `GET /api/direcao/profissionais/` |
| D-03 com a mesma composição: destinatário escolhido entre os profissionais com conta (identificador; homônimos separados, DI-07) no lugar do nome livre; nova versão a partir da concessão selecionada; impedimento e aviso de decisão indisponível pelos componentes da D-02, generalizados | `direction-access.tsx`, `direcao-servidor.tsx` (`PainelImpedimento`, `DecisaoIndisponivel`), `direcao-servidor.ts` (`concessaoComoConcession`, `concessaoParaEnvio`) |
| `GET /api/sessao/` devolve o nome de exibição da própria conta; o menu lateral mostra esse nome e as iniciais (sem resposta, o rótulo anterior) | `src/app/api/sessao/route.ts`, `portal-shell.tsx` |

`possuiConcessaoVigente` (aplicação real da concessão no servidor) não mudou: só a versão em aberto, na vigência e no escopo exato, autoriza; a versão Revogado ou Encerrado deixa de autorizar na hora (teste novo).

Testes: Fase 1 `direcao-concessoes.test.ts` (novo), `autorizacao.test.ts` (RQ-29) inalterado e aprovado, lista de migrações em `persistencia.test.ts` (143/143). Com a autorização: `verify_direction_access.cjs` com a API simulada (as duas validações passaram do `onSave` para o `validate`); `verify_native_routes.cjs` (validação da D-03 pelo `validate`); VC-14 da Fase 0 confere que a D-03 envia a nova versão ao servidor e só a oferece quando o servidor diz que a sessão decide. A API simulada deixou de gerar evento central para a orientação da Direção, que no servidor é gravada na mesma operação da decisão (corrigia uma instabilidade de milissegundo no `verify_native_routes`).

Migração aplicada no banco local; não aplicada no Supabase. No navegador (conta `direcao2@exemplo.invalid`): D-03 do servidor; o menu lateral mostra "Direção Fictícia 2" ("DF"); registrar concessão é recusado pelo servidor com a mensagem da validação jurídica (C-01), sem gravar nada.

**Decisões de implementação a validar:**
- destinatário pelo profissional com conta (DI-07), não mais pelo nome livre;
- o escopo continua texto: a matriz de escopos e operações da DI-07 não está definida; o servidor só aplica tecnicamente um escopo idêntico ao que a política reconhece;
- o vínculo da concessão com trocas e substituições da C-14 (antes por nome) saiu do detalhe até a C-14 ser ligada;
- textos: "Uma por nome registrado" virou "Cada uma com suas versões"; notas do destinatário e do escopo atualizadas.

**Continuam pendentes (Direção):** todas as pendências anteriores de D-03 (2 e 5) e da trava C-01 foram liberadas e implementadas em 11/12/2026 (ver seção seguinte e `docs/DECISAO-LIBERACAO-FLUXOS-SENSIVEIS-C01-E-CONCESSOES.md`).

### Liberação C-01 e fluxo de solicitação/aprovação/segregação da D-03 · 11/12/2026

Com a autorização da Direção comunicada em 11/12/2026:

| Entrega | Arquivos principais |
|---|---|
| Retirada da trava jurídica C-01 (`LARMONIA_VALIDACAO_JURIDICA_C01`) mantendo competência, C2, CT-14/15/21, auditoria e versionamento; remoção de `LegalActivationNotice` em `direcao-servidor.tsx` | `src/server/servicos/direcao/ativacao-juridica.ts`, `ocorrencias.ts`, rotas `api/direcao/*`, `direcao-servidor.tsx`, `docs/DECISAO-LIBERACAO-FLUXOS-SENSIVEIS-C01-E-CONCESSOES.md` |
| Migração `20261220120000_direcao_concessoes_aprovacao`: estados `Solicitada`, `Ativo`, `Recusada`, `Revogado`, `Encerrado`, colunas `solicitante_id` e `aprovado_por` com constraints de segregação (`solicitante_id <> aprovado_por`), vedação a autossolicitação e autoaprovação e preservação do gatilho imutável | `prisma/migrations/20261220120000_direcao_concessoes_aprovacao/migration.sql`, `prisma/schema.prisma`, `src/server/autorizacao/politica.ts` |
| Solicitação (`POST/GET /api/concessoes/solicitar/`) por Coordenação ou Direção; decisão (`POST /api/direcao/concessoes/{id}/decisao/`) com aprovação/recusa por outra integrante da Direção; UI da D-03 com filtros/fases `Solicitada` e `Recusada`, solicitante/aprovador e painel de aprovação/recusa | `src/server/servicos/direcao/concessoes.ts`, `impedimento.ts`, `src/app/api/concessoes/solicitar/route.ts`, `src/app/api/direcao/concessoes/[id]/decisao/route.ts`, `src/domain/institutional-overview.ts`, `src/domain/direcao-servidor.ts`, `src/features/institutional/direction-access.tsx`, `src/styles/dv-direcao-visao.css` |
| Testes unitários, Fase 0 e Fase 1 atualizados e ampliados | `tests/direcao-servidor.test.ts`, `tests/fase1/direcao-concessoes.test.ts`, `tests/fase1/direcao-decisoes.test.ts`, `tests/fase1/direcao-hoi-conselho.test.ts`, `tests/fase1/persistencia.test.ts`, `tests/fase0/direcao-controles.test.cjs` |

### Fechamento da Direção (CT-21 na D-02, DatePicker na D-04, limpeza de legados e identidade na S-11) · 11/12/2026

| Entrega | Arquivos principais |
|---|---|
| Leitura de instrumentos (`GET /api/direcao/designacoes/`), acionamentos e desfecho em `lerSituacaoCompleta`; painel CT-21 (`PainelDesignacao`) na D-02 (`ESC-82` a `ESC-84`); teste Fase 1 | `src/server/servicos/direcao/designacoes.ts`, `situacoes.ts`, `src/app/api/direcao/designacoes/route.ts`, `src/domain/direcao-servidor.ts`, `src/features/institutional/direcao-servidor.tsx`, `direction-sensitive.tsx`, `tests/fase1/direcao-designacoes.test.ts` |
| D-04: calendário próprio (`DatePicker` com `placeholder` e `clearable`) nos filtros *De / Até* | `src/components/molecules/date-picker.tsx`, `src/features/institutional/direction-audit.tsx` |
| Limpeza de legados da Direção sem uso e leitura do nome real da sessão (`/api/sessao/`) na S-11 | `direction-controls.tsx` (removido `direction-forwarding.tsx`), `src/features/institutional/staff-profile.tsx` |

### Sino de Notificações / S-02 (`ESC-50` / `EN-30`) · 11/12/2026

Ligação do sino no shell (`notifications-bell.tsx`) e da tela S-02 (`system-screens.tsx`) ao servidor, substituindo o estado de demonstração por `GET /api/avisos/?area=` e `POST /api/avisos/leitura/`.

| Entrega | Arquivos principais |
|---|---|
| Migração `20261219120000_avisos_leitura`: tabela `leitura_aviso` (`profissional_id`, `aviso_id`, `lida_em`), só `SELECT, INSERT, UPDATE` para `larmonia_app` (EN-30; ESC-50; DPD20 D1) | `prisma/migrations/20261219120000_avisos_leitura/migration.sql`, `prisma/schema.prisma` |
| Serviço no servidor: Professor lê `listarPendencias`; Coordenação lê pedidos de `listarFila` com `ator === "Ação da coordenação"` nos próprios núcleos (Direção vê todos na área de Coordenação, e vazio na área de Direção), sem C1/C2/C3; `marcarAvisosLidos` persiste por usuário sem resolver pendência | `src/server/servicos/avisos.ts`, `src/app/api/avisos/route.ts`, `src/app/api/avisos/leitura/route.ts` |
| Domínio puro (`avisoComoNotice`) e hook `useAvisos` com sincronização entre o sino e a S-02 | `src/domain/avisos-servidor.ts`, `src/features/institutional/notices.ts`, `notifications-bell.tsx`, `system-screens.tsx` |
| Testes de unidade e servidor (Fase 1) | `tests/avisos-servidor.test.ts`, `tests/fase1/avisos.test.ts`, `tests/fase1/persistencia.test.ts` |

## Situação da integração com o servidor e o que falta · 11/12/2026

Levantamento feito em 11/12/2026 sobre a `develop` (`ce1aafa`), cruzando este registro com o código (telas que leem `/api/...` × telas que ainda leem o estado de demonstração).

| Área | Telas | Situação |
|---|---|---|
| Professor | P-01 a P-19 | Ligadas ao servidor (28 rotas em `/api/professor/`) |
| Coordenação | C-01 a C-14 | Ligadas ao servidor (55 rotas em `/api/coordenacao/`) |
| Direção | D-01 a D-05 | Ligadas ao servidor (16 rotas em `/api/direcao/`); trava C-01 retirada com autorização |
| Comuns | S-01, S-04 (login e sessão), S-02 e sino, menu lateral, S-11 (só o nome) | Ligadas (`/api/auth`, `/api/sessao/`, `/api/avisos/`) |
| Emusys (INT-01) | conector, só leitura | No servidor (`/api/integracao/`); roda só em produção, com o token |
| Atendimento | A-01 | Ligada ao servidor em 11/12/2026 (ver "Atendimento e Área Técnica ligados ao servidor") |
| Área Técnica | T-01 a T-04 | Ligadas ao servidor em 11/12/2026 (idem) |
| Formação MIL | F-01 a F-11 | Ligadas ao servidor em 11/12/2026 (ver "Formação MIL ligada ao servidor") |

**O que falta:**

1. ~~**A-01 · Fila do Atendimento e T-01 a T-04 · Área Técnica.**~~ Resolvido em 11/12/2026: autorização da Direção para trazê-las à V1.0 informada pelo responsável; ver a seção seguinte. Falta acrescentar as colunas Atendimento e Técnico à E5 (documentação da Direção).
2. ~~**F-01 a F-11 · Formação MIL.**~~ Resolvido em 11/12/2026: autorização da Direção informada pelo responsável; ver "Formação MIL ligada ao servidor". Modelo, anexos e devolutiva decididos pela Direção em 11/12/2026 (ver "Formação MIL · ministrante, estados e anexos").
3. **P-15 e S-11 · foto e preferências.** Continuam no navegador: o servidor não tem esse modelo de dados (exige decisão e migração). Os chamados de suporte técnico foram ligados ao servidor em 11/12/2026, junto com a T-04.
4. ~~**P-02 · "Vínculos encerrados"**~~ Resolvido em 12/12/2026 (ver "Pendências de backend fechadas").
5. ~~**P-10 · período e orientação da substituição (C-14) para o substituto.**~~ Resolvido em 12/12/2026 (ver "Pendências de backend fechadas").
6. ~~**Mural:** o servidor não valida o esquema de `acaoDestino`.~~ Anotação desatualizada: o servidor já aceita só `https://` ou caminho interno (`mural-configuracoes.ts`).
7. ~~**Conferência no navegador** das entregas 2 a 4 da Coordenação com o banco local (feita só para a entrega 1).~~ Feita em 12/12/2026 (ver "Itens técnicos do backend · 12/12/2026").
8. ~~**`npm run test:visual`** não roda neste ambiente (Playwright ausente do `package.json`).~~ Resolvido em 12/12/2026 (ver "Itens técnicos do backend · 12/12/2026").
9. **Conferência visual e funcional pela Direção** antes da homologação (VIS §3.7); as "Decisões de implementação a validar" de cada entrega acima entram nessa conferência.

## Atendimento e Área Técnica ligados ao servidor (F2) · 11/12/2026

Autorização da Direção para trazer A-01 e T-01 a T-04 à V1.0 (o E3 v1.2 as classificava como "C (posterior)") informada pelo responsável em 11/12/2026, junto com a autorização para ajustar os trechos de verificadores e da Fase 0 que exercitam essas telas, nas mesmas condições das telas P, C e D. Branch `feature/attendance-technical-server`.

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Migração `20261222120000_atendimento_tecnico`: competências `atendimento` e `tecnico` no CHECK de `competencia_conta`; `inconsistencia_retorno_atendimento` (ESC-44, só inclusão); `registro_tecnico` (ESC-45 a 47, versões ligadas, só inclusão); `chamado_suporte` (relato imutável, situação com nova versão) e `chamado_suporte_evento` (só inclusão) | — | `prisma/migrations/20261222120000_atendimento_tecnico/migration.sql`, `prisma/schema.prisma` |
| Competências novas e área inicial (A-01 para Atendimento, T-01 para Técnico); a designação excepcional (CT-21) continua só com Direção, Coordenação e Professor | — | `src/server/identidade/competencias.ts`, `src/domain/acesso.ts`, `src/server/servicos/impedimento.ts` |
| Fila do Atendimento: só as inconsistências encaminhadas pela C-10 ("Encaminhar ao Atendimento"), com o encaminhamento da Coordenação e os retornos; retorno com situação e texto, versão esperada, chave de operação e auditoria sem texto; não encerra e não muda a situação da Coordenação; encerrada não recebe retorno. Atendimento ou Direção | A-01 | `src/server/servicos/atendimento/fila.ts`, `GET /api/atendimento/fila/`, `POST /api/atendimento/inconsistencias/{id}/retorno/`, `attendance-queue.tsx` |
| C-10 recebe os retornos do Atendimento; "Confirmar sincronização" e "Encerrar" passam a ser alcançáveis (exigem "Correção na origem concluída") | C-10 | `coordenacao/inconsistencias.ts` (`retornosAtendimento`), `inconsistencies-view.tsx` |
| Registros técnicos versionados com os campos dos formulários aprovados (opções conferidas no servidor); registram, não executam | T-01, T-03, T-04 | `src/server/servicos/tecnico/registros.ts`, `GET/POST /api/tecnico/registros/{tipo}/` |
| Painéis: conector (ativação sem credencial, execuções, eventos, divergências, matrículas), vínculos e matrículas, matrizes MIL publicadas (as de referência ainda não publicadas aparecem como "não publicada no Portal"), funcionamento do servidor e chamados. Técnico ou Direção | T-01 a T-04 | `src/server/servicos/tecnico/paineis.ts`, `GET /api/tecnico/{integracao,vinculos,matrizes,funcionamento}/`, `technical-area.tsx` |
| Chamados de suporte: abertura em nome de uma competência da sessão; quem informou vê os próprios; Técnico e Direção veem todos e registram o retorno técnico; o solicitante acrescenta informação, diz que continua ou confirma a solução (só depois da correção) | T-04, P-15, S-11 | `src/server/servicos/chamados.ts`, `GET/POST /api/chamados/`, `POST /api/chamados/{id}/{retorno,conferencia}/`, `technical-support.tsx`, `chamados.ts`, `profile-view.tsx`, `staff-profile.tsx` |
| Contratos e conversões (funções puras) | — | `src/domain/atendimento-tecnico-servidor.ts` |

Testes: unidade `tests/atendimento-tecnico-servidor.test.ts` (novo) e área inicial em `tests/acesso.test.ts`; Fase 1 `tests/fase1/atendimento-tecnico.test.ts` (novo: positivos, negativos por perfil, E-VER, idempotência, só inclusão e auditoria sem conteúdo) e lista de migrações em `persistencia.test.ts` (156/156). Com a autorização: API simulada `tools/api-simulada-atendimento-tecnico.cjs` (mesmas regras do servidor) usada por `verify_native_routes.cjs` (ensaio numa cópia antes; as gravações viraram `onSubmit`; as duas inconsistências do cenário D→A passam a ser marcadas como encaminhadas ao Atendimento, como o servidor exige; nenhuma asserção afrouxada) e pelo harness da Fase 0 (`h.usarApiAtendimentoTecnico`): ESC-44 em `coordenacao-institucional`, ESC-21/22 no mesmo arquivo (o `changeTicket` do protótipo virou o retorno técnico da T-04, com os mesmos critérios) e ESC-21 em `concorrencia`.

Migração aplicada no banco local; **não aplicada no Supabase** (depende de novo pedido). Contas fictícias no banco local: `atendimento@exemplo.invalid` e `tecnico@exemplo.invalid` (LF-01B, decisor Direção Fictícia). Conferência por HTTP num servidor local: Atendimento lê a fila e registra o retorno (versão antiga recusada com E-VER); Técnico recebe 403 na fila do Atendimento e o Atendimento, 403 nas rotas técnicas; a T-02 do Técnico sem nenhum nome de aluno; registro técnico e chamado com retorno técnico gravados; as cinco telas respondem 200. Conferência visual no navegador ainda não feita.

**Decisões de implementação a validar:**
- A-01 mostra só as encaminhadas ao Atendimento (E3: "resolver somente os encaminhamentos operacionais recebidos"); o protótipo listava todas as inconsistências;
- E5 v1.6 não tem coluna para Atendimento nem para Técnico: o Atendimento lê só o necessário para conferir no Emusys (pessoa, Jornada, tipo, nome e data informados, relato, encaminhamento); o Técnico não recebe nome de aluno nem descrição de Jornada (T-02 por referência técnica); a Direção, pela Área Técnica do seu menu, recebe os nomes;
- Direção registra retorno da A-01, registros técnicos e retorno técnico de chamado (origem `direcao`, autoria real), como no protótipo, onde a Direção percorria essas telas;
- T-02 agrupa por situação do vínculo e filtra por núcleo (o protótipo agrupava por instrumento do catálogo de demonstração); T-03 lista primeiro as matrizes publicadas;
- protocolo do chamado exibido como os 8 primeiros caracteres do identificador.

## Formação MIL ligada ao servidor (F2) · 11/12/2026

Autorização da Direção para trazer a Formação MIL (F-01 a F-11) à V1.0, com tabelas no banco do Portal, informada pelo responsável em 11/12/2026 (o E3 v1.2 a classificava como "C (posterior)"; PDV-04; EN-36 "a levantar quando autorizado"), junto com a autorização para ajustar os trechos de verificadores e da Fase 0 das telas F, nas mesmas condições das demais áreas. Branch `feature/formation-mil-server`.

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Migração `20261223120000_formacao_mil` (modelo proposto pela AXION): `formacao_oferta` (identidade da oferta) e `formacao_registro` (versionado, só inclusão, por tipo, oferta e professor: oferta, interesse, reflexão, aplicação, formação externa, validação, encaminhamento, síntese; alvo de cada tipo conferido no banco) | — | `prisma/migrations/20261223120000_formacao_mil/migration.sql`, `prisma/schema.prisma` |
| Serviço: mesmos campos e opções dos formulários aprovados; oferta por Coordenação ou Direção; interesse, reflexão, aplicação e formação externa só pelo próprio professor (o identificador vem da sessão); validação, encaminhamento e síntese pela Coordenação com o professor no seu núcleo ou pela Direção; categoria D (reflexão, aplicação, síntese) só do próprio professor, da Coordenação do núcleo ou da Direção com finalidade declarada registrada na auditoria (DI-08); versão esperada, chave de operação, auditoria sem conteúdo | — | `src/server/servicos/formacao.ts`, `GET /api/formacao/`, `GET /api/formacao/gestao/`, `GET /api/formacao/professores/{id}/`, `POST /api/formacao/ofertas/`, `POST /api/formacao/registros/` |
| Telas do professor com a mesma composição: catálogo do banco, interesse, reflexão, aplicação e formação externa pelo servidor; nome da própria conta no lugar do nome fixo | F-01 a F-09 | `src/features/formacao/classroom.tsx`, `formacao-servidor.tsx` (`FormacaoProfessorProvider`, `FormacaoForm`) |
| Gestão: nova oferta, encaminhamento e validação da formação externa por professor acompanhado (seletor na tela) | F-11 | `formation-management.tsx`, `GestaoFormacaoProvider` |
| Síntese de desenvolvimento por professor, com as reflexões e aplicações registradas; a Direção declara a finalidade antes de abrir | F-10 | `formation-synthesis.tsx`, `DesenvolvimentoProvider` |
| Contratos e conversão para o mapa de registros com as chaves do protótipo | — | `src/domain/formacao-servidor.ts` |

Testes: unidade `tests/formacao-servidor.test.ts` (novo); Fase 1 `tests/fase1/formacao.test.ts` (novo: permissões por tipo e perfil, Coordenação sem núcleo, categoria D com finalidade e registro da leitura, E-VER, só inclusão, auditoria sem conteúdo) e lista de migrações (160/160). Com a autorização: API simulada `tools/api-simulada-formacao.cjs` usada por `verify_native_routes.cjs` (F-07 e F-09; ensaio numa cópia; gravações viraram `onSubmit`; nenhuma asserção afrouxada) e pelo harness (`h.usarApiFormacao`, ESC-48 em `coordenacao-institucional`).

Migração aplicada no banco local; **não aplicada no Supabase** (depende de novo pedido). Conferência por HTTP e no navegador ainda não feitas para as telas F (as contas fictícias de Professor e Coordenação têm senha que não foi alterada).

**Decisões de implementação a validar:**
- modelo de dados proposto (registro genérico versionado por tipo, oferta e professor), sem entidade de turma, inscrição, presença ou conclusão: o protótipo não registrava esses estados (eram da F-12, retirada);
- catálogo só do banco: as três ofertas de demonstração (`baseOffers`) e os materiais/avisos de `demo-formacao.ts` não viram dados; materiais seguem de demonstração;
- encaminhamento, formação externa, validação e síntese passam a ser por professor (o protótipo tinha um professor fixo e encaminhamento por oferta); F-11 e F-10 ganharam um seletor de professor acompanhado;
- anexos não são guardados (política de anexos VJ-15; ESC-49 segue POS-V1): o anexo do protótipo virou um aviso, e a evidência é a referência em texto do próprio formulário;
- a síntese da F-10 é leitura da Coordenação e não aparece para o professor;
- devolutiva da atividade (F-07): sem autor definido depois da retirada da F-12; a tela continua mostrando "aguardando devolutiva".

### Formação MIL · ministrante, estados e anexos · 11/12/2026

Decisões da Direção comunicadas pelo responsável em 11/12/2026 e registradas em `docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md`: manter o registro versionado por tipo (o EN-36 deixa a estrutura "a levantar quando autorizado"), com os estados do guia funcional como tipos próprios; liberar a VJ-15 para a Formação, com anexos guardados no próprio banco; reabrir a Área do ministrante (F-12), com o ministrante designado por oferta entre os profissionais com conta ativa; F-12 no padrão leve da F-11, a validar na conferência visual.

| Entrega | Telas | Arquivos principais |
|---|---|---|
| Migração `20261224120000_formacao_ministrante_anexos`: tipos presença, conclusão, devolutiva e material; estados de cada tipo restritos também no banco; `formacao_ministrante` (designação com histórico, uma aberta por oferta, só o encerramento muda); `formacao_anexo` (PDF, PNG, JPG ou TXT de até 2 MB, conteúdo no banco, só inclusão) | — | `prisma/migrations/20261224120000_formacao_ministrante_anexos/migration.sql`, `prisma/schema.prisma` |
| Designação do ministrante (Coordenação ou Direção; conta ativa exigida; troca encerra a anterior na mesma transação) e Área do ministrante (só ofertas designadas e os participantes delas: interesse vigente "Tenho interesse"/"Preciso de informações", encaminhamento ou presença) | F-11, F-12 | `src/server/servicos/formacao.ts` (`designarMinistrante`, `lerAreaMinistrante`), `GET/POST /api/formacao/ministrante/` |
| Presença (justificativa obrigatória na ausência ou dispensa), conclusão e material: ministrante vigente ou gestão; devolutiva: só o ministrante vigente; o professor vê presença, conclusão e devolutiva próprias e o material de todas as ofertas | F-03, F-05, F-07, F-12 | `formacao.ts` (`registrarFormacao`), `classroom.tsx`, `minister-area.tsx` |
| Anexos: tipo conferido pelo conteúdo (assinatura do arquivo), presos à versão vigente do registro, download com a permissão do registro (categoria D: Direção com finalidade declarada), sempre como anexo, sem cache e com `nosniff`; auditoria sem nome nem conteúdo | F-02, F-07, F-09, F-11, F-12 | `formacao.ts` (`enviarAnexo`, `baixarAnexo`), `POST /api/formacao/anexos/`, `GET /api/formacao/anexos/{id}/`, `AnexosFormacao` |
| F-12 no catálogo, na rota `/formacao/f-12/`, no menu da Formação do professor e na F-11 (abre no menu da área de quem a abriu) | F-12 | `screen-catalog.json`, `navigation.ts`, `screens.tsx`, `screen-page.tsx`, `portal-shell.tsx` |

Testes: Fase 1 `tests/fase1/formacao-ministrante.test.ts` (novo: designação, histórico, acesso só à oferta designada e aos participantes, perda de acesso na troca, devolutiva só do ministrante, estados restritos no banco, anexos com conteúdo conferido, limite, permissões de download e auditoria) e lista de migrações (163/163); unidade em `tests/formacao-servidor.test.ts`; a API simulada da Formação passou a cobrir os tipos novos, o ministrante e os anexos.

Migração aplicada no banco local; **não aplicada no Supabase**. Conferência por HTTP e no navegador ainda não feitas.

**Decisões de implementação a validar:**
- presença e conclusão são por oferta (edição), como o guia funcional (F-03, F-11, F-12) e o protótipo; presença por encontro não está prevista na documentação e não foi implementada;
- participantes da F-12 = professores com interesse vigente "Tenho interesse"/"Preciso de informações", encaminhados ou com presença registrada;
- material da oferta segue os campos da F-12 do protótipo (título, orientação, referência no Classroom) e aceita anexos lidos por qualquer professor;
- anexos não são apagados nem substituídos (só inclusão); um novo arquivo entra ao lado dos anteriores.

**Conferência visual da F-12 (11/12/2026):** capturas em computador e celular com dados fictícios, blocos, regras e perguntas para a Direção em `docs/CONFERENCIA-VISUAL-F12.md` (imagens em `docs/conferencia/f-12/`). Ajustes feitos ao preparar a conferência: cabeçalho duplicado retirado (a F-12 entrou na lista de telas com cabeçalho próprio, como a F-11); reflexão e aplicação do participante passaram a mostrar a versão vigente com os campos, além do histórico; seletores com nomes longos deixaram de alargar a página no celular (`gf-formacao-gestao.css`, só `min-width`/`max-width`). Decisão da Direção pendente.

### Formação MIL · lacunas do guia funcional fechadas · 11/12/2026

Pedido do responsável ("faça tudo o que falta") depois do levantamento das lacunas em relação ao guia funcional (F-01 a F-12). Sem regra nova além do texto do guia: vagas e prazo são informativos (o guia não diz que bloqueiam), e a revisão de efeito é respondida pela devolutiva do ministrante.

| Lacuna (guia funcional) | Entrega | Arquivos |
|---|---|---|
| F-03 · consultar conclusão e justificativa | Histórico mostra a conclusão registrada e a justificativa da presença | `classroom.tsx` |
| F-11 · acompanhar presença e devolutivas | Bloco "Presença e conclusão" do professor acompanhado na oferta selecionada (a devolutiva, categoria D, fica com o ministrante e o professor) | `formation-management.tsx` |
| F-02 · funções, modalidades, núcleos e atuação como ministrante | Perfil com núcleos e modalidades das Jornadas como titular e as ofertas que a pessoa ministra | `classroom.tsx` |
| F-05 · ministrante | Banner da turma mostra o ministrante designado (sem designação, o campo da oferta) | `classroom.tsx` |
| F-05/F-11 · vagas | Campo "Vagas" (inteiro positivo, opcional) na oferta; contagem de professores com "Tenho interesse", sem nomes | `formacao.ts` (`inscritos`), F-05, F-11 |
| F-07 · prazo e critério explícitos | Campo "Prazo da atividade" (data, opcional) na oferta; a F-07 mostra prazo e critério | `formacao.ts`, `classroom.tsx` |
| F-09 · enviar para revisão de efeito | Campo "Situação da aplicação" (Em planejamento, Enviada para revisão de efeito); a F-12 mostra a situação ao ministrante, que responde na devolutiva | `formacao.ts`, `classroom.tsx`, `minister-area.tsx` |
| F-01/F-06 · trilha e materiais | Ofertas do banco usam só os arquivos anexados pelo ministrante ao material (download real); o conteúdo de `demo-formacao.ts` fica só para as ofertas de demonstração; a turma padrão passou a ser a primeira oferta do catálogo | `classroom.tsx` (`classOf`) |

Testes: Fase 1 com vagas e prazo inválidos, situação da aplicação fora da lista e contagem de inscritos sem nomes (164/164); `npm test` 225/225 e Fase 0 com 96 aprovados e 14 `todo`.

Conferência por HTTP e captura no servidor local (11/12/2026, contas fictícias `ministrante@exemplo.invalid` e `direcao3@exemplo.invalid`, criadas pelo LF-01B no banco local): anexo de material enviado pelo ministrante e baixado como arquivo (`Content-Disposition: attachment`, `nosniff`), 401 sem sessão; gestão com professores acompanhados, ministrante e inscritos; F-10 da Direção recusada sem finalidade (422); F-03, F-04, F-05, F-07, F-10, F-11 e F-12 renderizadas com os dados do banco, sem erros.

## Pendências de backend fechadas · 12/12/2026

Branch `feature/backend-residuals`.

| Pendência | Entrega | Arquivos |
|---|---|---|
| Contador da C-02 no menu da Direção lia o estado de demonstração | Lê a fila do servidor (`/api/coordenacao/apoio/`) | `portal-shell.tsx` |
| P-02 · "Vínculos encerrados" (guia funcional P-02; CFF-01.1, item 4) | Leitura própria só do professor da sessão: Jornadas cuja titularidade dele terminou com a entrada de outro titular (C-14) e sem período vigente dele; devolve pessoa, Jornada, novo titular e data, sem o motivo da troca e sem ligação para a Jornada (o antigo titular deixa de ter acesso; E5 v1.6) | `src/server/servicos/professor/vinculos-encerrados.ts`, `GET /api/professor/vinculos-encerrados/`, `roster.tsx` |
| P-10 · período e observação da substituição | A leitura do registro da aula entrega ao substituto (só a ele) o período e a observação registrados na C-14; a P-10 mostra "Acesso até" e "Orientação da Coordenação" | `registro-aula.ts` (`substituicao`), `professor-servidor.ts`, `records.tsx` |
| Mural · `acaoDestino` | Já validado no servidor; anotação corrigida | — |

Auditoria das leituras do estado de demonstração: além do contador, `CoordinationReport`, `CoordinationLearningMap`, `MapValidation`, `Guidance` e o ramo sem `coordination` do `JourneyHistory` não são renderizados por nenhuma tela ligada ao servidor, mas são exercitados por verificadores e testes da Fase 0 (`verify_native_routes.cjs`, `consolidacao.test.cjs`, `registros-professor.test.cjs`); ficam como legado sem tela, sem remoção (regra 11).

Testes: Fase 1 `tests/fase1/professor-vinculos-substituicao.test.ts` (novo: vínculo encerrado só para o antigo titular, sem o motivo, E-PERM para quem não é Professor; substituição entregue só ao substituto) (166/166); `npm test` 225/225 e Fase 0 com 96 aprovados e 14 `todo`; build ok. Sem migração.

**Decisão de implementação a validar:** o antigo titular vê o vínculo encerrado na P-02, mas não abre mais a Jornada (o protótipo levava à P-13; o servidor recusaria, pela E5).

## Itens técnicos do backend · 12/12/2026

- **Dependência com vulnerabilidade:** o `prisma` 7.10.1 fixa o `effect` 3.20.0, que tem uma falha de ReDoS em `Schema.TemplateLiteral` (alerta alto do Dependabot). Mesmo o `prisma` mais novo fixa essa versão. Um `overrides` no `package.json` força `effect@^3.22.1`, instalado como 3.22.6. O `npm audit` não aponta mais vulnerabilidades e o Prisma gera e valida o schema.
- **Regressão visual com login:** o `playwright` entrou nas dependências de desenvolvimento. `tools/regressao-visual.cjs` passou a:
  - entrar com uma conta fictícia por perfil, lida de um JSON fora do repositório (`CONTAS`);
  - reprovar a captura que termina no acesso (S-01), porque sem sessão toda tela vira o login;
  - esperar a janela quando o limite de 5 logins por minuto responde 429;
  - aceitar um navegador instalado com `PLAYWRIGHT_CHANNEL`, por exemplo `msedge`.
- **Como rodar:** cada instância precisa de `LARMONIA_URL_BASE` com o próprio endereço, senão o Better Auth recusa a origem (403). Exemplo: `LARMONIA_URL_BASE=http://127.0.0.1:3100 next start -p 3100`.
- **Resultado:** com duas instâncias do mesmo código sobre o banco local, deu 26/26 capturas dentro do limite (13 telas em 1280 e 390 px). As telas foram as reais, com sessão.
- **Ampliar às telas da V1.0 (F-03):** fica pendente. As rotas da ferramenta ainda são as 13 do plano E6, com os identificadores fictícios do protótipo (`?j=helena-v`).
- **Conferência no navegador das telas C (entregas 2 a 4):** feita com navegador sem interface, a conta fictícia `coordenacao@exemplo.invalid` e uma Jornada fictícia do núcleo Formação Musical 7+, sobre o banco local.
  - Foram 16 aberturas: C-01 a C-14, mais C-07 e C-08 com Jornada. Nenhum erro no console, nenhuma resposta 4xx ou 5xx da API e nenhuma mensagem de falha na tela.
  - **Defeito encontrado e corrigido:** a C-05 aberta com uma Jornada do servidor (`?j=<uuid>`, o link "Abrir" da lista) mostrava "Jornada não encontrada". O `Management` ainda conferia o id nos dados de demonstração (`personById`). Agora o id do servidor vai à `JourneyFullView`, que lê a Jornada e trata a ausência pelo servidor, como o cabeçalho em `screen-page.tsx` já fazia. O teste da Fase 0 em `tests/fase0/jornada-completa.test.cjs` cobre o caso.
- **C-12 sem edição fixa (conferência no Chrome com a Coordenação, 12/12/2026):** com o banco sem nenhuma edição, a C-12 mostrava "Recital Larmonia 2026", que é o valor padrão do filtro herdado do protótipo.
  - Agora a edição em foco é a escolhida, se ainda existir, ou senão a mais recente entre as edições do servidor e as das indicações.
  - Sem nenhuma, a tela mostra "Nenhuma edição registrada" e orienta a criar a edição em "Gerenciar edições".
  - Indicação de Recital sem edição vinculada aparece como "Sem edição definida".
  - Teste da Fase 0 em `tests/fase0/recital-edicoes.test.cjs`.
  - O texto fixo do Recital no mural (`demo-mural.ts`, `mural.tsx`) e no `domain/recital.ts` não mudou: é da P-01 e da P-07, a conferir à parte.
