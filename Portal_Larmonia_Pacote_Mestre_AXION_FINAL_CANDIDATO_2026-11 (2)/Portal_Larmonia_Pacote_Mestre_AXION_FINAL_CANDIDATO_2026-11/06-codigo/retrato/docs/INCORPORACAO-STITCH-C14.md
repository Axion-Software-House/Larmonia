# Incorporação Stitch · Etapa 11 · C-14 Trocas e Substituições

Data: 05/11/2026. Base: commit 7773ad0 (Etapas 1 a 10 aprovadas). Situação: aguarda validação funcional e visual. Última tela do conjunto C.

## 1. Escopo

- C-14 desktop (1280) e mobile (390), no shell da Coordenação.
- Substituição temporária, troca definitiva e consulta do acesso extraordinário (D-03), com pendências, revisão e histórico.
- Sem alteração visual em C-01 a C-13, telas P e perfil Direção (regressão de pixels idêntica). A titularidade continua na regra única `currentTeacher` (`domain/people.ts`), já usada por C-04, C-05, P-02, P-03, P-13, P-15 e P-18.

## 2. O que o Portal suporta

| Operação | Registro | Efeito |
| --- | --- | --- |
| Substituição pontual (temporária) | `coordination.transitions` com início, término e aulas do período | Agenda e P-10 do período com o substituto e a orientação; titularidade e carteira inalteradas; fim no término, sem renovação |
| Troca definitiva | `coordination.transitions` com data efetiva; `coordination.teachers` quando em vigor | Titularidade transferida pela regra única a partir da data efetiva; vínculo anterior consultável (P-02, C-04) |
| Acesso extraordinário | Concessões da Direção na D-03 (`institutional["access:<pessoa>"]`) | A C-14 só consulta (papel, escopo, vigência, situação, sem a justificativa); não concede nem transfere |

Situações lidas das datas, sem estado novo: Programada, Em vigor, Encerrada (substituição) e Programada, Efetivada (troca).

## 3. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/transitions.ts` (novo) | Tipos, situação, professores conhecidos, outras Jornadas da mesma pessoa (identificador explícito), sobreposição, pendências da Jornada. Não grava nada. |
| `src/features/coordenacao/transitions-view.tsx` (novo) | C-14: contagens, princípio, filtros, fila, detalhe em sete seções, seleção da Jornada, registro com resumo da operação. Formulário `transition:<jornada>` movido da `management.tsx`, com as mesmas regras. |
| `src/features/coordenacao/management.tsx` | C-14 passa a usar `TransitionsView`; `Transitions` e a lista de Jornadas antiga saem. |
| `src/components/organisms/record-form.tsx` | `preview` também fora da variante Stitch (só a C-14 usa fora dela). |
| `src/domain/navigation.ts` | Parâmetro `t` (transição aberta). |
| `src/styles/c14.css` (novo) | Escopo `.lw-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio e folha de estilo. |
| `tools/verify_native_routes.cjs` | C-14 sem Jornada abre a fila das transições. |
| `qa-navegador/qa_c11.py` | Troca de professor pelo novo formulário (mesma intenção). |

## 4. Registro

- Campos: tipo, professor que receberá (lista dos professores do Portal ou nome informado), início, término (só substituição), motivo, orientação de continuidade.
- Resumo da operação antes de confirmar: tipo, Jornada (somente ela), efeitos, pendências conferidas, responsável; e a revisão no diálogo de confirmação.
- Validações novas: professor diferente do titular; sem substituição sobreposta na mesma Jornada; troca com data anterior a uma troca existente é recusada (a linha do tempo não é reescrita). Mantidas: vigência com aulas previstas e término posterior ao início.
- Campos aditivos gravados: `reason` (motivo), `author` (autoria) e `pending` (pendências conferidas no momento).

## 5. Pendências

Pendências do professor (P-11), pedidos de apoio em aberto (P-06), acompanhamento Singular ativo (C-11), inconsistências em aberto (C-10), experiências em andamento (C-09) e próximas aulas (P-18). Ficam nos registros de origem, com autor e data originais; nada é copiado, apagado ou criado.

## 6. Permissões (protótipo estático)

Sem servidor. Dependem de autorização no servidor: solicitar e autorizar substituição, executar troca definitiva, autorizar acesso extraordinário (Direção), distribuir pendências, encerrar substituição, renovar vigência e consultar informações restritas. Endpoints propostos (não existem): `POST /jornadas/{id}/transicoes`, `POST /acessos` (Direção), `GET /jornadas/{id}/titularidade`. A restrição é só de interface.

## 7. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-14 (`qa_c14.py`): 73 de 73, incluindo T1 a T12, em 1280 e 390.
- Regressão: C-13 87/87, C-12 101/101, C-11 77/77, C-10 77/77, C-09 73/73, C-08 103/103, C-06/C-07 56/56 e 69/69, C-04/C-05 84/84, C-02/C-03 66/66, C-01 66/66, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra 7773ad0: todas as rotas idênticas, exceto C-14.

## 8. Pendências e incompatibilidades

- **Etapa "aguardando autorização", "Revisar e autorizar", "Solicitar ajustes", "Cancelar solicitação", protocolo:** o domínio registra a operação de competência da Coordenação diretamente; não há estado de solicitação.
- **Encerramento antecipado e renovação de substituição:** não existem no domínio; o acesso termina na data de término.
- **Carga do professor, compatibilidade, horários da Jornada, feriados, permissões detalhadas por módulo:** sem campo; não exibidos.
- **Acesso extraordinário:** concedido pela Direção na D-03, por nome da pessoa; a D-03 não recebe solicitações da C-14.
- **Professor substituto como usuário:** o Portal de demonstração tem uma professora atuante; a visibilidade do substituto é a da P-10 e da agenda do período.
- **Registros anteriores sem `previous` ou `pending`:** mostrados como "titular não registrado" e "situação atual".
