# Incorporação das telas P finais do Stitch — P-07, P-08 e P-09

Data: 26/09/2026. Situação: **P-07, P-08 e P-09 incorporadas; aguardando revisão.** É uma incorporação parcial: as diferenças que restaram estão listadas abaixo. P-10 em diante não foram alteradas. P-01 a P-06 (aprovadas e congeladas) seguem idênticas pixel a pixel.

Regra aprovada: fidelidade ao Stitch = reproduzir a arquitetura visual sem fabricar dados, estados, taxonomias ou funcionalidades.

## 1. Estado inicial

- Base oficial: `Portal_Larmonia_P04_Densidade_2026-09-26.zip`, HEAD `3a103f2`. Primeiro commit deste bloco: `6138d92` (registro da aprovação de P-04/P-05/P-06, tag `p04-p06-aprovadas`).
- Referências: `Portal_Larmonia_P_Parte_02.zip` (p07_experi_ncias, p08_mapa_de_nivelamento, p_09_relat_rio_semestral; desktop e mobile), renderizadas localmente.

## 2. Inventário curto (antes × Stitch)

| Tela | Antes | Stitch final |
|---|---|---|
| P-07 | Cabeçalho antigo; mural "Programação e participações"; identidade; lista de ofertas com filtros; lista de indicações com filtros; botão "Nova indicação" com formulário longo; apresentações | Voltar + caminho; título com etiqueta; identidade; abas Disponíveis/Minhas indicações e filtro por tipo; cartões de experiências abertas com ação "Indicar…"; ficha de indicação docente; indicações registradas na lateral |
| P-08 | Cabeçalho antigo; botões Musical/Técnico e Nível 1–5; lista de selects; checkbox; indicadores; texto; "Revisar mapa completo"; histórico | Voltar + caminho; título; "Leitura curricular atual" em cartões por dimensão; barra com rascunho, histórico e ação principal; dimensões numeradas em acordeão com régua de níveis, diretriz do nível, conteúdos com estado e síntese; histórico em linha do tempo |
| P-09 | Cabeçalho antigo; etapas; aviso de ajuste; cinco campos em coluna; histórico; entrega | Título com estado e histórico; identidade; aviso da Coordenação; cinco blocos numerados com estado (Preenchido/Opcional), bloco devolvido destacado com a nota da Coordenação; "Dados de apoio" na lateral; barra de envio |

## 3. Arquivos

- **Novos:**
  - `features/professor/experience-view.tsx` (P-07)
  - `features/professor/map-view.tsx` (P-08)
  - `features/professor/report-view.tsx` (P-09)
  - `styles/p07-p09.css`
  - este documento
- **Alterados:**
  - `components/organisms/record-form.tsx`: variante Stitch ampliada, sem afetar P-04/P-05 nem as telas sem variante. Ganhou campos condicionais (`when`), seções recolhíveis com estado e texto de contexto (`collapsible`, `status`, `lead`), rótulo do rascunho e ícone do envio.
  - `features/professor/experiences.tsx`: indicação extraída em `indicationFields`/`saveIndication`, com a mesma regra; `PresentationForm` exportado. A lista da Coordenação não mudou.
  - `features/professor/learning.tsx`: P-08 do professor passa a usar o `MapView`. A consulta da Coordenação (`readOnly`) e a Evolução (P-16) não mudaram.
  - `features/professor/records.tsx`: P-09 do professor passa a usar o `ReportView`. C-07 não mudou.
  - `templates/screen-page.tsx`: P-07 usa `TeacherExperiences`; P-07/08/09 desenham o próprio cabeçalho.
  - `app/layout.tsx` e `prototipo/entry.tsx`: nova folha de estilo.

## 4. Componentes

- **Reutilizados:** `RecordTop`, `RecordTitle`, `RecordIdentity`, `SoftChip`, `ContextPanel`, `RecordForm` (variante Stitch), `.lp-rec`, `.lp-form`, `.lp-rec-versions`, `.lp-rec-note`, `.lp-rec-primary`, `.lp-rec-soft-button`, `ds-segmented`, `ReportSteps`, `MapArchive`, `RecordTopics`, `PresentationForm`, `exceptionStatus`.
- **Novos (só apresentação):**
  - `StateTag` (etiqueta de estado)
  - `MapView`, `TeacherExperiences`, `ReportView`
  - seção recolhível do formulário

  Não foi criado sistema visual próprio para este bloco.

## 5. P-07 — Experiências

- Contexto automático: aluno, instrumento, núcleo e professor aparecem na ficha. A experiência escolhida preenche "Oferta / edição".
- **Experiências disponíveis:** apenas as reais.
  - Recital Larmonia 2026 (9 a 11 de outubro, Sesc Cajuína).
  - Ofertas criadas pela Coordenação, com objetivo, público, condição de acesso e vagas confirmadas pela Coordenação.
  - Cartão "Outra experiência musical", com os tipos oficiais: Encontro, Sessão, Prática de Banda, outra, avaliar com a Coordenação.
