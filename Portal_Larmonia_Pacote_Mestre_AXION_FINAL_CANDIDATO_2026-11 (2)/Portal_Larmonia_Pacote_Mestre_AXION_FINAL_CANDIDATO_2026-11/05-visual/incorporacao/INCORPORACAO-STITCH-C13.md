# Incorporação Stitch · Etapa 10 · C-13 Encontros e Sessões Musicais

Data: 05/11/2026. Base: commit 06c41cf (Etapas 1 a 9 aprovadas). Situação: aguarda validação funcional e visual.

## 1. Escopo

- C-13 desktop (1280) e mobile (390), no shell da Coordenação (sem nova sidebar ou barras).
- Consulta das ofertas e das indicações de Encontros e Sessões; integração com P-07 (origem das indicações), C-09 (decisão e confirmação) e C-12 (separada).
- Sem alteração visual em C-01 a C-12, C-14, telas P e perfil Direção (regressão de pixels idêntica).

## 2. O que o Portal suporta (investigação)

| Estrutura | Existe no domínio | Onde |
| --- | --- | --- |
| Tipo de experiência (Encontro Musical, Sessão Musical) | Sim | catálogo da P-07 (`pedagogy.experiences`) |
| Indicação do professor | Sim | `state.indications` (P-07), com autoria, data, objetivo, justificativa e cuidados |
| Decisão e confirmação, com vínculo à oferta e checagem de vagas | Sim | formulário `experience-decision:` na C-09 |
| Oferta (objetivo, público e critérios, condição de acesso, data, horário, vagas, grupo, situação, histórico) | Sim | `coordination.offers` (`offer-create`, `offer-manage`) |
| Presença por participante | Sim | `attendance`, `attendanceNote` (`attendance:`), só após a data |
| Realização | Sim | situação "Realizada" da oferta, exige presença de todos os confirmados |
| Cancelamento | Sim | situação "Cancelada" da oferta (cancela as participações vinculadas); individual pela C-09 |
| Elegibilidade calculada | Não | critérios só em texto, conferidos pela Coordenação |
| Composição estruturada de grupos | Não | só o rótulo "Grupo / turma" |
| Inscrição pela família, pagamento em status simplificado | Não | fase posterior |

## 3. Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/domain/encounters.ts` (novo) | Regras institucionais de cada experiência, ofertas, indicações vinculadas, confirmados, indicações sem oferta, condição de acesso, contagem de presença. Não grava nada. |
| `src/features/coordenacao/encounters-view.tsx` (novo) | C-13: princípio, cartões de Encontros e Sessões, abas, filtros, fila de ofertas, detalhe (objetivo e condições, vagas, participantes, composição, presença e realização, histórico), indicações sem oferta, nova oferta. |
| `src/features/coordenacao/offers.tsx` | Formulários extraídos e exportados (`OfferCreateForm`, `OfferManageForm`, `AttendanceForm`), mesmas regras. Criação: condição de acesso dos Encontros (incluído, pagamento, exceção) obrigatória e campo `author` (aditivos). |
| `src/features/coordenacao/management.tsx` | C-13 passa a usar `EncountersView`. |
| `src/styles/c13.css` (novo) | Escopo `.le-*`. |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio e folha de estilo. |
| `tools/verify_native_routes.cjs` | Decisão e confirmação pela C-09; condição de acesso obrigatória; oferta não cria inscrição. |
| `qa-navegador/qa_c09.py` | Presença no cartão do participante (mesma intenção). |

## 4. Encontros e Sessões

- Cartões próprios com finalidade, composição considerada, decisão, condição de acesso, o que o Portal registra hoje e o que é fase posterior.
- Abas Todos, Encontros Musicais, Sessões Musicais: ofertas e indicações de cada tipo. Cada oferta tem tipo fixo e histórico próprio.
- Encontros: condição de acesso classificada em incluído, pagamento ou exceção, sem valor padrão (nada é presumido), com detalhe em texto, sem valores financeiros. Ofertas antigas, em texto livre, aparecem como "Condição não classificada", preservadas.
- Sessões: regra de acesso própria em texto, sem a classificação dos Encontros.

## 5. Indicações, elegibilidade, confirmação

- Indicações vêm da P-07, sem cópia. Sem oferta vinculada, ficam em "Indicações sem oferta vinculada", com Jornada, idade, autoria, data, objetivo, justificativa, cuidados e a oferta sugerida pelo professor; sem vaga.
- Elegibilidade: critérios registrados em texto; o Portal não calcula nem seleciona alunos.
- Decisão e confirmação ficam só na C-09 (fonte única). A C-13 consulta, mostra "Aguardando confirmação" e leva à indicação na C-09; a C-09 leva de volta à oferta.
- Vagas: capacidade, confirmados, vinculados aguardando e vagas disponíveis (capacidade menos confirmados), sem vaga fictícia.

## 6. Grupo, presença, realização, histórico

- Composição: modalidades e núcleos dos confirmados, sem nível musical do grupo; cada participante segue na sua Jornada (C-08).
- Presença: por participante, depois da data, com observação; ausência não cancela.
- Realização: a Coordenação registra "Realizada" na situação da oferta, depois da presença de todos.
- Histórico: criação e cada atualização da oferta (situação, vagas, data, grupo, síntese, autoria, data), sem misturar ofertas nem tipos.

## 7. Permissões (protótipo estático)

Sem servidor. Dependem de autorização no servidor: criar ou alterar oferta, organizar grupos, registrar condição de acesso, confirmar participação (C-09), registrar presença, registrar realização, cancelar participação ou oferta. Endpoints propostos (não existem): `POST /ofertas`, `PATCH /ofertas/{id}`, `POST /ofertas/{id}/presencas`, `POST /indicacoes/{id}/decisoes`. Hoje a restrição é só de interface.

## 8. Validação

- Typecheck, testes automatizados, testes legados e build: aprovados.
- QA C-13 (`qa_c13.py`): 87 de 87, incluindo E1 a E10, em 1280 e 390.
- Regressão: C-12 101/101, C-11 77/77, C-10 77/77, C-09 73/73, C-08 103/103, C-06/C-07 56/56 e 69/69, C-04/C-05 84/84, C-02/C-03 66/66, C-01 66/66, base C 19/19, base C final 35/35, P-07 a P-09 33/33, P-10 a P-12 31/31, P-13 a P-15 53/53, P-16 a P-19 57/57, P-04 a P-06 23/24 (caso conhecido).
- Pixels contra 06c41cf: todas as rotas idênticas, exceto C-13.

## 9. Pendências e incompatibilidades

- **"Visão Calendário", "Próximos 30 dias", "Ajustar composição", "Convidar aluno":** sem estrutura no domínio; não exibidos.
- **Responsável pela organização, apoio, sala e infraestrutura, formação prevista, cuidados do grupo, síntese coletiva:** sem campo; não exibidos.
- **Filtro por núcleo:** a oferta não registra núcleo; o público e os critérios ficam em texto. Os núcleos aparecem por participante e na composição.
- **Estados "Em composição", "Disponível", "Confirmada" da oferta:** o domínio usa Aberta, Inscrições encerradas, Realizada, Cancelada.
- **Pagamento por participante, inscrição, elegibilidade calculada, grupos estruturados:** fase posterior.
- **P-07:** mostra ao professor a condição de acesso em texto (comportamento existente); não há valores financeiros no Portal.
- **C-09:** considera "Realizada" a indicação com presença registrada (comportamento existente); a C-13 distingue presença e realização da oferta.
