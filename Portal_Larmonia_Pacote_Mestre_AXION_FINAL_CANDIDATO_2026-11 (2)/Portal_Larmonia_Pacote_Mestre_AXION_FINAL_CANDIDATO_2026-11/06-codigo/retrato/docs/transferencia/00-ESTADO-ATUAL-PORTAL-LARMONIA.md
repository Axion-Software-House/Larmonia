# Portal Larmonia — Estado atual (conjunto P do Professor)

## Estado do projeto

- **Data:** 27/09/2026
- **Branch:** `master`
- **Commit HEAD:** ver `ESTADO-GIT.txt` na raiz do pacote. É o commit "Finalize C functional base before Stitch redesign", filho de `9eab42e` ("Align C-08 with final MISA model and consolidate C-11 C-12 rules"), que por sua vez é filho de `744cef4` (pacote completo do conjunto P).
- **Tags de marco:**
  - `conjunto-p-aprovado` (em `7266598`)
  - `pacote-p-completo-2026-09-27` (em `744cef4`)
  - `base-c-consolidada-2026-09-27` (em `9eab42e`)
  - `base-c-final-prestitch-2026-09-27` (no HEAD)
- **Base funcional final das telas C (27/09/2026, pré-Stitch):**
  - C-03 sem "nota interna": a orientação ao professor fica separada da justificativa institucional da decisão.
  - C-05 e C-08 mostram a mesma observação MISA da P-16 final.
  - C-11 sem notas genéricas.
  - C-12 com seis camadas e histórico de transições.
  - Detalhes em `04-DECISOES-BASE-TELAS-C.md`; contratos em `05-MATRIZ-CONTRATOS-P-C.md`.
  - Nenhuma tela P mudou, e nenhuma tela C nova foi criada (o mapa continua C-01 a C-14).
