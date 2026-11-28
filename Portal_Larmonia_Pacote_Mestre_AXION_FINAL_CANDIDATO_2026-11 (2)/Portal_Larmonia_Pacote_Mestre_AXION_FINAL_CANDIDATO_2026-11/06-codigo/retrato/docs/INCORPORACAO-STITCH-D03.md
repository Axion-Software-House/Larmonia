# Incorporação Stitch · D-03 Governança de Acessos

Data: 10/11/2026. Base funcional: commit `bae4e79` (tag `stitch-d02-2026-11-10`). Referência visual: `Telas/D-03` do pacote `Portal_Larmonia_Direcao_Pacote_Visual_Final_D01_D04_2026-11-10.zip`. Os `screen.png` foram exportados em 993 × 1600 (desktop) e 231 × 1600 (mobile); por isso o `code.html` foi renderizado localmente a 1280 e 390 px.

Autorização desta etapa: somente a D-03. D-01, D-02, o shell da Direção, D-04, D-05 e as telas P e C ficaram como estavam. Não há backend, integração com o Emusys nem publicação.

## 1. Diagnóstico: a D-03 antes da incorporação

- **Componente:** ramo D-03 de `src/features/institutional/direction.tsx`. Tinha um campo "Pessoa a consultar ou autorizar", que vinha preenchido com o nome fixo "Marina Alves"; um `SavedForm` com chave `access:<nome>`; e uma lista "Concessões registradas" com `History`.
- **Modelo:** `institutional["access:<nome>"]`, com uma concessão por nome registrado. Campos: Papel (Professor, Professor substituto, Apoio autorizado, Atendimento, Técnico, Coordenação, Direção), Escopo, Início, Expiração, Situação (Ativo, Revogado, Encerrado) e Justificativa.
- **Gravação:** `saveRecord` grava versão, carimbo real (`at`), autor e `previous`, e acrescenta um evento em `institutional.audit`.
- **Validação:** "A expiração deve ocorrer após o início."
- **Destinatário:** identificado só pelo nome digitado. Não há cadastro docente (AUD-20). Nomes iguais formam o mesmo registro, e um novo registro do mesmo nome cria a versão seguinte.
- **Situação:** só o campo manual "Situação". Não havia leitura temporal.
- **C-14:** `transitions-view.tsx` só consulta `access:*` dos professores envolvidos, sem a justificativa. A D-03 não lê nem grava `coordination.transitions`.
- **D-04:** lista os eventos de `institutional.audit`, incluindo os de `access:*`.
- **D-05:** sem relação.
- **Armazenamento:** `sessionStorage` do navegador, sem proteção por perfil.

## 2. Mapeamento Stitch × Portal

