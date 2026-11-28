# Incorporação das telas C finais do Stitch · Etapa 3: C-04 Professores e C-05 Alunos

**Data:** 03/11/2026. **Base:** `badc646` (Etapa 2 aprovada), preservado. Este trabalho está num commit próprio.

## 1. Referências

- **Visual:** `PACOTE_C1.zip`, telas `c_04_professores` e `c_05_alunos`, desktop e mobile, e o `DESIGN.md`. As renderizações offline em 1280 e 390 px foram usadas na comparação.
- **Funcional:** o Portal existente. A C-04 e a C-05 leem:
  - as Jornadas (`people`);
  - o professor de cada Jornada (`teacherOf`, com a troca definitiva da C-14);
  - o Momento Atual;
  - os pedidos de apoio;
  - os relatórios;
  - as inconsistências;
  - as transições;
  - o Núcleo Singular.

## 2. O que mudou

| Arquivo | Mudança |
|---|---|
| `src/features/coordenacao/teachers-view.tsx` | Nova C-04 na composição do Stitch: lista de professores e painel do professor. |
| `src/features/coordenacao/students-view.tsx` | Nova C-05 (lista) na composição do Stitch: lista de pessoas e painel com as Jornadas. |
| `src/features/coordenacao/registry-ui.tsx` | Peças de apresentação das duas telas: filtro em pílula, seção recolhível no mobile e paginação. |
| `src/domain/people.ts` | Leituras de pessoa, Jornada e vínculo: agrupamento por identificador, professor da Jornada, Momento Atual, próxima aula e acompanhamentos. Não grava nada. |
| `src/styles/c04-c05.css` | Estilos escopados em `.lr-*`. |
| `src/domain/models.ts` | Campo opcional `personRef` em `Person`. |
| `src/data/legacy-v18.json` | `personRef` nas duas Jornadas de Helena Duarte (Violino e Canto). |
| `src/domain/navigation.ts` | Parâmetros de rota `prof` (professor selecionado na C-04) e `a` (pessoa selecionada na C-05). |
| `src/features/coordenacao/management.tsx` | C-04 e a lista da C-05 passam a usar as novas telas. |
| `src/components/templates/screen-page.tsx` | C-04 e a lista da C-05 têm título próprio. A Jornada aberta (`?j=`) mantém o cabeçalho anterior. |
| `src/app/layout.tsx` | Importa `c04-c05.css`. |
| `tools/verify_native_routes.cjs` | Os testes de escala contam as linhas pela nova estrutura (`<article class="lr-row`). As regras conferidas são as mesmas: 20 por página, busca, filtro docente, página e estado vazio. |

O shell, a C-01, a C-02, a C-03, as telas P e as demais telas C não mudaram. A Jornada completa da Coordenação (`/coordenacao/jornada/?j=`) também não mudou e continua sendo o destino de "Ver Jornada".

## 3. C-04 · Professores

- **Lista:**
  - professores das Jornadas da base, pela mesma regra de antes (Jornadas fora de outra carteira);
  - busca por nome;
  - filtros por Modalidade e Núcleo, aplicados às Jornadas do professor;
  - ordem só por nome (A–Z ou Z–A);
  - 20 por página.
- **Painel do professor:**
  - **Identificação:** nome e modalidades das Jornadas sob sua responsabilidade.
  - **Resumo:** Jornadas sob responsabilidade, acompanhamentos em aberto e orientações aguardando retorno. São contagens para orientar a consulta: não ordenam a lista, não têm cor de julgamento e não viram nota.
  - **Vínculos pedagógicos:** um item por modalidade e núcleo (por exemplo, "Violino · Formação Musical" e "Violino · Base Musical" ficam separados), com a quantidade de Jornadas e os formatos de aula. Um aviso explica que outras habilitações não constam na base.
  - **Acompanhamentos e pendências:**
    - pedidos de apoio em aberto (C-03);
    - relatórios em análise (C-07);
    - inconsistências não encerradas (C-10);
    - transições em vigor (C-14).
  - **Orientações em vigência:** pedidos com "Orientação disponível", com a data de publicação.
  - **Carteira de Jornadas:** filtro por aluno; 5 Jornadas iniciais e "Exibir todas"; "Ver Jornada" abre a Jornada na C-05.
  - **Transições registradas:** substituições e trocas em que o professor recebe a Jornada. As encerradas continuam listadas como "Encerrada, preservada no histórico".
  - **Desenvolvimento docente:** link para a síntese qualitativa existente (F-10) só quando há registro formativo (hoje, Prof(a) Marina Alves). Sem notas nem ranking.
