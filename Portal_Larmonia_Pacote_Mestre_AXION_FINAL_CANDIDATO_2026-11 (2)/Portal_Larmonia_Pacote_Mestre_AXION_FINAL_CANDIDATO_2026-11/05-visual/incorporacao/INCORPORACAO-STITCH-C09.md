# Incorporação Stitch · Etapa 6 · C-09 Experiências Musicais

Data: 04/11/2026. Base: commit e98944f (Etapas 1 a 5 aprovadas). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-09 desktop (1280) e mobile (390), no shell da Coordenação.
- Integração com P-07 (mesma indicação), C-13 (ofertas, vagas, presença) e C-12 (Recital), só por consulta e encaminhamento.
- Sem alteração visual em C-01 a C-08, C-12, C-13, telas P e perfil Direção (regressão de pixels idêntica).

## 2. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/experiences.ts` (novo) | Leituras: catálogo existente, onde cada tipo é organizado, situação da indicação, vagas reais de uma oferta, realização registrada, transições. Não grava nada. |
| `src/features/coordenacao/experiences-view.tsx` (novo) | C-09: contagens, filtros, fila de indicações, detalhe (objetivo, evidências, Momento da Jornada, cuidados, condição, disponibilidade, realização), decisão, família e participação, histórico. |
| `src/features/professor/experiences.tsx` | `ExperienceDecisionForm` extraído do `ExperienceList` (mesma marcação na C-12 e C-13). Variante `c09`: rótulo "Não indicada neste momento" para o valor existente "Continuar em preparação" e disponibilidade "Aguardando vaga" com motivo (campos aditivos). Regra de duplicidade da P-07: indicação "Não indicada neste momento" não impede nova indicação (exceto Recital). |
| `src/features/coordenacao/management.tsx` | C-09 passa a usar `ExperiencesView`. C-12 e C-13 seguem com `ExperienceList`. |
| `src/styles/c09.css` (novo) | Escopo `.lx-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio da C-09 e folha de estilo. |
| `tools/verify_native_routes.cjs` | Escala da C-09 pela nova fila; Recital: decisão na C-12, não na C-09. |

## 3. Catálogo

Tipos usados: os do catálogo existente (`pedagogy.experiences`, P-07), sem acréscimo: Recital / apresentação, Encontro Musical, Sessão Musical, Prática de Banda, Outra experiência, Quero avaliar com a Coordenação.

| Tipo | Organização no Portal |
| --- | --- |
| Recital / apresentação | C-12 (leitura e decisão em camadas, preparação, realização) |
| Encontro Musical, Sessão Musical | C-13 (oferta, vagas, presença, realização) |
| Prática de Banda, Outra experiência, Quero avaliar com a Coordenação | Sem oferta, vaga ou realização estruturadas |

Pendência institucional: nenhum tipo tem, nos dados, a definição exigida (nome oficial, descrição, núcleos e faixas etárias, quem indica e analisa, critérios, dependência de vaga, resultados, orientação à família, vigência). Nada foi ativado ou criado para completar o Stitch.

## 4. Situações (sem novos valores de decisão)

| C-09 | Leitura dos campos existentes |
| --- | --- |
| Indicada | `state` "Em análise", sem decisão da Coordenação no histórico |
| Em análise | `state` "Em análise", com decisão registrada |
| Complemento solicitado | `state` "Pedir complemento" (valor existente) |
| Aprovada | `state` "Favorável" |
| Aguardando vaga | `state` "Favorável" + `availability` "Aguardando vaga" (motivo em `availabilityReason`) |
| Não indicada neste momento | `state` "Continuar em preparação" |
| Confirmada | `participation` "Confirmada" |
| Realizada | presença registrada na C-13 (`attendance`) ou apresentação "Realizada" na C-12 |
| Cancelada | `participation` "Cancelada" (motivo = orientação/justificativa obrigatória) |

Regras mantidas: confirmar exige decisão favorável, condições conferidas e resposta aplicável da família; Encontro e Sessão exigem oferta aberta do mesmo tipo com vaga. Regras novas da variante C-09: "Aguardando vaga" exige decisão favorável, motivo e participação não confirmada; confirmar encerra a espera (fica no histórico). Nada confirma automaticamente.

## 5. Contexto preservado

Da P-07 (sem pedir de novo): Jornada, modalidade, núcleo, professor (titularidade atual), objetivo ("Por que esta experiência faz sentido agora?"), evidências, cuidados e apoios, leitura do Recital, função na banda, data e autoria. Momento Atual pela fonte única (`registeredMoment`). A C-09 não cria indicação nem altera os campos da P-07. A decisão grava `transition` (autoria, data, anterior → posterior, justificativa); a orientação é a devolutiva mostrada na P-07.

## 6. Referência temporal

| Informação | Fonte |
| --- | --- |
| Data da indicação | `date` gravada pela P-07 (data de referência do portal, 14/09/2026 na demonstração) |
| Data da análise e das decisões | `transition.at` (relógio real) |
| Data da oferta | `offer.date` gravada pela C-13 |
| Presença | só depois da data da oferta pelo relógio real (regra existente da C-13) |
| Realização do Recital | data da apresentação (C-12) |

A C-09 exibe cada data da sua fonte e não compara datas de fontes diferentes.

## 7. Permissões (protótipo estático)

Sem servidor. Ações que precisarão de autorização no servidor: analisar indicação, aprovar, registrar "não indicada neste momento", aguardar vaga, confirmar participação, cancelar, registrar realização (C-13 e C-12). Endpoints propostos (não existem): `POST /indicacoes/{id}/decisoes`, `POST /ofertas/{id}/participantes/{indicacao}/presenca`. O servidor deve validar identidade, perfil, competência, elegibilidade, vaga e autoria.

## 8. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-09 (`qa_c09.py`): 73 de 73.
- Regressão: C-08 103/103, C-06/C-07 56/56 e 69/69, C-01 66/66, C-02/C-03 66/66, C-04/C-05 84/84, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra e98944f: todas as rotas idênticas, exceto C-09.

## 9. Pendências e incompatibilidades

- **Motivos do Fluxo 08** (tocar com outras pessoas, desenvolver segurança, etc.): a P-07 registra texto livre ("Por que esta experiência faz sentido agora?"), sem lista de motivos.
- **Pergunta "cuidados importantes? Sim/Não"**: a P-07 tem só o campo livre "Cuidados e apoios necessários".
- **"Ainda não sei qual"**: corresponde a "Quero avaliar com a Coordenação"; o catálogo tem ainda "Outra experiência", ausente do Fluxo 08.
- **Estado "Indicada"**: a P-07 grava "Em análise" ao indicar; a C-09 distingue pela ausência de decisão.
- **Aguardando vaga** não existia: acrescentado como disponibilidade, separada da aprovação, sem novo valor de decisão.
- **Versão do catálogo** e **matrícula**: sem campo; não exibidas.
- **Realização de Prática de Banda, Outra experiência e Avaliar com a Coordenação**: sem estrutura no Portal.
- **Campo único "Orientação / justificativa"** (já registrado na base C): é a justificativa e a devolutiva da P-07.
- **Stitch com decisão do Recital na C-09**: não aplicado, para não duplicar a C-12.