- **Incorporação das telas C (Stitch), Etapa 1 (21/10/2026):** C-01, o menu lateral e a barra inferior da Coordenação foram incorporados e aguardam revisão. As demais telas C mantêm o conteúdo anterior dentro do novo menu. Detalhes em `docs/INCORPORACAO-STITCH-C01.md`.
- **Incorporação das telas C (Stitch), Etapa 2 (03/11/2026):** C-02 Central de Acompanhamento e C-03 Detalhe da Situação foram incorporadas e aguardam revisão. Orientação ao professor e justificativa institucional continuam em entradas separadas. A referência temporal da C-02 e da C-03 (data real) foi preservada; a divergência com a C-01 está registrada. Detalhes em `docs/INCORPORACAO-STITCH-C02-C03.md`.
- **Incorporação das telas C (Stitch), Etapa 3 (03/11/2026):** C-04 Professores e C-05 Alunos (lista) foram incorporadas e aguardam revisão. A pessoa é reconhecida só por identificador explícito (`personRef`, futuro identificador do Emusys), nunca pelo nome. A Jornada completa da Coordenação (`?j=`) não mudou. Detalhes em `docs/INCORPORACAO-STITCH-C04-C05.md`.
- **Correções da Etapa 3 (03/11/2026):** titular da Jornada com fonte única (`currentTeacher`: troca definitiva da C-14, com o professor anterior preservado) em C, P e na Jornada completa. Momento Atual com fonte única (`registeredMoment`): sem registro, todas as telas mostram ausência, e o texto demonstrativo deixou de ser usado. Registros de teste identificados na C-04 e na C-05. Detalhes na seção 10 de `docs/INCORPORACAO-STITCH-C04-C05.md`.
- **Ajustes finais da Etapa 3 (03/11/2026):** a P-02 mostra a carteira ativa pela titularidade atual (troca definitiva transfere; substituição pontual não), com os vínculos encerrados consultáveis. Os registros de teste ficam fora da C-04 e da C-05 (só com `?registros=teste`). Os filtros da C-04 no mobile ficam todos visíveis. Detalhes na seção 11.
- **Incorporação das telas C (Stitch), Etapa 4 (03/11/2026):** C-06 Ciclos Pedagógicos e C-07 Revisão de Relatórios incorporadas, aguardando validação. Mesmos três tipos de ciclo, tarefas por Jornada elegível sem duplicar, nivelamento sem Iniciação Musical, revisão em cinco blocos com devolução por bloco, aprovação que congela a versão e entrega separada (falha registrada como falha). Detalhes em `docs/INCORPORACAO-STITCH-C06-C07.md`.
- **Refinamento final da Etapa 4 (04/11/2026):** seções complementares recolhíveis na C-06, seções recolhíveis no mobile da C-06 e da C-07, e diagnóstico de permissões (sem autorização no servidor; detalhes na seção 9 de `docs/INCORPORACAO-STITCH-C06-C07.md`).
- **Incorporação das telas C (Stitch), Etapa 5 (04/11/2026):** C-08 Acompanhamento de Nivelamentos incorporada, aguardando validação. Mesma fonte da P-08 (mapa por critério, duas dimensões), MISA pela P-16 para IM1 a IM3, Base Musical com a matriz do instrumento, validação e devolução pela tarefa do ciclo de Nivelamento (com dimensão e autoria), Não aplicável sem acionar o Singular. Detalhes em `docs/INCORPORACAO-STITCH-C08.md`.
- **Incorporação das telas C (Stitch), Etapa 6 (04/11/2026):** C-09 Experiências Musicais incorporada, aguardando validação. Mesma indicação da P-07, situações lidas dos campos existentes (indicada, em análise, aprovada, aguardando vaga, não indicada neste momento, confirmada, realizada, cancelada), vagas e presença da C-13, Recital encaminhado à C-12 sem duplicar a decisão. Detalhes em `docs/INCORPORACAO-STITCH-C09.md`.
- **Incorporação das telas C (Stitch), Etapa 7 (04/11/2026):** C-10 Inconsistências incorporada, aguardando validação. Mesmo relato da P-14, retorno do Atendimento da A-01, comparação somente leitura com o que o Portal apresenta, encaminhamento separado de correção, conferência e encerramento pelas regras existentes, sem simular integração com o Emusys. Detalhes em `docs/INCORPORACAO-STITCH-C10.md`.
- **Incorporação das telas C (Stitch), Etapa 8 (04/11/2026):** C-11 Núcleo Singular incorporada, aguardando validação. Acompanhamento por Jornada, versionado, com separação explícita entre o que é compartilhado com o professor e o que é restrito à Coordenação, decisões manter, ajustar, encerrar e reabrir sobre os valores existentes, retornos do professor como aplicação, continuidade na troca de professor. Detalhes em `docs/INCORPORACAO-STITCH-C11.md`.
- **Incorporação das telas C (Stitch), Etapa 9 (05/11/2026):** C-12 Recital Larmonia incorporada, aguardando validação. Fila por edição e leitura do professor nos cinco estados (Avaliação da coordenação, Apto, Apto com acompanhamento, Ainda não apto, Não avaliado), seis camadas independentes (leitura, decisão, família, confirmação, preparação, realização), repertório por Jornada com limite de 3 minutos, acompanhamento necessário registrado pela Coordenação (campo aditivo), realização única e histórico por edição. Verificação final: apresentação vinculada à edição (confirmação vale só na própria edição) e nova indicação começando em Não avaliado. Detalhes em `docs/INCORPORACAO-STITCH-C12.md` (seção 12).
- **Incorporação das telas C (Stitch), Etapa 10 (05/11/2026):** C-13 Encontros e Sessões Musicais incorporada, aguardando validação. Encontros e Sessões com cartões, abas, ofertas e históricos próprios; condição de acesso dos Encontros classificada (incluído, pagamento, exceção); indicações consultadas sem cópia; decisão e confirmação só na C-09; presença por participante e realização da oferta; fase posterior declarada como indisponível. Detalhes em `docs/INCORPORACAO-STITCH-C13.md`.
- **Incorporação das telas C (Stitch), Etapa 11 (05/11/2026):** C-14 Trocas e Substituições incorporada, aguardando validação (última tela C). Fila de transições com situação lida das datas, detalhe (professores, escopo, período, continuidade, pendências, acesso, histórico), registro com resumo da operação; substituição temporária sem transferir titularidade, troca definitiva pela regra única `currentTeacher`, acesso extraordinário só consultado (D-03). Detalhes em `docs/INCORPORACAO-STITCH-C14.md`.
- **Estágio atual:** a incorporação visual das telas finais do Google Stitch ao perfil **Professor** está **concluída e aprovada**. O pacote é a nova base oficial para:
  - a auditoria final do perfil Professor;
  - a incorporação das telas C (Coordenação);
  - a continuidade do Portal em outros ambientes.