- **Mobile:**
  - o professor selecionado aparece antes da lista;
  - as seções ficam recolhidas, exceto Acompanhamentos;
  - "Outros docentes da equipe" vem em lista compacta.

## 4. C-05 · Alunos

- **Pessoa e Jornada:**
  - cada registro da base é uma Jornada (matrícula em uma modalidade);
  - a pessoa é reconhecida só pelo identificador explícito `personRef`, que na integração real virá do Emusys;
  - sem identificador, a Jornada é tratada como uma pessoa própria;
  - não há conciliação por nome: homônimos continuam separados, e o teste de escala com "João Silva" (duas pessoas) continua passando.
- **Lista:**
  - pessoas, com a quantidade de Jornadas, as modalidades, os núcleos e os professores;
  - busca por nome, modalidade, núcleo ou professor;
  - filtros por Núcleo, Modalidade e Professor;
  - ordem por nome;
  - 20 por página.
  - A pessoa entra no resultado quando uma de suas Jornadas atende ao filtro. No painel, as Jornadas continuam separadas.
- **Painel da pessoa:**
  - nome, quantidade de Jornadas e núcleos;
  - aviso de que os dados administrativos vêm do Emusys, sem edição na tela.
- **Cartão de cada Jornada:**
  - modalidade, núcleo e formatos de aula;
  - professor da Jornada;
  - próxima aula;
  - Objetivo e Foco atual do Momento Atual dessa Jornada;
  - Núcleo Singular, quando ativo nessa Jornada;
  - acompanhamentos em aberto;
  - "Ver Jornada institucional" (C-05 com `?j=`), "Consultar mapa de nivelamento" ou "Consultar evolução" (C-08) e "Ver professor desta Jornada" (C-04).
- **Acompanhamentos e orientações vigentes:** os registros em aberto das Jornadas da pessoa, com link para a tela de cada um.
- **Mobile:**
  - o aluno selecionado aparece antes de "Outros alunos";
  - as Jornadas ficam empilhadas;
  - o aviso do Emusys fica no fim.

## 5. Mapeamento do Stitch

| Stitch | Portal | Motivo |
|---|---|---|
| "Vínculo ativo" do professor e filtro "Vínculo ativo" | Não exibido | A base não tem situação de vínculo docente. |
| "6 professores na equipe" | "N professores com Jornadas" | Só existem professores a partir das Jornadas. |
| "Jornadas ativas / Casos em acompanhamento / Orientação vigente" | Jornadas sob responsabilidade / Acompanhamentos em aberto / Orientações aguardando retorno | Mesma ideia, com a contagem dos registros reais e sem tom de avaliação. |
| "Acompanhamentos refletem a fila..." | Mantido | Os itens vêm das mesmas filas. |
| Horário fixo semanal ("4ª feira, 14:00") | Próxima aula prevista | A base tem ocorrências com data, não grade semanal. |
| "Matrícula Ativa (Emusys)", "Espelhado do Emusys", "ID #4092", "Protocolo" | Aviso de que os dados vêm do Emusys e de que a integração não está conectada | Não há situação de matrícula nem identificador Emusys na base, e IDs não aparecem na interface. |
| "Experiência vinculada: Recital" | Não incluído | Não há indicação de experiência ligada a essas Jornadas na base de demonstração. |
| "Informar Inconsistência (C-10)" | "Consultar inconsistências" (C-10) | A inconsistência é registrada pelo professor (P-14); a C-10 consulta e responde. |
| "Consultar Jornada Completa (P-03)" e "Mapa de Nivelamento (P-08)" | C-05 com `?j=` e C-08 | São as telas do perfil Coordenação, sem links para o perfil do professor. |
| Barra superior "Início da Coordenação" e botão de modalidade no mobile | Não incluídos | São elementos do shell aprovado na Etapa 1, que não foi alterado. |

## 6. Emusys e dados administrativos

- O Portal continua sem integração ativa com o Emusys. Isso já constava na T-01: "Emusys não conectado".
- Cadastro, matrícula, modalidade e agenda continuam vindo dos dados de demonstração e não são editáveis na C-04 nem na C-05.
- Nenhuma Jornada ou pessoa foi criada.
- O único dado acrescentado é o identificador `personRef` nas duas Jornadas que já pertenciam à mesma pessoa, Helena Duarte. Ele representa o identificador que o Emusys fornecerá. A escolha foi aprovada antes da implementação.
- Divergências seguem o fluxo existente de inconsistências (P-14 → C-10).

