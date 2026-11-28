# Incorporação Stitch · Etapa 8 · C-11 Núcleo Singular

Data: 04/11/2026. Base: commit 60b3ac3 (Etapas 1 a 7 aprovadas). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-11 desktop (1280) e mobile (390), no shell da Coordenação.
- Integração com P-03, P-06, P-11, P-12 e P-13 (visibilidade), C-03 (conversa do pedido vinculado), C-05, C-08 e C-14 (consulta e links).
- Sem alteração em C-01 a C-10, telas P, C-14 e perfil Direção (regressão de pixels idêntica).

## 2. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/singular.ts` (novo) | Leituras: campos compartilhados e restritos, situação, decisão de cada versão, orientações enviadas e retornos do professor. Não grava nada. |
| `src/features/coordenacao/singular-view.tsx` (novo) | C-11: contagens, princípio institucional, filtros, abertura para uma Jornada, fila, detalhe (registros restritos, plano compartilhado, aplicação, continuidade), decisão, histórico, regras. Formulário `singular:` movido da `management.tsx`. |
| `src/features/coordenacao/management.tsx` | C-11 passa a usar `SingularView`. |
| `src/styles/c11.css` (novo) | Escopo `.lg-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio e folha de estilo. |
| `tools/verify_native_routes.cjs` | C-11 sem Jornada abre a fila dos acompanhamentos registrados. |
| `qa-navegador/qa_base_c.py` | Verificação "I" atualizada para a nova marcação (mesma intenção: sem nota interna genérica). |

## 3. Plano de suporte

- Fonte: `state.professor.singular[jornada]`, versionado (`previous`), e o pedido de apoio vinculado (`supportId`, tipo "Acompanhamento Singular").
- Campos existentes: foco, nível (três níveis da MIL), especialista, decisão conjunta, comunicação à família, estratégias para a aula, responsável, próxima revisão, síntese da decisão.
- Campos acrescentados (aditivos): `barrier` (barreira observada, restrita), `decision` (rótulo da decisão), `author` (autoria da versão), `from` e `to` (situação anterior e posterior).
- Regras mantidas: abrir ou mudar de nível exige nível, especialista, decisão conjunta e comunicação à família; plano, responsável e revisão são obrigatórios; a síntese é obrigatória em toda decisão.
- Decisões da C-11 sobre os valores existentes: Manter acompanhamento e Ajustar plano gravam "Atualizar plano"; Reabrir acompanhamento grava "Ativar acompanhamento"; Encerrar acompanhamento. Regra nova: "Manter" não aceita mudança de foco, estratégias, nível, especialista ou responsável.
- Aplicação: os retornos do professor no pedido vinculado (P-06), com "Ajudou", "Ajudou parcialmente", "Preciso de novo apoio" ou "Ainda não consegui aplicar". Estratégia planejada não é estratégia aplicada.

## 4. Visibilidade (sem ampliação)

| Compartilhado com o professor (P-03, P-06) | Restrito à Coordenação |
| --- | --- |
| Foco, nível, especialista, estratégias para a aula, responsável, próxima revisão, histórico das estratégias | Barreira observada, síntese da decisão, decisão conjunta, comunicação à família |

Verificado no navegador: nenhum texto restrito aparece em P-01, P-03, P-06, P-11, P-12 ou P-13. A orientação enviada ao pedido de apoio leva só as estratégias.

## 5. Situações (sem novo estado)

| C-11 | Leitura |
| --- | --- |
| Em acompanhamento | `active` verdadeiro |
| Reaberto · em acompanhamento | `active` verdadeiro, com versão anterior encerrada |
| Revisão pendente | `active` verdadeiro e próxima revisão anterior à data de referência do portal (a mesma da C-01) |
| Encerrado | `active` falso |

Nada encerra por prazo.

## 6. Continuidade

O acompanhamento pertence à Jornada (não à pessoa nem ao professor). Uma troca definitiva na C-14 muda o titular exibido e mantém plano, versões e pedido vinculado; as orientações compartilhadas seguem para quem acompanha a Jornada.

## 7. Relação com C-08

"Não aplicável" no nivelamento não cria nem altera acompanhamento. A C-11 informa quando a Jornada tem exceções, sem vincular os registros.

## 8. Permissões (protótipo estático)

Sem servidor. Dependem de autorização no servidor: abrir, manter, ajustar, encerrar e reabrir acompanhamento; ler e gravar os campos restritos (barreira, síntese, decisão conjunta, comunicação à família); filtrar o que chega ao professor. Endpoints propostos (não existem): `POST /singular/{jornada}/versoes`, `GET /singular/{jornada}` (com projeção por perfil). Hoje a restrição é só de interface: os dados ficam na sessão do navegador.

## 9. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-11 (`qa_c11.py`): 77 de 77.
- Regressão: C-10 77/77, C-09 73/73, C-08 103/103, C-06/C-07 56/56 e 69/69, C-01 66/66, C-02/C-03 66/66, C-04/C-05 84/84, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra 60b3ac3: todas as rotas idênticas, exceto C-11.

## 10. Pendências e incompatibilidades

- **Captura desktop do Stitch:** o `screen.png` da C-11 desktop no PACOTE_C2 está vazio (28 bytes, "Image failed to fetch"); a comparação usa a renderização offline do `code.html`.
- **Situações do Stitch "Em triagem" e "Plano em definição":** não existem no domínio; o registro começa na abertura.
- **"Contexto e estratégias já experimentadas" e "Orientação ao professor titular" separados das estratégias:** o domínio tem um campo de estratégias, que é a orientação compartilhada.
- **Comunicação com a família estruturada (data, participantes):** texto livre restrito.
- **Matrícula e identificador explícito:** não exibidos (sem campo; a Jornada identifica o registro).
- **Visibilidade real:** a separação é de interface; em produção depende do servidor.