| Elemento Stitch | Fonte funcional | Comportamento implementado |
| --- | --- | --- |
| "Governança Transversal · Deliberação Institucional" e "Informações destinadas à análise…" | `referenceDate()` | "Direção · Concessões extraordinárias", "Demonstração sem autenticação" e um aviso de que o Portal não aplica permissões |
| Título, texto de apoio e "Registrar concessão" | Formulário existente | Título e texto do Stitch. O botão leva ao formulário. |
| Panorama com números "Ilustrativo" (5, 2, 1, 2) | `concessions()` e `concessionPhase()` | Registradas, em vigor, programadas e encerradas na data de referência, todas calculadas. Sem o selo "Ilustrativo". |
| Busca "pessoa, papel ou finalidade" | Nome, Papel, Escopo e Justificativa | Busca local, sem acentos e sem diferenciar maiúsculas |
| Chips Todas, Em vigor, Programadas e Encerradas | Situação calculada (seção 4) | Mesmos chips, com contagens reais, mais um filtro "Papel" só com papéis registrados |
| Card com pessoa, papel e núcleo, finalidade, período e "Auth" | Nome, Papel, Escopo, Início e Expiração, autor | O card mostra o escopo em vez da finalidade, porque a justificativa é da Direção. "Registro: <autor>" ou "Autoria não informada". |
| "Registro #CON-2026-004 · Criado em" | `version` e `at` | "Concessão · versão N · registrada em <carimbo>". Sem protocolo. |
| 1. Finalidade institucional | Justificativa | "Finalidade e justificativa registradas", ou "Sem justificativa registrada." |
| 2. Escopo: papel, área ou Jornada, "Permissões autorizadas" e "Vedações" | Papel e Escopo (texto) | Escopo registrado com o aviso de que não há matriz de permissões nem aplicação técnica. Se houver troca ou substituição na C-14 com o mesmo nome, aparece um link de consulta (correspondência por nome, AUD-20). Sem matriz de permissões nem de vedações. |
| 3. Vigência, "restam 21 dias" e "duração de 30 dias" | Início, Expiração, Situação e `today` | Início, término, situação registrada e situação na data de referência. "Sem renovação automática." Sem contagem de dias. |
| 4. Responsabilidade e registro decisório | `author` e `at` | "Versão vigente registrada por <autor> em <carimbo>" |
| 5. Linha do tempo ("comunicado à Coordenação", "primeiro acesso") | Versões anteriores (`previous`) | Só as versões reais, ou "Nenhuma movimentação adicional registrada.", mais um link para a D-04. Sem eventos inventados. |
| "Editar vigência / escopo" e "Encerrar concessão antecipadamente" | A operação existente: novo registro do mesmo nome | Um único botão, "Registrar nova versão (vigência, escopo ou situação)". Ele pré-preenche o formulário; o encerramento antecipado é uma versão com Situação Encerrado ou Revogado. Nada é apagado. |
| Acessos e responsabilidades institucionais (três categorias) | Regras do Portal (Correção 2 e C-14) | Texto institucional coerente com o domínio, com link para a C-14 |
| "Helena Albuquerque", "Portal v2.4", nomes e datas fictícios | Nenhuma | Não usados |

## 3. Registro da concessão

- **Destinatário:** campo de nome livre, como antes, mas sem nome fixo pré-preenchido. Um texto avisa que a identificação é só pelo nome (AUD-20). Quando o nome já existe, o formulário mostra "Nova versão N" e vem preenchido com a versão vigente.
- **Campos do domínio:** os nomes no modelo ficaram inalterados. Os rótulos são Papel, "Escopo registrado", Início, "Término", "Situação registrada" e "Finalidade e justificativa".
- **Revisão:** o `RecordForm` mostra a revisão antes de gravar, com o destinatário e o responsável no título ("Conferir concessão · destinatário: … · registro de …") e todos os campos no corpo.
- **Validações:** término antes do início (mensagem existente) e destinatário vazio ("Informe o destinatário da concessão.").
- **Gravação:** `saveRecord(…, "access:<nome>", …, author, versão em tela)`, com o mesmo controle de conflito de versão.
- **Ação final:** "Registrar concessão". A tela diz que a operação registra uma decisão institucional e não libera acesso.

## 4. Vigência (`concessionPhase`, data de referência 14/09/2026)

| Campos registrados | Situação exibida |
| --- | --- |
| Situação "Revogado" ou "Encerrado" | Encerrada |
| "Ativo" e início depois da data de referência | Programada |
| "Ativo" e término antes da data de referência | Encerrada |
| "Ativo" nos demais casos | Em vigor |
| Sem término registrado (só em registros antigos; o formulário exige término) | Em vigor, com o aviso "Sem término registrado: não é considerada permanente." |

A situação temporal é uma leitura dos campos e não altera o registro. Os carimbos históricos (`at`) são os reais. Não há renovação automática.

## 5. Histórico e autoria

- **Versões:** cada novo registro do mesmo nome cria uma versão e preserva a anterior, com autor e data originais.
- **Autoria:** "Priscilla · Direção (demonstração)", pelo `useActingAuthor`.
- **AUD-22:** quando falta autor, a tela mostra "Autoria não informada". Foi retirado o nome fixo "Marina Alves" que vinha pré-preenchido no destinatário. O AUD-22 continua aberto fora da D-03.