## 7. Referência temporal

- A C-04 e a C-05 usam a data de referência do portal (`today`, 14/09/2026), a mesma das telas P e da C-01, para:
  - a próxima aula;
  - as transições encerradas.
- As datas gravadas (prazos, publicação de orientação) são exibidas como estão.

## 8. Validação

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15, incluindo as rotas nativas, a escala (homônimos, busca, filtro docente, página e estado vazio) e a base C final (46).
- **`npm run test:legacy`:** todos PASS.
- **`qa_c04_c05.py` (novo):** 47 de 47. Cobre:
  - lista, busca, filtros e ordem só por nome;
  - carteira igual às Jornadas reais;
  - vínculos separados por modalidade e núcleo;
  - acompanhamentos iguais aos registros;
  - vínculo encerrado preservado;
  - desenvolvimento docente só com registro existente;
  - C-04 → C-03 e C-04 → C-05 na Jornada correta;
  - pessoa com duas Jornadas pelo identificador;
  - professor e Momento Atual de cada Jornada;
  - Singular só na Jornada acompanhada;
  - ausência de nível global;
  - Emusys sem edição;
  - C-05 → Jornada de Canto e C-05 → C-04;
  - filtros e busca da C-05;
  - P-02 sem a Jornada de outra carteira;
  - em 390 px: sem rolagem horizontal (com a semente e no estado padrão), ordem, seções recolhidas e barra inferior.
- **Demais suítes:** `qa_c02_c03.py` 64/64, `qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_base_c_final.py` 35/35, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.
- **`qa_p04_06.py`:** 23/24 (falha conhecida da base).
- **Regressão pixel a pixel contra `badc646`:** 98 capturas. São 96 idênticas; só a C-04 mudou, em 390 e 1280 px.
  - A C-05 da regressão abre a Jornada (`?j=`), que ficou idêntica.
  - A nova lista da C-05 é comparada com o Stitch nas capturas.

## 9. Pendências e incompatibilidades

1. **Cadastro docente:** não existe. Professor é o nome responsável pelas Jornadas. Por isso não há situação de vínculo, formação, habilitação nem identificação profissional, e dois professores com o mesmo nome seriam o mesmo registro. Depende do contrato com o Emusys.
2. **Identificador de pessoa:** só existe onde foi declarado (Helena Duarte). A P-13 continua oferecendo "Outra jornada desta pessoa" pelo nome, como antes; não foi alterada por estar fora do escopo.
3. **Jornadas de outra carteira:** a Jornada de Canto da Helena (`other`) não tem professor na base. A C-05 mostra "Professor não informado nesta base", e a C-04 não a inclui em nenhuma carteira, como antes.
4. **Professor na Jornada completa:** a Jornada completa da Coordenação (`?j=`) mostra o professor do cadastro na identificação, sem considerar a troca definitiva registrada. É um comportamento anterior, não alterado.
5. **Momento Atual sem registro:**
   - a C-05 segue a regra da P-03 e mostra "ainda não registrado";
   - a Jornada completa (`?j=`) e a C-03 usam o Momento Atual de demonstração como substituto;
   - alinhar as três é uma decisão sua.
6. **Núcleos:** a base usa "Iniciação Musical · IM1/IM2/IM3", não "Kids". O nome não foi trocado, como já registrado na P-16.
7. **Números do Stitch:** contagens como "12 jornadas" e "42 alunos ativos" não foram reproduzidas; a tela mostra os números reais da base.

## 10. Correções da revisão institucional (03/11/2026)

**Base:** `b81444c`, preservado. As correções estão num commit próprio.

### 10.1 Professor da Jornada após troca definitiva

- **Investigação:**
  - a regra de titularidade (`teacherOf`) lia só `coordination.teachers`, que a C-14 grava apenas quando a troca começa até a data de referência;
  - a identificação da Jornada (`Identity`) tinha o nome "Prof(a) Marina Alves" fixo no código. Por isso a Jornada completa (`?j=`) e as telas P com essa identificação mostravam a professora da base mesmo depois de uma troca definitiva.
- **Fonte única:** `currentTeacher` em `src/domain/people.ts`, nesta ordem:
  1. a última troca definitiva em vigor registrada na C-14;
  2. o registro de titularidade da Coordenação;
  3. o professor do cadastro;
  4. a professora da base.
