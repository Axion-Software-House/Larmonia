# Incorporação Stitch · Etapa 7 · C-10 Inconsistências

Data: 04/11/2026. Base: commit 763bc38 (Etapas 1 a 6 aprovadas). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-10 desktop (1280) e mobile (390), no shell da Coordenação.
- Integração com P-14 (mesmo relato), A-01 (retorno do Atendimento), C-04, C-05 e C-14 (consulta e links), T-01 (estado da integração, só leitura).
- Sem alteração em C-01 a C-09, telas P, A-01, C-14 e perfil Direção (regressão de pixels idêntica).

## 2. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/inconsistencies.ts` (novo) | Leituras: tipos da P-14, origem do dado (agrupamento visual), situação exibida, percurso, retornos do Atendimento, protocolo da P-14. Não grava nada. |
| `src/features/coordenacao/inconsistencies-view.tsx` (novo) | C-10: contagens, filtros, fila, detalhe (relato, origem, comparação somente leitura, percurso, tratamento, links), ação, histórico. Formulário `issue-response:` movido da `management.tsx`. |
| `src/features/coordenacao/management.tsx` | C-10 passa a usar `InconsistenciesView`. |
| `src/styles/c10.css` (novo) | Escopo `.li-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio e folha de estilo. |
| `tools/verify_native_routes.cjs` | Escala da C-10 pela nova fila. |

## 3. Origem dos dados

- Tipos: os da P-14 (Horário, Modalidade, Professor vinculado, Situação da matrícula, Aluno não aparece). Nenhum criado.
- Origem do dado (agrupamento visual derivado do tipo, sem gravar nova classificação): Administrativa (Emusys) para horário, modalidade, situação da matrícula e aluno não aparece; Vínculo docente (matrícula no Emusys e titularidade no Portal, C-14) para professor vinculado.
- Comparação somente leitura: à esquerda, o que o Portal apresenta hoje (agenda da própria Jornada, modalidade e núcleo, titular atual pela regra de titularidade e trocas definitivas da C-14); à direita, o relato. Nenhum valor do Emusys é exibido, porque não há integração ativa.
- A C-10 não tem campo para alterar cadastro, matrícula, agenda, modalidade ou vínculo.
- "Aluno não aparece" fica sem Jornada vinculada: o nome informado não é associado a nenhuma Jornada.

## 4. Situações (valores gravados inalterados)

| C-10 | Leitura dos campos existentes |
| --- | --- |
| Aguardando triagem | `state` "Aguardando conferência" (inicial da P-14) |
| Devolutiva registrada | `state` "Devolutiva disponível" |
| Encaminhada ao Atendimento | `state` "Aguardando Atendimento" |
| Encaminhada · em conferência no Emusys / · Atendimento aguarda informação | idem, com o retorno da A-01 |
| Correção informada · aguarda conferência | retorno da A-01 "Correção na origem concluída" |
| Conferida no Portal | `state` "Sincronização conferida" (`syncCheckedAt`) |
| Encerrada | `state` "Encerrada" |
| Reaberta | `state` "Reaberta" |

Ações (formulário existente, rótulos da C-10, mesmos valores gravados): Registrar devolutiva ao professor; Encaminhar ao Atendimento; Registrar conferência no Portal (valor "Confirmar sincronização"); Encerrar após conferência; Reabrir.

Regras mantidas: a conferência exige o retorno "Correção na origem concluída" e a confirmação de que o Portal está coerente; o encerramento exige a conferência registrada; reabrir apaga só a marca de conferência. Nada é automático nem encerra por prazo.

Acrescentado (aditivo): cada movimentação grava `from` e `to` (situação anterior e posterior), além de texto, ação, data e autor.

## 5. Sincronização

O rótulo existente "Confirmar sincronização" passou a ser exibido como "Registrar conferência no Portal", porque não há sincronização com o Emusys: é a Coordenação que confere manualmente. A "correção na origem" é a informada pelo Atendimento na A-01, não uma confirmação técnica. A T-01 continua informando "Emusys não conectado".

## 6. Histórico e autoria

O histórico do protocolo junta, em ordem: o relato original (autor e data da P-14), as movimentações da Coordenação (ação, situação anterior → posterior, autor, data, texto) e as versões do retorno do Atendimento (A-01). O autor original não muda; a Direção aparece com autoria própria.

## 7. Referência temporal

| Informação | Fonte |
| --- | --- |
| Data do registro | `date` da P-14 (data de referência do portal, 14/09/2026 na demonstração) |
| Encaminhamento, conferência, encerramento | `at` de cada movimentação (relógio real) |
| Retorno do Atendimento | `operationalAt` (relógio real) |
| Data relacionada | informada pelo professor |

## 8. Permissões (protótipo estático)

Sem servidor. Ações que precisarão de autorização no servidor: registrar inconsistência (P-14), encaminhar, registrar retorno (A-01), confirmar correção, registrar conferência, encerrar, reabrir. Endpoints propostos (não existem): `POST /inconsistencias`, `POST /inconsistencias/{id}/movimentacoes`, `POST /inconsistencias/{id}/retornos`.

## 9. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-10 (`qa_c10.py`): 77 de 77.
- Regressão: C-09 73/73, C-08 103/103, C-06/C-07 56/56 e 69/69, C-01 66/66, C-02/C-03 66/66, C-04/C-05 84/84, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra 763bc38: todas as rotas idênticas, exceto C-10.

## 10. Pendências e incompatibilidades

- **Valor da origem (Emusys) na comparação:** o Stitch mostra o valor administrativo; não existe integração, então só o valor do Portal e o relato aparecem.
- **Campo "origem" e "área de destino" (Atendimento, Financeiro, Coordenação Musical):** não existem; a origem é derivada do tipo e o destino é o gravado (Equipe administrativa ou Atendimento).
- **Tipos do Stitch "Sala divergente" e categorias do item 6 da etapa** (falha de sincronização, inconsistência de identificação, divergência pedagógica): sem tipo correspondente na P-14.
- **Etapa "Atualizada no Portal":** não existe atualização recebida; o percurso tem cinco etapas, todas com registro manual.
- **Matrícula:** sem campo; não exibida.
- **Protocolo:** reutiliza o identificador curto já exibido ao professor na P-14 ("Registro XXXXXXXX").
- **Registro de retorno pela C-10:** o retorno continua sendo da A-01; a C-10 só o consulta.