## 6. Separação em relação à C-14 e à titularidade

- A D-03 grava só `institutional["access:<nome>"]` e `institutional.audit`. Não toca em `coordination.transitions`, `currentTeacher`, `teacherOn` nem `responsibility.ts`.
- O QA confere que a titularidade de todas as Jornadas continua igual e que a C-14 ficou inalterada depois de registrar concessões.
- A C-14 continua consultando as concessões como antes, sem a justificativa.
- Não foram criados estados de solicitação ("Aguardando autorização", "Solicitar ajustes", "Devolvida", "Homologação pendente").

## 7. D-04

Não foi alterada. Cada versão de concessão continua gerando um evento em `institutional.audit`, listado na D-04. A D-03 só aponta para ela, com o aviso de que não é auditoria imutável.

## 8. Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/features/institutional/direction-access.tsx` (novo) | Composição da D-03 |
| `src/styles/d03.css` (novo) | Estilos `.da-*`; reutiliza as primitivas da D-01 e da D-02 sem alterá-las |
| `src/domain/institutional-overview.ts` | `concessions`, `concessionPhase` e `noEnd`, só leitura |
| `src/features/institutional/direction.tsx` | O ramo D-03 chama `DirectionAccess`; removidos o estado com o nome fixo e os imports sem uso |
| `src/components/templates/screen-page.tsx` | A D-03 desenha o próprio cabeçalho |
| `src/app/layout.tsx` | Importa `d03.css` |
| `tools/verify_direction_access.cjs` (novo) e `package.json` | 34 verificações no `npm test` |
| `qa-navegador/qa_d03.py` (novo) e `executar_qa_completo.sh` | Cenários 1 a 17 |
| `qa-navegador/qa_d01.py` | A sonda da D-03 passou de "Concessões registradas", texto da tela anterior, para "Governança de Acessos". Nenhuma outra verificação mudou. |

O contrato da D-03 em `verify_native_routes.cjs` (formulário `institutional:access:` e validação de datas) continua aprovado sem alteração.

Regressão visual em relação a `bae4e79`: as 49 rotas do roteiro (inclui a D-01), D-04, D-05 e as telas C acessadas pela Direção ficaram idênticas.

A D-02 ficou idêntica a 1280 px. A 390 px há 39 pixels com diferença máxima de 2 níveis RGB, na suavização da borda inferior dos chips (faixa de 3 px). A diferença é imperceptível e se repete entre capturas. Nenhuma regra da D-03 se aplica à D-02; a causa provável é a composição do CSS empacotado.

## 9. Segurança

O protótipo é estático. Não tem autenticação, autorização no servidor, armazenamento protegido nem auditoria imutável.

A concessão é um registro demonstrativo: o escopo é texto, e nenhuma permissão é aplicada. A justificativa fica no `sessionStorage` como os demais dados; não é exibida nas telas do Professor nem da Coordenação, mas isso não é confidencialidade real. A D-03 não deve receber dados pessoais reais.

## 10. Pendências

- **AUD-20:** destinatário só por nome; sem cadastro docente nem identificador. Uma pessoa só pode ter uma concessão por vez (as demais viram versões).
- **Modelo da concessão:** a finalidade e a justificativa estão no mesmo campo, sem Jornada estruturada nem matriz de escopo. Depende de decisão institucional e de backend.
- **Fluxo de solicitação C-14 → D-03:** não existe e depende de decisão futura.
- **AUD-15, AUD-07 e AUD-22:** continuam abertos fora da D-03.
- **AUD-13:** o roteiro de teclado não detecta o contorno do campo de busca (desenhado no contêiner) nem dos campos de data do Design System (mesmo achado da Agenda). A C-14 com `acting=direcao` mantém os achados antigos, iguais aos da referência.
- **Acompanhamento:** `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` continua marcando AUD-06 e AUD-17 como "aguardando aprovação". Fora desta autorização.