- **Quem usa a fonte única:**
  - `teacherOf` passou a delegar para ela, então valem os mesmos resultados em C-02, C-04, C-05, P-10, P-13, P-14, P-18 e P-19;
  - `Identity` também passou a usá-la, na Jornada completa e nas telas P de registro.
  - No estado padrão (sem trocas), o resultado é idêntico ao anterior.
- **Professor anterior:**
  - a C-14 agora grava o titular anterior na própria transição (campo `previous`);
  - para transições antigas sem esse campo, o anterior é reconstruído pela mesma regra;
  - nada do histórico é sobrescrito: tipo, professor que recebe, data, autoria (`at`), orientação e ocorrências continuam iguais.
- **Na tela:**
  - **C-05:** "Professor anterior: … · troca definitiva em …" no cartão da Jornada;
  - **C-04 do novo titular:** "Recebida de … em …";
  - **C-04 do anterior:** "Jornada transferida para … em … · Vínculo encerrado, preservado no histórico". A Jornada sai da carteira atual dele, mas o vínculo encerrado continua listado.
- **Impacto nas telas P:**
  - **P-02:** continua listando as Jornadas da base, como antes. Ela ainda não filtra a carteira pela titularidade (pendência abaixo).
  - **P-13 e demais:** mostram o titular atual.

### 10.2 Momento Atual: fonte única

- **Investigação:** não existe nenhum Momento Atual registrado na base (`state.moments` vazio). O texto "Construir segurança para tocar pequenas melodias…" era um substituto demonstrativo (`defaultMoment`) usado em vários pontos:
  - P-03, P-06, P-09, P-10 e P-19, só para Helena Duarte · Violino;
  - P-05, com o formulário já preenchido, o que fazia a primeira gravação virar "versão 2";
  - C-03 e a Jornada completa, para todas as Jornadas.
- **Decisão aprovada:** fonte única `registeredMoment` (`state.moments`). Sem registro, todas as telas mostram a ausência ("Momento Atual ainda não registrado nesta Jornada." ou a forma curta já existente em cada tela).
  - A P-05 abre vazia e a primeira gravação é a versão 1.
  - Nenhum Momento Atual é criado automaticamente.
  - Registros e versões existentes não mudam.
  - O `defaultMoment` continua no catálogo, mas nenhuma tela o lê.
- **Telas alteradas:** C-03, C-05 (lista e Jornada completa), P-03, P-05, P-06, P-09, P-10 e P-19.
- **QA da P-05 (`qa_p04_06.py`):** foi ajustado ao novo comportamento. O teste agora preenche todos os campos e confere a versão 1. A verificação continua a mesma: a nova versão é salva, confirmada e exibida como vigente.

### 10.3 Identificação de pessoas e professores

- **Pessoas:** sem mudança na regra.
  - O agrupamento usa só `personRef`.
  - Sem identificador, cada Jornada é uma pessoa.
  - Homônimos ficam separados. O teste de domínio cobre: homônimos sem identificador, o mesmo identificador e identificadores diferentes.
- **Professores:**
  - não existe identificador funcional de professor na base;
  - o professor aparece como nome em `coordination.teachers`, em `Person.teacher`, nas transições e na autoria dos registros;
  - o nome continua sendo a chave da demonstração (inclusive no parâmetro `prof` da C-04);
  - nenhum identificador administrativo foi inventado e nenhum cadastro docente foi criado.
- **Recomendação para a integração com o Emusys:**
  1. **Pessoa:** `personRef` = identificador da pessoa no Emusys (aluno). Cada matrícula do Emusys corresponde a uma Jornada (`Person.id` = identificador da matrícula). A conciliação usa só esses identificadores, nunca nome ou data de nascimento.
  2. **Professor:** acrescentar `teacherRef` (identificador do professor no Emusys) às Jornadas, às transições (`teacherRef` e `previousRef`) e aos registros com autoria. O nome passa a ser só exibição. Enquanto não houver `teacherRef`, manter o nome como chave da demonstração, como hoje.
  3. **Titularidade:** o vínculo professor × matrícula vem do Emusys. A C-14 registra a decisão pedagógica e o encaminhamento, e a conciliação confirma no Emusys. Divergências seguem o fluxo de inconsistências.
  4. **Sincronização:**
     - ausência em lote parcial não encerra matrícula nem vínculo;
     - reprocessamento não duplica (chave = identificadores do Emusys);
     - histórico pedagógico nunca é apagado.
  5. **Habilitação docente** (modalidades que pode ministrar) só deve aparecer quando houver fonte definida. Até lá, a C-04 mostra apenas as modalidades com Jornadas sob responsabilidade.