- **Ficha de indicação:** mesmos campos e a mesma regra. Aparecem só os campos que se aplicam: leitura do Recital só no Recital, "Qual outra" só em Outra, função só em Prática de Banda. O pedido duplicado continua bloqueado. A indicação entra como "Em análise · Participação não confirmada".
- **Indicações da jornada:** estado real, participação, oferta, presença registrada pela Coordenação, devolutiva e histórico. "Preparar apresentação" só aparece depois de a Coordenação confirmar.
- A disponibilidade do professor para os Encontros Musicais foi mantida (painel "Programação institucional").
- **Sem:** "inscrito", "vaga confirmada", medalhas, pontuação ou nível coletivo.

## 6. P-08 — Mapa de nivelamento

- Matriz oficial do instrumento (`pedagogy.matrices`): duas dimensões (Conteúdo Musical e Conteúdo Técnico), cinco níveis, foco pedagógico e indicadores de cada nível.
- **Leitura curricular atual:** para cada dimensão, a contagem de conteúdos por estado registrado na leitura salva. **Não há nível geral, média, nota nem percentual.**
- **Régua de níveis:** serve para navegar pela matriz, não é o nível do aluno. Mostra quais níveis já foram revisados nesta leitura.
- Cada conteúdo guarda seu próprio estado (Não observado, Em desenvolvimento, Alcançado, Consolidado, Não aplicável).
- **Não aplicável:** exige justificativa, vigência e revisão; mostra a situação da validação feita pela Coordenação. Não indica reprovação e não aciona o Singular.
- **Salvar:** exige revisar os cinco níveis nas duas dimensões, como antes. Cada revisão gera nova versão e a anterior fica preservada no histórico.
- **MISA:** jornada IM1/IM2/IM3 mostra a Evolução da criança (P-16), sem a régua de cinco níveis.
- **Matriz ausente:** mostra aviso, sem fabricar matriz.

## 7. P-09 — Relatório semestral

- **Cinco blocos oficiais:**
  1. Conteúdos e experiências trabalhados
  2. Evoluções percebidas
  3. Aspectos em desenvolvimento
  4. Próximos objetivos
  5. Observações

  O nome exibido no bloco 1 foi ajustado; a chave salva (`reportLabels`) não mudou, para manter o vínculo com as devoluções da C-07.
- **Texto:** os blocos começam com o texto salvo pelo professor ou em branco. Não há geração, IA nem preenchimento automático.
- **Dados de apoio:** em painel separado, marcado como "Consulta". Mostra:
  - registros de aula;
  - Momento Atual;
  - Mapa de nivelamento (contagem por estado, sem nível) ou, na MISA, a Evolução da criança;
  - experiências.

  Nada disso é copiado para os blocos.
- **Devolução por bloco:** o bloco apontado pela Coordenação fica aberto e destacado, com a nota, o autor e a data. Os blocos já preenchidos ficam recolhidos e preservados; abrem sozinhos se houver campo obrigatório vazio. Devolução sem bloco indicado mantém todos abertos.
- **Reenvio:** gera nova versão ("Em análise"). A versão anterior e as decisões ficam no histórico, com autoria.
- **Rascunho:** comportamento real mantido (rascunho na sessão), com o texto "Rascunho salvo". Não há botão "Salvar rascunho", "Autosave" nem "salvo localmente".
- **Aprovação e entrega à família:** continuam com a Coordenação. O professor só consulta a situação da entrega.
- **Frequência:** não é usada como indicador.

## 8. Navegação

- P-03 → P-07/P-08 → "Voltar para a Jornada do Aluno".
- P-11 → P-08/P-09 → "Voltar para Pendências".
- Rascunhos da P-08 e da P-09 são preservados ao consultar dados de apoio e voltar.

## 9. Diferenças remanescentes

**Sem fonte real na base (não implementado):**

1. P-07: abas como filtro de conteúdo. Viraram atalhos de seção, porque as indicações precisam continuar visíveis.
2. P-07: campos "Peça musical", "Formação" e "Duração" na indicação. Na base eles existem só na preparação da apresentação, depois da confirmação.
3. P-07: "Validação contínua" e descrições longas das experiências.
4. P-07: matrícula e ciclo pedagógico.
5. P-08: "Nível 3 · Intermediário" por dimensão, "Foco Pedagógico" e "Indicadores" como dimensões (na base são colunas de cada nível), evidência por critério e "Síntese pedagógica" assinada. Existe o campo "Evidências e próximos passos" por dimensão.
6. P-08: "Modo edição / consulta" e "Salvamento automático ativo" (o rascunho da sessão aparece como "Rascunho salvo").
7. P-09: "Composição 4 de 5 blocos", "Marcar ajuste como concluído", "Consultar dados relacionados a este bloco", ciclo letivo e frequência.
8. P-09: nivelamento com cinco dimensões demonstrativas (a base tem duas).

