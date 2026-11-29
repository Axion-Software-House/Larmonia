# Plano final de execução da Etapa A · correções funcionais localizadas

Data: 11/11/2026. Base: `e099e59`, tag `stitch-d04-2026-11-10`.

**Este é um plano. Nada foi executado.** A execução depende de autorização expressa da Direção.

Documentos de origem, preservados em `fase1-mil-etapa-a/`:

- `ETAPA_A_DIAGNOSTICO_CORRECOES_LOCALIZADAS.md`, com linhas e trechos de código;
- `ETAPA_A_MATRIZ_IMPACTOS.md`;
- `ETAPA_A_PLANO_TESTES.md`.

Este plano os consolida e incorpora as decisões de 11/11/2026.

## 1. Efeito das 12 decisões sobre a Etapa A

| Correção | Decisões examinadas | Efeito |
| --- | --- | --- |
| A1 · Autoria (C-01, C-07, C-08) | DI-09; MIL-10 (Singular); MIL-11 (relatórios); M-10 (MISA coerente) | **Nenhuma alteração.** A Evolução MISA da C-08 continua válida (M-10 coerente); só muda a atribuição de autoria |
| A2 · Situação temporal (C-14, D-03) | DI-06, DI-07 | **Nenhuma alteração** |
| A3 · Relatórios (D-01) | MIL-11 (semestral) | **Nenhuma alteração.** O tipo "Relatório semestral" continua sendo o critério da A3.1 |
| A4 · Acessibilidade | MIL-07 (Tom de Voz) | **Nenhuma alteração.** Nenhum texto novo é criado pela A4 |
| A5 · `ExperienceList` | DI-09 | **Nenhuma alteração** |
| A6 · Origem das orientações | DI-03, DI-09; **A6.2 aprovada como referência** | **Opção definida: A6.2.** Opções A6.1 e A6.3 descartadas |
| Nomes dos níveis, Base Musical, Canto, campos, relatórios para adultos | MIL-04, MIL-05, MIL-06, MIL-11, MIL-12 | **Fora da Etapa A.** São pendências futuras sem autorização (EF-01 a EF-10). A Etapa A não toca em `pedagogy.json`, matrizes, níveis nem textos de relatório |

**Conclusão:** as decisões não alteram nenhuma correção prevista e não acrescentam correções à Etapa A. Apenas fixam a A6 na alternativa A6.2.

## 2. Ordem de execução

| Passo | Correção | Motivo da posição |
| --- | --- | --- |
| 0 | Linha de base | Reproduz os resultados de referência antes de qualquer mudança |
| 1 | **A5** · remover `ExperienceList` | Menor risco; nenhum efeito visual; limpa código de autoria fixa |
| 2 | **A3** · "aprovadas" na D-01 (A3.1) | Uma linha; sem domínio |
| 3 | **A2** · situação temporal na C-14 | Reusa `concessionPhase`; um arquivo |
| 4 | **A1** · autoria na C-01, C-07, C-08 | Três arquivos; só rótulos e fallback |
| 5 | **A6** · origem das orientações (A6.2) | Único passo com campo aditivo de domínio; depende de A1 estar estável |
| 6 | **A4** · acessibilidade | Por último. O contraste altera pixels em muitas telas e exige regressão visual autorizada |

## 3. Arquivos afetados

Todos os caminhos ficam em `codigo/src/`.

| Correção | Arquivos | Linhas de referência (`e099e59`) |
| --- | --- | --- |
| A5 | `features/professor/experiences.tsx` | Função `ExperienceList` (150 a 560) e imports exclusivos: `Music2Icon`, `MicIcon`, `ParticipationProgramming`, `Offers`, `Collection`, `Identity`, `useDraft`, `searchText`, `useState`, `calendarOffers`, `Disclosure`, `Field`, `Select`, `versions`, `exportCsv` |
| A3 | `features/institutional/direction-home.tsx` | 360 (texto "concluídas") |
| A2 | `features/coordenacao/transitions-view.tsx` | 493 a 520 (`Concessions`); import de `concessionPhase` de `domain/institutional-overview.ts`, sem alterá-lo |
| A1 | `features/coordenacao/reports-view.tsx`; `features/coordenacao/home-view.tsx`; `features/coordenacao/levelings-view.tsx` | `reports-view` 411; `home-view` 120, 141, 162, 184, 203, 216, 523; `levelings-view` 486 e 1011 |
| A6 | `domain/models.ts` (campo opcional `origin` em `LogEntry`); `domain/support.ts` (`decide` recebe a origem); `features/institutional/direction-sensitive.tsx` (D-02 grava "direcao"); chamador da C-03 (grava conforme `useActingAuthor`); `features/professor/orientations-view.tsx` 129; `features/professor/timeline-view.tsx` 310 e 315; `features/professor/support.tsx` 376 | |
| A4 | `features/institutional/direction-access.tsx` 214 e 227; `styles/d02.css` 76 e 89; `features/professor/map-view.tsx` 133; componente do quadro `.lk-board` da C-06; token do texto neutro pequeno, **só se autorizado** | |