### 10.4 Ajustes visuais

- **C-04 mobile:**
  - professor selecionado no início;
  - Acompanhamentos aberto e demais seções recolhidas;
  - cartões de outros docentes mais compactos;
  - modalidades em linha completa, sem corte;
  - quantidade de Jornadas junto às modalidades.
- **C-05 desktop:**
  - lista mais estreita (até 19rem) e painel mais largo;
  - a lista tem rolagem própria e fica fixa ao lado do painel, sem limitar a quantidade: busca, filtros e paginação continuam;
  - cartões da lista mais compactos, com uma linha por Jornada (modalidade, professor e núcleo);
  - título da Jornada com mais destaque.
- **C-05 mobile:** "Outros alunos" com uma linha por Jornada (modalidade e professor) e a etiqueta de acompanhamento.
- **Registros de teste:**
  - as Jornadas fictícias da demonstração (`demo-*`) levam a etiqueta "Registro de teste" na C-05 (lista, pessoa e Jornada) e na carteira da C-04;
  - na C-05, aparecem depois das matrículas da base.

### 10.5 Validação

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15. Inclui a nova verificação de domínio:
  - homônimos;
  - `personRef`;
  - titular por troca definitiva, troca futura ignorada e registro de titularidade;
  - professor anterior gravado e reconstruído;
  - professor sem identificador (cadastro, outra carteira);
  - Momento Atual registrado e ausente;
  - registro de teste;
  - `teacherOf` com a mesma fonte.
- **`npm run test:legacy`:** todos PASS.
- **`qa_c04_c05.py`:** 68 de 68. As 21 verificações novas cobrem:
  - titular atual na Jornada completa, na C-05, na C-04 e na P-13;
  - professor anterior e vínculo encerrado;
  - registro da troca preservado e anterior reconstruído;
  - ausência do Momento Atual na C-05, na Jornada completa, na P-03, na P-05, na P-06, na P-09 e na P-19, sem criação automática;
  - registro existente igual na C-03, na C-05 e na Jornada completa;
  - registros de teste identificados e ordenados.
- **`qa_c02_c03.py`:** 66 de 66. Ganhou 2 verificações: Momento Atual registrado na C-03 e ausência sem texto demonstrativo.
- **Demais suítes:** `qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_base_c_final.py` 35/35, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.
- **`qa_p04_06.py`:** 23/24, com a mesma falha conhecida da P-04.
- **Regressão pixel a pixel contra `b81444c`:** 98 capturas. São 81 idênticas.
  - Mudaram, como esperado, as telas com Momento Atual: P-03 (Violino e Iniciação), P-05, P-06, P-06 aberto, P-19, C-03 e a Jornada completa da C-05 (Violino e Iniciação).
  - Mudou também a C-04, pelos ajustes visuais e pela etiqueta de registro de teste.
  - A C-01, a C-02, as demais C e as demais telas P ficaram idênticas.

### 10.6 Pendências

1. **P-02:** a carteira do professor continua listando as Jornadas da base sem filtrar pela titularidade atual. Filtrar mudaria a carteira aprovada da P-02 e fica para sua decisão.
2. **P-13:** "Outra jornada desta pessoa" continua pelo nome, como antes.
3. **Identificadores:** não existe `teacherRef` nem identificador Emusys de pessoa ou matrícula. Ver a recomendação em 10.3.

## 11. Ajustes finais (03/11/2026)

**Base:** `97b9b19`, preservado. Este ajuste está num commit próprio.

### 11.1 C-04 mobile: filtros

- Modalidade, Núcleo e Ordenar quebram linha e ficam todos inteiros na tela, sem rolagem horizontal, nem própria nem do documento.
- O desktop não mudou.

### 11.2 Registros de teste fora da experiência institucional

- As Jornadas fictícias da demonstração (`demo-*`, "Aluno fictício") não aparecem na C-04 nem na C-05. Isso vale para lista, contagens, filtros, busca e carteira.
- Elas continuam no catálogo de demonstração, usado pelas telas P e pelo QA.
- Só aparecem na C-04 e na C-05 com `?registros=teste` (demonstração e QA). Nesse modo, a tela mostra o aviso "Exibindo registros de teste…" e cada um leva a etiqueta "Registro de teste". O modo se mantém ao selecionar um registro.
- Nenhum aluno, matrícula ou registro foi criado ou alterado.

