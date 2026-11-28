# Incorporação Stitch · D-01 Visão Institucional e shell da Direção

Data: 10/11/2026. Base funcional: commit `6eb53b8` (tag `correcao-identidade-2026-11-09`). Referência visual: `Portal_Larmonia_Direcao_Pacote_Visual_Final_D01_D04_2026-11-10.zip` (SHA-256 `c695f41a4fe29535155a1a4dde6042b95c779ad343b2cfe29c82abd88efb0810`; manifesto com 25 de 25 arquivos conferidos).

Autorização desta etapa: somente a D-01 e o shell compartilhado da Direção. As telas D-02, D-03 e D-04 não foram incorporadas. A D-05 continua no catálogo e no menu, sem incorporação visual. Não há backend nem publicação.

## 1. O que mudou

| Arquivo | Mudança |
| --- | --- |
| `src/domain/institutional-overview.ts` (novo) | Leituras da D-01. Não grava nada. |
| `src/features/institutional/direction-home.tsx` (novo) | Composição Stitch da D-01, para desktop e mobile. |
| `src/styles/d01.css` (novo) | Estilos escopados em `.di-*` e `.ds-nav-hint`. |
| `src/features/institutional/direction.tsx` | O ramo D-01 passa a usar `DirectionHome`. D-02 a D-05 continuam iguais. |
| `src/components/templates/portal-shell.tsx` | Menu e barra inferior, só quando `profile === "direcao"`. |
| `src/components/templates/screen-page.tsx` | A D-01 desenha o próprio cabeçalho (`customHeading`). |
| `src/app/layout.tsx` | Importa `d01.css`. |
| `tools/verify_direction_home.cjs` (novo) e `package.json` | 31 verificações incluídas no `npm test`. |

Os demais arquivos não foram alterados. Isso vale para as telas P e C, o shell da Coordenação, o domínio de titularidade, a identidade, a data de referência e os dados.

## 2. Mapeamento Stitch × dados do Portal

| Bloco do Stitch | Fonte no Portal | Como aparece |
| --- | --- | --- |
| Cabeçalho: "Governança Transversal · Ano Letivo 2026", "Sessão Diretiva Ativa" | `referenceDate()` (14/09/2026) | "Direção · 2º semestre · 2026" e "Demonstração sem autenticação", mais o aviso de que não há controle de acesso no servidor |
| Filtro por ciclo e impressão | Sem seletor funcional | Não incluídos |
| Jornadas: "148 alunos ativos", "100% com docência" | `people`, `groupPeople` (`personKey`) e `currentTeacher` | Nº de Jornadas, de pessoas (agrupadas só pelo identificador explícito) e de modalidades; quantas têm titular registrado; registros de teste identificados |
| Ciclos: "Semana 12 de 18", barra de 67% | `coordination.cycles` (C-06) | Ciclos abertos, próximo prazo e prazos vencidos. Sem semana e sem barra. |
| Atenção e decisões: 3 situações | Itens da Atenção institucional e `institutional["decision:*"]` (D-02) | Contagem por tipo e decisões já registradas |
| Atenção institucional: carga horária, titularidade, bolsa | Pedidos abertos com prioridade Urgente ou Alta, ou com prazo vencido; trocas definitivas programadas; substituições programadas ou em vigor; revisões Singular alcançadas | Título, Jornada, situação, origem, com quem está, próximo marco, situação da decisão e link por competência (D-02, C-14 ou C-11) |
| "Deliberar", "Assinar Termo", "Confirmar Apoio", "Protocolo de Deliberação Ativo" | Não existem | Não incluídos. A D-01 só lê. |
| Síntese dos ciclos e prazos | Ciclos, relatórios (`professor.reports`), exceções de nivelamento (`exceptionStatus`) | Linhas com contagens e prazos reais |
| Núcleo Singular: "12 alunos", "3 sessões", terapeutas, "100% dos encaminhamentos" | `supports` e `professor.singular` | Só contagens: pedidos em aberto, Singular ativos, revisões. Nenhum dado clínico ou restrito. |
| Recital: Teatro Carlos Gomes, 92 inscritos, 4 sessões | `EDITIONS` e indicações | "Recital Larmonia 2026", "9 a 11 de outubro de 2026", "Sesc Cajuína", indicações e participações confirmadas |
| Encontros e Sessões | Ofertas da C-13 (`offersOf`) | Próxima oferta real por tipo, quantas são futuras e quantas já ocorreram |
| Fotos dos cartões | Sem fonte | Ícones no lugar das fotos |
| "Helena Albuquerque · Direção Geral" | Sem fonte | Mantida a pessoa demonstrativa "Priscilla · Direção (demonstração)" |
| Rodapé com lema e "Portal v30" | Sem fonte | Não incluído; o rodapé "Versão de teste" foi mantido |