**Regras de alcance:**

- Nenhum outro arquivo é alterado.
- Os testes existentes não são modificados. Os testes novos ficam em arquivos novos.

## 4. Dependências

| Correção | Depende de | Observação |
| --- | --- | --- |
| A5 | Nada | |
| A3 | Nada | A3.2 ("entregues") só se a Direção pedir; acrescentaria `delivered` a `CycleLine` |
| A2 | `concessionPhase` existente | Sem alterar a regra |
| A1 | Nada | `teacherOf` continua em filtros e em "Professor responsável" |
| A6 | A1 concluída; aprovação da A6.2 (feita) | Campo aditivo, sem migração; registros antigos ficam sem origem |
| A4 | A1 a A6 concluídas | Para que a regressão visual final cubra todas as mudanças de texto |
| Todas | Nenhum backend | Autoria e origem confiáveis em produção dependem da DI-10 |

## 5. Riscos

| Correção | Risco | Mitigação |
| --- | --- | --- |
| A5 | Import órfão quebra o `tsc` | Remover só os imports exclusivos listados; `tsc` imediato |
| A3 | Nenhum relevante | |
| A2 | `qa_c14` espera "Ativo" | Manter a situação registrada visível ao lado da calculada |
| A1 | Exibir "Autoria não informada" onde antes havia nome | É o comportamento aprovado (DI-09); nenhum registro é reescrito |
| A6 | Mudança de domínio; quebra de `qa_p10_12` ("Orientação vigente") e `qa_p13_15` ("Orientação da Coordenação") | Campo opcional; manter o prefixo "Orientação vigente"; orientações da semente continuam da Coordenação |
| A4 | Contraste altera pixels em P, C e F | Executar o ajuste de token **só com autorização específica** e lista prévia das diferenças esperadas |
| Geral | Mudar a composição visual aprovada no Stitch | Sem mudança de layout, classes de estilo ou estrutura de tela; regressão de pixels |

## 6. Testes

### 6.1 Linha de base (passo 0)

Resultados reais da última reconstrução sobre `e099e59`:

| Verificação | Resultado |
| --- | --- |
| `npm ci`, typecheck, `npm test`, `npm run test:legacy`, build | Aprovados |
| QA P + C | 1200 de 1201 (falha conhecida do `qa_p04_06`) |
| AUD-23 / titularidade / temporal / identidade | 134 / 474 / 122 / 94 |
| D-01 / D-02 / D-03 / D-04 | 51 / 44 / 44 / 47 |

### 6.2 Bateria obrigatória após cada correção

1. `npx tsc --noEmit`
2. `npm test`
3. `npm run test:legacy`
4. `npm run build`
5. QA completo (`executar_qa_completo.sh`, 27 scripts)
6. Regressão de pixels das rotas afetadas (1280 e 390 px), com lista prévia das diferenças esperadas
7. Cenários pertinentes da Auditoria Integrada P + C + D

### 6.3 Testes específicos

Os testes T-A1-1 a T-A6-5 de `fase1-mil-etapa-a/ETAPA_A_PLANO_TESTES.md` ficam mantidos.

**Para a A6, prevalece a A6.2:**

- **T-A6-4:** entrada antiga sem origem exibe "Orientação vigente", sem origem presumida;
- **T-A6-6 (novo):** autor demonstrativo com a palavra "Direção" numa entrada antiga **não** gera rótulo de Direção (nenhuma inferência pelo nome).

### 6.4 Testes existentes sensíveis

| Teste | Correção | Cuidado |
| --- | --- | --- |
| `qa_c14.py` ("Ativo") | A2 | Situação registrada mantida |
| `qa_p10_12.py` ("Orientação vigente") | A6 | Prefixo mantido |
| `qa_p13_15.py` ("Orientação da Coordenação") | A6 | Orientações da semente continuam da Coordenação |
| `qa_c08.py` (autor do mapa) | A1 | Só a Evolução MISA muda |
| `qa_p04_06.py` | Nenhuma | Falha conhecida; não corrigir sem autorização |