- **Aprovado:** todas as telas P (tabela abaixo).
- **Ainda não revisado visualmente com o Stitch:**
  - telas C (Coordenação);
  - telas D (Direção), S (compartilhadas/estados), A (Atendimento), T (Técnico) e F (Formação MIL).
  - Elas existem e funcionam na base, mas com a composição anterior ao Stitch. Nenhuma foi alterada nesta etapa, exceto quando compartilham componentes, e a regressão pixel a pixel mostrou que ficaram idênticas.

**Natureza do projeto:** protótipo funcional de alta fidelidade. É Next.js 16 com export estático e `basePath` `/nova`.

- **Estado e dados:** em memória, na `sessionStorage` do navegador. Os dados são demonstrativos.
- **Não há:** backend, autenticação real, permissões de servidor nem integração Emusys.
- **Detalhes:** `docs/PERMISSOES-E-ENTREGA.md`, `docs/REVISAO-TECNICA.md` e `docs/MIGRACAO-NEXT.md`.

## Telas P

| ID | Tela | Estado oficial |
|---|---|---|
| P-01 | Início | Incorporada e **APROVADA** |
| P-02 | Meus Alunos | Incorporada e **APROVADA** |
| P-03 | Jornada do Aluno | Incorporada, refinada e **APROVADA** |
| P-04 | Registrar Aula | Incorporada, refinada e **APROVADA** |
| P-05 | Momento Atual | Incorporada e **APROVADA** |
| P-06 | Pedido de Apoio | Incorporada e **APROVADA** |
| P-07 | Experiências | Incorporada e **APROVADA** |
| P-08 | Mapa de Nivelamento | Incorporada, refinada e **APROVADA** |
| P-09 | Relatório Semestral | Incorporada, refinada e **APROVADA** |
| P-10 | Substituição | Incorporada, refinada e **APROVADA** |
| P-11 | Pendências | Incorporada e **APROVADA** |
| P-12 | Orientações | Incorporada, refinada e **APROVADA** |
| P-13 | Linha do Tempo do Aluno | Incorporada e **APROVADA** |
| P-14 | Informar Inconsistência | Incorporada e **APROVADA** |
| P-15 | Perfil e Suporte | Incorporada, refinada e **APROVADA** |
| P-16 | Evolução da Criança / MISA | Incorporada, refinada e **APROVADA** |
| **P-17** | **Sem tela independente** | Função integrada à Jornada (P-03, bloco "Orientações pedagógicas"). A rota antiga `/professor/orientacao-pedagogica/` só redireciona para a P-03 e não aparece no menu. |
| P-18 | Agenda | Incorporada e **APROVADA** |
| P-19 | Planejar Aula | Incorporada e **APROVADA** |

São **18 telas P** incorporadas e aprovadas, todas **congeladas**: nada de refinamento sem necessidade técnica real.

## Design System

- **Fontes de verdade:**
  - O **Portal funcional** é a fonte de verdade **funcional**: domínio, dados, regras, estados, permissões, rotas, autoria e versionamento.
  - As **telas finais aprovadas do Stitch** foram a fonte de verdade **visual**: composição, hierarquia, tipografia, espaçamentos, cards e densidade.
- **Incorporação progressiva, bloco a bloco:**
  - tokens e shell na P-01;
  - base de registro `.lp-rec` e formulário `.lp-form` (opt-in) a partir da P-04;
  - CSS escopado por bloco (`p01.css` … `p16-p19.css`).