Os estados vazios usam o texto do próprio pacote, por exemplo "Nenhuma situação institucional exige acompanhamento nesta seleção.". Desktop e mobile leem os mesmos objetos. No mobile, os cartões de atenção recolhem os detalhes em "Detalhes".

## 3. Shell único da Direção

O menu da Direção (desktop e gaveta mobile) tem quatro grupos:

1. **Governança institucional:** D-01, D-02, D-03 e D-04, com os títulos do catálogo.
2. **Transição de ambiente:** "Acessar Coordenação" leva à C-01 com `acting=direcao`. Logo abaixo, o aviso: "Mantém a autoria da Direção. Não troca a pessoa nem a titularidade."
3. **Outras áreas institucionais:** A-01, T-01 e F-11.
4. **Configurações:** D-05, preservada.

A barra inferior a 390 px mostra Visão, Sensíveis, Acessos, Auditoria e Menu. A D-01 também traz "Acessar Coordenação" no fim do conteúdo.

O caminho de volta não mudou. Na Coordenação acessada pela Direção, o shell da Coordenação já mostrava "Você está na Área da Coordenação como Direção. Voltar à Direção" e mantém `acting=direcao` em todos os links. A C-01 a C-14 não foram duplicadas.

Os shells divergentes dos HTMLs (marcas "Gestão & Direção", "Perfil: Direção" e "Ambiente Institucional") não foram replicados.

## 4. Autoria entre perfis

A autoria demonstrativa continua sendo a de `use-acting-author.ts`:

- "Priscilla · Direção (demonstração)" quando o endereço é `/direcao/` ou tem `acting=direcao`;
- "Coordenação" nos demais casos.

O `qa_d01.py` confere o percurso completo:

1. D-01;
2. Acessar Coordenação;
3. Voltar à Direção;
4. revisão Singular na C-11;
5. decisão registrada.

Resultado: o registro fica com o autor "Priscilla · Direção (demonstração)", e não "Coordenação".

**Limitação:** essa identificação vem do endereço. Não é autenticação e pode ser alterada por quem edita a URL (AUD-15).

## 5. Preservações conferidas

- **AUD-23:** sem exportação integral. Conferido em `qa_aud23.py` e em `qa_d01.py`.
- **Titularidade única:** a substituição aparece como "Substituto … · titular mantido …"; só a troca definitiva aparece como "Titularidade: anterior → novo".
- **Identidade:** o número de pessoas usa `groupPeople` (`personKey`), sem conciliação por nome.
- **Data de referência:** toda leitura usa `today` (14/09/2026). Não há `new Date()` nos novos arquivos.
- **Conteúdo restrito:** a D-01 não exibe o contexto dos pedidos, a justificativa da D-02 nem o foco ou os campos restritos do Singular.
- **D-02 a D-05:** a área de conteúdo ficou idêntica pixel a pixel a 1280 px. Mudaram só o menu e a barra inferior.

## 6. Pendências e riscos para as próximas telas D

| Id | Situação nesta etapa |
| --- | --- |
| AUD-11 / AUD-12 | A D-01 não renomeia núcleos nem níveis e não agrega por núcleo. A nomenclatura continua pendente de decisão institucional. |
| AUD-13 | Os novos estilos não usam `--outline` em texto. O axe não acusa problemas nas rotas D. Os achados antigos, inclusive os 11 nós de contraste da C-01, continuam como estavam. |
| AUD-22 | A D-01 não exibe autoria padrão. Resolver antes da D-04 apresentar autoria como evidência. |
| AUD-07 / AUD-15 / AUD-20 | Sem autenticação, autorização nem cadastro docente. A D-01 declara isso na tela. Acesso e auditoria dependem de servidor (D-03, D-04). |
| AUD-19 | Contrato de backend ausente. |
| Acompanhamento | `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` ainda marca AUD-06 e AUD-17 como "aguardando aprovação". Não foi alterado, porque está fora desta autorização. |
| Pixels | A barra inferior fixa aparece no meio das capturas mobile de página inteira. É um efeito da captura, não do layout. |
| Referência visual | O `code.html` depende do Tailwind CDN e do Google Fonts, bloqueados no ambiente de teste. Foi renderizado com o Tailwind 3.4.17 compilado localmente, usando a configuração do próprio HTML e as fontes do projeto. As fotos remotas não carregam. |

Os dados restritos continuam bloqueados para uso real até existir backend.