## 7. Critérios de aceite

| Correção | Aceite |
| --- | --- |
| A5 | Build com as mesmas rotas e páginas da referência (identificador de build normalizado); `tsc` e testes aprovados |
| A3 | Ciclo de relatório semestral mostra "X de Y aprovadas"; ciclo de mapa mantém "concluídas" |
| A2 | Concessão vencida aparece encerrada na C-14 e na D-03, com a situação registrada visível |
| A1 | Nenhum titular exibido como autor sem autor gravado; rótulos por tipo na C-01; autor por observação na Evolução MISA; nenhum campo `author` alterado no estado |
| A6 | Orientação gravada pela D-02 ou pela C-03 com `acting=direcao` exibe "Orientação vigente da Direção"; orientação da Coordenação inalterada; entrada antiga sem origem exibe "Orientação vigente"; situação, próximo passo e destinatário inalterados; fundamentação restrita fora das telas P |
| A4 | Sem salto de títulos na D-03; foco visível na busca D-02 a D-04; sem `aria-valid-attr-value` na P-08 e sem `definition-list` na C-06; contraste conforme autorização; D-01 a D-05 continuam sem violações |
| Geral | Sem nova falha em nenhuma bateria; `qa_p04_06` com a mesma falha conhecida; diferenças visuais restritas às autorizadas |

## 8. Impactos visuais

| Correção | Impacto | Telas |
| --- | --- | --- |
| A5 | Nenhum | |
| A3 | Texto | D-01 |
| A2 | Texto | C-14 |
| A1 | Textos de rótulo | C-01, C-07, C-08 Evolução |
| A6 | Textos de origem | P-12, P-13, P-06 |
| A4 | Foco (só no foco); contraste imperceptível, com pixels alterados, **se autorizado** | D-02 a D-04; P, C e F |

**Composição visual do Stitch preservada:** sem mudança de layout, grade, espaçamento, componentes ou hierarquia visual.

## 9. Marcos de versionamento

| Marco | Ação |
| --- | --- |
| Início | Branch `etapa-a` a partir de `e099e59`. O histórico e as tags existentes não são reescritos |
| Por correção | Um commit por correção, com mensagem "Etapa A · A5: …" e assim por diante, e a atribuição do assistente |
| Tags | `etapa-a-a5-2026-MM-DD`, `etapa-a-a3-…`, `etapa-a-a2-…`, `etapa-a-a1-…`, `etapa-a-a6-…`, `etapa-a-a4-…` após cada bateria aprovada |
| Fim | Tag `etapa-a-concluida-2026-MM-DD`; documentação em `codigo/docs/ETAPA-A-*.md`; novo pacote completo |

## 10. Critérios de interrupção

A execução para, e a Direção é consultada, se:

1. qualquer teste existente falhar de forma nova, ou a correção exigir alterar um teste existente;
2. a correção exigir mudar regra pedagógica, permissão, categoria de informação ou a Governança v1.1;
3. a correção exigir alterar layout aprovado no Stitch, ou a regressão de pixels mostrar diferença não prevista;
4. o alcance ultrapassar os arquivos listados na seção 3;
5. a A6 exigir migração de registros ou inferência de origem;
6. o ajuste de contraste da A4 não tiver autorização específica;
7. surgir dependência de backend, Emusys ou schema SQL.

## 11. Procedimento de reversão

| Situação | Procedimento |
| --- | --- |
| Falha durante uma correção, antes do commit | Descartar as mudanças da área de trabalho e voltar ao último marco |
| Falha depois do commit | `git revert` do commit da correção (sem `reset` e sem reescrita de histórico), seguido da bateria completa |
| Reversão total | Voltar o trabalho a `e099e59` (tag `stitch-d04-2026-11-10`), que permanece intacto |
| Estado da sessão | A A6 não migra dados; registros gravados com `origin` continuam legíveis pela versão anterior, que ignora o campo |
| Pacote | O pacote `Portal_Larmonia_Completo_Referencias_Oficiais_MIL_2026-11.zip` permanece como ponto de restauração completo |

## 12. Fora da Etapa A

- Etapa B: situação, próximo passo, destinatário da resposta, botão "Responder à Coordenação".
- Evoluções futuras EF-01 a EF-10.
- Backend, schema SQL, Emusys, publicação.