**Diferenças visuais escolhidas:**

9. P-08 sem coluna lateral: o histórico fica abaixo. A lateral do Stitch não tem conteúdo que a base possua.
10. P-09 mantém as etapas do relatório (Rascunho → Em análise/Devolvido → Aprovado → Entregue), já existentes.
11. Duas colunas a partir de 1200 px, como nas telas anteriores.

## 10. Testes

- `npm run typecheck`, `npm run build`, `npm test`, `npm run test:legacy`: ok. Lint: o projeto não tem ESLint; `prettier --check` nos arquivos alterados: ok.
- Navegador (Playwright), 29 verificações:
  - **P-07:** indicação com contexto, campos condicionais, "Em análise/Não confirmada", sem linguagem de inscrição, retorno.
  - **P-08:** exigência de revisão completa, Não aplicável com justificativa, v1 e v2 com a anterior preservada, sem nível agregado, MISA.
  - **P-09:** só o bloco devolvido aberto, nota ligada ao bloco, rascunho preservado, microtexto, sem geração/autosave, "Observações", reenvio v2 preservando v1 e os demais blocos, autoria, relatório novo em branco.
  - **Retornos:** P-03 e P-11.
- Larguras 360, 390, 768, 900, 1024, 1200, 1280 e 1440: sem rolagem horizontal. No celular, o teclado esconde a navegação inferior nas três telas.
- Regressão pixel a pixel contra a base aprovada (`6138d92`), em 390 e 1280: todas idênticas.
  - P-01, P-02, P-03 (individual e grupo), P-04 (individual e dupla)
  - P-05, P-06 (lista, acompanhamento, novo)
  - P-10, P-11 a P-16, P-18, P-19
  - C-01, C-03, C-05, C-07, C-08, C-09, C-11, C-12, C-13, C-14

## 11. Aprovação parcial e refinamento (26/09/2026, 2ª rodada)

Decisão da Direção:

- **P-07:** incorporada e **aprovada** (congelada).
- **P-08:** funcionalmente aprovada; faltava refinar densidade e arquitetura visual.
- **P-09:** funcionalmente aprovada; faltava um pequeno refinamento de hierarquia.

Refinamento, sem mudar domínio, regras, dados, versões ou permissões:

- **P-08:**
  - O foco pedagógico do nível aparece resumido (título do nível + primeiro item + "e mais n"), com a lista completa sob demanda.
  - No celular, a régua mostra só "Nível 1–5" com o sinal de revisado; o título do nível segue no foco e continua disponível para leitores de tela.
  - Conteúdos no celular ficam em linha: texto e estado lado a lado.
  - "Não aplicável": o formulário (justificativa, vigência, revisão prevista) só existe para conteúdo marcado assim. Fica aberto enquanto faltam dados; quando completo, vira um resumo ("Aguardando validação · Temporária até 30/11/2026 · Detalhes").
  - Histórico de leituras recolhido, com a contagem de versões.
  - A leitura vigente saiu do cartão de identidade, porque já aparece em "Registro da leitura".
  - Continua sem nível geral, score ou resumo automático, e com as duas dimensões oficiais.
  - Altura em 390 px (estado de teste com leitura salva): de 3602 para 2499 px. No estado padrão: de 3262 para 2378 px.
- **P-09:**
  - "Dados de apoio do período" começa recolhido, também no computador, com a linha "Registros · Momento Atual · Nivelamento · Experiências" (na MISA: Evolução da criança) e "Consultar". O conteúdo é o mesmo e abre sob demanda.
  - Os cinco blocos autorais voltam a ser o foco.
  - Não foi criado "4 de 5 blocos", "Marcar ajuste como concluído", autosave nem geração automática.
- `ContextPanel` ganhou a opção `collapsed`, sem efeito nas telas que não a usam.
- **Verificação:**
  - Regressão pixel a pixel contra `ecb38c4`, em 390 e 1280: idênticas P-01 a P-07, P-10, P-11, P-13, P-16, C-07, C-08, C-09, C-12 e C-13.
  - Fluxos do bloco: 33 de 33 verificações.
  - Larguras 360–1440 sem rolagem horizontal.
  - Typecheck, testes, testes legados, build e Prettier: ok.

## 12. Aprovação final

26/09/2026: a Direção aprovou P-07, P-08 e P-09, que ficam **congeladas**. Base: commit `55842c3`. Com isso, P-01 a P-09 estão aprovadas e congeladas. O próximo bloco começa a partir desta base.