### 11.3 P-02: carteira ativa pela titularidade

- **Regra:** `inActiveRoster` em `src/domain/people.ts`. A Jornada está na carteira ativa do professor quando o titular atual (`currentTeacher`, a mesma regra da C-04, da C-05 e da Jornada completa) é ele.
  - Só a troca definitiva transfere a carteira. A substituição pontual, em vigor ou encerrada, não transfere.
  - Mudança de nome da pessoa não altera a titularidade.
- **P-02:**
  - mostra só as ocorrências com Jornadas da carteira ativa;
  - em dupla ou turma, aparecem só os participantes da carteira ativa;
  - as contagens de alunos e de pendências usam a mesma carteira.
- **Vínculos encerrados:** a seção "Vínculos encerrados por troca definitiva" lista as Jornadas transferidas ("Transferida para … em … · registros e histórico preservados"), com "Consultar histórico" (P-13). Ela só aparece quando existe uma troca definitiva.
- **Preservação:** nada é apagado. Registros, observações, autoria, transições e histórico continuam iguais. A Jornada não é duplicada.
- **Escopo:** sem trocas definitivas, a P-02 fica idêntica à anterior (regressão pixel a pixel).
- **Novo professor:** o professor da demonstração é sempre a Prof(a) Marina Alves. Por isso o lado do novo titular foi verificado pela regra de domínio (`inActiveRoster` e `closedLinks`) e pela C-04, onde a Jornada aparece na carteira do novo titular.
- **Teste de escala:** o teste da P-02 passou a refletir a regra. As Jornadas de escala pertencem a outros docentes e ficam fora da carteira da professora. A paginação de 20 continua verificada, atribuindo 40 delas à professora pelo registro de titularidade.

### 11.4 Identificação de professores

- Sem mudança: a limitação e a recomendação da seção 10.3 continuam valendo.
- Nenhum `teacherRef` foi criado e nenhum cadastro docente foi criado.

### 11.5 Momento Atual

- A regra aprovada foi mantida sem alteração:
  - sem registro, "Momento Atual ainda não registrado nesta Jornada.";
  - a P-05 grava a versão 1;
  - nenhum registro demonstrativo.

### 11.6 Validação

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15. A verificação de domínio ganhou:
  - substituição pontual não transfere a carteira;
  - troca definitiva transfere;
  - vínculo anterior consultável;
  - nenhum vínculo encerrado para o novo titular;
  - mudança de nome não altera titularidade.
- **`npm run test:legacy`:** todos PASS.
- **`qa_c04_c05.py`:** 84 de 84. As verificações novas cobrem:
  - filtros inteiros e ordenação no mobile;
  - C-04 e C-05 sem registros de teste;
  - modo QA com aviso, etiquetas e ordem;
  - nenhum registro criado;
  - P-02 sem a Jornada transferida, com o vínculo encerrado e o link para o histórico;
  - P-02 só com Jornadas da titularidade atual;
  - substituição pontual em vigor e encerrada mantendo a carteira;
  - registros e transições preservados;
  - Jornada completa com titular inalterado em substituição.
- **Demais suítes:** `qa_c02_c03.py` 66/66, `qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_base_c_final.py` 35/35, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.
- **`qa_p04_06.py`:** 23/24 (falha conhecida da P-04).
- **Regressão pixel a pixel contra `97b9b19`:** 98 capturas. São 96 idênticas; só a C-04 mudou (390 e 1280).
  - A P-02, a P-03, a P-05, as demais P, a C-01, a C-02, a C-03 e a Jornada completa da C-05 ficaram idênticas no estado padrão.
  - A P-02 antes e depois da correção, com uma troca definitiva, está nas capturas.

### 11.7 Pendências

1. **Registros de teste nas telas P:** as Jornadas fictícias continuam na experiência do professor (P-02 e demais), como antes, porque o ajuste autorizado era para a C-05. Isso deve ser decidido junto com a separação real entre os ambientes de demonstração e de produção.
2. **Outras telas P:** a Agenda (P-18), a Início (P-01) e as Pendências (P-11) ainda não filtram pela titularidade atual. A correção autorizada foi restrita à P-02.
3. **C-05 mobile:** os filtros usam rolagem horizontal própria, sem rolagem do documento. Não foram alterados porque o ajuste autorizado era da C-04.