- **Regressão:** cada bloco passou por comparação pixel a pixel das telas já congeladas.
- **Desktop e mobile** têm composições próprias. O mobile não é o desktop comprimido: usa `d-only`/`m-only`, bottom navigation e acordeões.
- **Conteúdo demonstrativo** do Stitch (nomes, salas, contagens, chips, estados) **não cria regra, campo, estado nem taxonomia**. A regra consolidada de fidelidade é: "reproduzir a arquitetura visual aprovada sem fabricar dados, estados, taxonomias ou funcionalidades para tornar screenshots artificialmente idênticos".
- **Referências Stitch:** `docs/DESIGN-SYSTEM.md` e `docs/INCORPORACAO-STITCH-*.md`, um por bloco.

## Decisões funcionais importantes

- **Nível e MISA:**
  - Não existe **nível geral do aluno**. O nivelamento (P-08) é por conteúdo, nas dimensões oficiais do instrumento.
  - A **Iniciação Musical (MISA) não usa os cinco níveis instrumentais.**
- **P-16:**
  - Usa as quatro dimensões oficiais **Movimento, Interação, Som e Acolhimento**. Nenhuma é nível, nota ou percentual, e nenhuma é obrigatória.
  - Preserva as **6 referências oficiais por etapa** (IM1/IM2/IM3). A etapa vem da matrícula.
  - A observação tem referência, resposta observada, mediação e, opcionalmente, dimensões MISA e **"Próximo convite"**, que não é tarefa nem pendência.
  - Registros antigos continuam válidos sem dimensão e sem próximo convite; não são migrados.
- **P-19 (planejamento):**
  - É **opcional** e **privado do professor autor**, sempre por ocorrência futura. Não gera pendência nem percentual.
  - **Planejar não cria registro de aula** e não altera Momento Atual nem Mapa.
  - Nada é pré-preenchido: o professor é o autor.
- **P-10:** **não expõe o planejamento privado do titular**. O substituto vê só a continuidade autorizada e faz um registro próprio, com autoria, na mesma Jornada.
- **P-09:** o **Relatório** é escrito pelo professor, por blocos, com devolução e aprovação da Coordenação. Não há geração automática.
- **P-07:** uma **experiência indicada não confirma participação**. A participação depende da decisão da Coordenação.
- **P-12:** **não possui Notas Pedagógicas** e não é chat. A resposta usa o fluxo da P-06.
- **Notas Pedagógicas / Anotação Interna do professor:** função **descartada**. Não existe diário privado nem "Salvar anotação interna". O campo "Observações" da P-19 pertence só àquele plano de aula.
- **P-18** é a **Agenda** (segunda a sábado). As referências internas do Stitch chamadas "p09_agenda" pertencem à P-18.
- **P-17** não possui tela.
- **Pendências:** a fonte única é `attention()` (P-01, P-11, Agenda). Pendência some quando o fluxo de origem é concluído; não existe "marcar como resolvido".
- **P-14:** o professor **informa** a divergência administrativa e **não corrige** a origem (Emusys).

## Como rodar

```bash
cd codigo
npm ci                  # Node >= 22 (testado com Node 22.22 / npm 10.9)
npm run dev             # http://localhost:4173/nova/professor/inicio/
npm run typecheck
npm test                # contratos de domínio + rotas renderizadas em React
npm run test:legacy     # verificações do portal de referência
npm run build           # export estático em dist/nova
npx serve dist          # ou: python3 -m http.server -d dist 8080 → /nova/
npm run prototype       # protótipo clicável em arquivo único (prototipo/dist)
```

Não há variáveis de ambiente obrigatórias nem `.env` (ver `06-SEGURANCA-E-AMBIENTE.md`).

## Limitações conhecidas

- **Formatação:**
  - 15 arquivos herdados da baseline (`2ce010f`) não seguem o Prettier. Estão listados em `06-SEGURANCA-E-AMBIENTE.md`.
  - Nenhum arquivo alterado na incorporação ficou fora do padrão, exceto `prototipo/router.ts` (fora do escopo do `npm run format`).
  - Os 15 arquivos não foram reformatados, para não mexer em telas C nem em código congelado.
- **QA de navegador:** fica em `qa-navegador/` (Python + Playwright) e não faz parte do `npm test`.
  - Na verificação da P-04 "modo correção", o texto na tela aparece em maiúsculas por CSS, e o script compara em minúsculas. É uma diferença do próprio teste, não da tela.
- **Protótipo sem backend:** os dados vivem na sessão do navegador.
