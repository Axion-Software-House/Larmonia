# Conector Emusys (INT-01) · implementação completa, ativação travada

Situação em 02/12/2026: **o INT-01 está implementado e testado só com simulador e dados sintéticos** (E8 v1.6, F-06). **Nada conecta ao Emusys real.** O conector real só é criado em produção, com referência de autorização da Direção e credencial no cofre (ver "Ativação"). Não declara fase nem homologação (AGENTS.md, regras 6 e 12; INT-01 §14).

O responsável pelo projeto pediu, em 02/12/2026, para implementar a integração. A implementação foi feita até o limite permitido: **o uso real continua dependendo de C-03, E-01 a E-03, do ato G-03 e de procedimento autorizado pela Direção.** O Emusys não tem ambiente de homologação: qualquer chamada com credencial lê dados reais da escola.

**Ajuste ao formato real (02/12/2026):** o código foi conferido contra a documentação pública da API 1.8.3 (`emusys.gitbook.io/emusys/api-emusys`) e corrigido. Ver "Formato real da API". O responsável pelo projeto informou que a Direção autorizou o uso com o Emusys real, somente leitura.

**Decisão da Direção (02/12/2026), informada pelo responsável pelo projeto:** a ativação depende só do token do Emusys. Não há `LARMONIA_EMUSYS_AUTORIZACAO` (a referência da autorização fica na constante `REFERENCIA_AUTORIZACAO` de `ativacao.ts`) nem URL secreta para os webhooks (`LARMONIA_EMUSYS_WEBHOOK_SEGREDO` deixou de existir). Isso substitui, para o INT-01, a orientação de URL secreta do `INT_EMUSYS_ADENDO_TECNICO_V1.6.md` (linha 48) e precisa ser registrado formalmente no Pacote Mestre. Ver "Riscos aceitos".

Fontes: `CT_CONTRATOS_FUNCIONAIS_V1.6.md` (INT-01), `INT_EMUSYS_ADENDO_TECNICO_V1.6.md`, `INT_EMUSYS_RESPOSTA_OFICIAL.md`, `E5_MATRIZ_PERMISSOES_V1.6.md`, `E7A_MODELO_DADOS_ESTADOS_V1.6.md` (§2), `E8_PENDENCIAS_V1.6.md` (C-03, E-01 a E-05, G-03) e `CA_CRITERIOS_ACEITE_V1.6.md`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/server/servicos/emusys/tipos.ts` | Modelo minimizado e estados (evento: recebido, processado, duplicado, falha reprocessável; sincronização: em dia, em reconciliação, limitada por 429) |
| `src/server/servicos/emusys/minimizacao.ts` | Lista de permissão de campos. CPF, endereço, financeiro, contatos, `lead_id` e campos desconhecidos são descartados |
| `src/server/servicos/emusys/cliente.ts` | Único ponto de contato com a API. Só consultas, cabeçalho `token`, tratamento de 429 e `X-RateLimit-*` |
| `src/server/servicos/emusys/ativacao.ts` | Trava de ativação e transporte HTTP real (GET padrão, sem corpo, HTTPS, sem seguir redirecionamento, com tempo-limite) |
| `src/server/servicos/emusys/webhooks.ts` | Envelope documentado, URL secreta em tempo constante, idempotência pelo `id` do evento (hash do corpo como reserva), efeitos minimizados por matrícula, reprocessamento |
| `src/server/servicos/emusys/webhook-http.ts` | Fachada HTTP dos webhooks: 404 sem ativação ou com tipo desconhecido; 403 para outra escola (se `LARMONIA_EMUSYS_ESCOLA_ID`); limite de 64 KB; releitura depois da resposta, se devida |
| `src/server/servicos/emusys/execucao-http.ts` | Fachada da execução agendada: 404 sem ativação ou com `CRON_SECRET` configurado e errado; sem `CRON_SECRET`, no máximo uma execução a cada 20 horas (429); reprocessa eventos pendentes e relê o Emusys |
| `src/server/servicos/emusys/persistencia.ts` | Registro técnico dos eventos no banco, efeitos do webhook (só sinal de releitura e data efetiva de encerramento), divergências, leitura do Portal para a conciliação |
| `src/server/servicos/emusys/reconciliacao.ts` | Comparação por releitura (não grava) |
| `src/server/servicos/emusys/sincronizacao.ts` | Execução da conciliação: matrícula minimizada, situação dos vínculos, divergências, registro e auditoria da execução |
| `src/server/servicos/emusys/configuracao.ts` | Vínculos (EN-34), mapeamento disciplina → núcleo e etapa (EN-37) e ligação da Jornada à disciplina, decididos pela Direção |
| `src/server/servicos/emusys/divergencias.ts` | Fachada das divergências para a C-10, com autorização (Direção: todas; Coordenação: as dos seus núcleos) |
| `src/app/api/integracao/emusys/[tipo]/route.ts` | POST dos webhooks |
| `src/server/servicos/emusys/carga.ts` e `carga-http.ts` | G-03: planilha do mapeamento e carga inicial controlada (ver "Carga inicial (G-03)") |
| `src/app/api/integracao/emusys/carga/route.ts` | GET da planilha e POST da carga; exige `LARMONIA_CARGA_SEGREDO` |
| `src/app/api/integracao/emusys/reconciliar/route.ts` | GET da execução agendada (Vercel Cron, `vercel.json`, diária às 09:00 UTC) |
| `src/app/api/integracao/divergencias/route.ts` | GET das divergências (sessão com segundo fator) |
| `prisma/migrations/20261202200000_int01_conector/` | Tabelas, restrições, histórico protegido e permissões (sem DELETE) |
| `prisma/migrations/20261202210000_int01_formato_real/` | `matricula_emusys` com uma linha por matrícula do Emusys (vínculo opcional até a releitura) e os 9 eventos de matrícula |
| `tools/emusys.mts` | Comando técnico: `situacao`, `vincular`, `mapear`, `ligar-jornada` e `reconciliar` (travado) |
| `tests/fixtures/emusys-simulador.ts` | Simulador sintético |
| `tests/emusys-conector.test.ts` | Testes de contrato (critério de aceite do INT-01) |
| `tests/fase1/emusys-integracao.test.ts` | Persistência, conciliação, webhooks, C-10, permissões do banco e transporte HTTP contra servidor local falso |

## Ativação

O conector real (`criarConectorAutorizado`) e as rotas de webhook só funcionam quando as duas condições valem juntas. Faltando qualquer uma, a criação é recusada (E-PERM) e a rota de webhook responde 404:

1. `NODE_ENV=production`. Pelo adendo técnico (§5), nenhuma credencial real é usada em desenvolvimento com IA.
2. `LARMONIA_EMUSYS_TOKEN` no cofre do servidor, lida a cada chamada para permitir a rotação.

Também são lidas, e só elas, ambas opcionais: `LARMONIA_EMUSYS_ESCOLA_ID` (recusa eventos de outra escola) e `CRON_SECRET` (se configurado, a execução agendada o exige; a Vercel o envia como `Authorization: Bearer`). Nenhum outro nome de variável é lido. Uma credencial colocada num `.env` de desenvolvimento com outro nome **não é usada**. Mesmo assim, ela não deve ficar ali (adendo, §5).

## Carga inicial (G-03)

Autorizada pela Direção em 02/12/2026 (informada pelo responsável pelo projeto), inclusive a carga de todos os alunos ativos a partir do Emusys. Procedimento:

1. **Profissionais sem Emusys e primeira conta de Direção** (`tools/lf01b.mts`): `profissional --chave K --nome N` (sem Direção vigente, é carga inicial e o decisor é opcional) e depois `criar ... --competencias direcao`, com outro profissional como decisor.
2. **Planilha:** `GET /api/integracao/emusys/carga/` com `Authorization: Bearer <LARMONIA_CARGA_SEGREDO>`. Devolve um CSV (`;`) com uma linha por disciplina e tipo das matrículas ativas: id, tipo, nome (`curso_nome` das aulas dos últimos 120 dias), quantidade de matrículas e professores. Sem dados de alunos.
3. **Mapeamento** (atualizado pelo adendo D-PD-25 de 03/12/2026): a Direção preenche `modalidade` com `im1`, `im2`, `im3`, `regular` (compatível com a MIL) ou `nao_contemplada`. Também aceita os rótulos "IM 2", "Regular" e "Não contemplada". A coluna `modalidade_sugerida` só aponta a etapa IM explícita no nome do Emusys e serve para conferência. Linha sem modalidade fica sem mapeamento. Aplicação: `tools/emusys.mts mapear-planilha --chave K --decisor PROF --arquivo planilha.csv`.
4. **Carga:** `POST` na mesma rota com `{ "chave": K, "decisor": PROF, "planilha": "<CSV>" }`. **Cada matrícula** ativa com mapeamento vigente é classificada pela etapa IM ou pela idade na data da carga (ver `docs/D-PD-25-CLASSIFICACAO-TRANSICAO.md`). Para a matrícula classificada, cria o que falta:
   - o Profissional do professor da disciplina;
   - a Pessoa do aluno, só com o nome;
   - os vínculos;
   - a Jornada, com a vigência "classificação inicial";
   - o período de titularidade proposto pelo professor da disciplina no contrato vigente.

   A matrícula sem classificação possível não cria nada e vira o sinal `classificacao_curricular_pendente` na C-10. A auditoria registra a origem "carga inicial conferida", só com contagens. Rodar de novo só cria o que falta e não muda Jornada nem titularidade registradas.

Divergências depois da carga vão para a C-10, sem troca automática.

**Conferência das divergências "disciplina sem mapeamento" (12/12/2026, pedido da Direção):** a releitura não fecha divergências sozinha. As abertas antes do mapeamento continuavam na C-10 mesmo depois de a disciplina receber modalidade, ou quando vinham de matrícula inativa. O comando `tools/emusys.mts conferir-sem-mapeamento --arquivo <planilha atual do G-03> --chave K --decisor PROF` marca como conferidas as que não dizem respeito a matrícula ativa sem mapeamento. Mantém abertas as de disciplina com matrícula ativa ainda sem modalidade. Com `--simular`, só conta. Exige Direção vigente e chave de operação. A auditoria guarda só contagens. Os outros tipos de divergência não são tocados. Em produção, em 12/12/2026: 2.325 conferidas, 0 mantidas.

## Formato real da API (documentação 1.8.3, 02/12/2026)

- **Webhooks:** `POST` JSON com o envelope `{ evento, id, data_hora_criacao, escola_id, escola_nome }` e o objeto `matricula` (com `matricula_id`, sem o id da pessoa). Blocos próprios: `finalizacao` (`data_ultima_aula`, em data ou instante Unix, `motivo`, `observacoes`), `renovacao`, `trancamento`, `alteracao` (`descricao`), `exclusao`, `aviso_previo`. Sem assinatura, cabeçalho de autenticação ou política de reenvio documentados; espera `200 OK`.
- **Eventos de matrícula:** `matricula_nova`, `matricula_alterada`, `matricula_finalizacao`, `matricula_renovacao`, `matricula_trancamento`, `matricula_excluida`, `matricula_aviso_previo_adicionado`, `matricula_aviso_previo_editado`, `matricula_aviso_previo_removido`. Os de lead, aula experimental e contrato não têm rota; `aula_cancelada` tem rota desde 20/12/2026 (BC-D-04).
- **`GET /matriculas`** e **`GET /aulas`:** `{ items, paginacao: { proximo_cursor, tem_mais, limite } }`, até 50 por página. **`GET /professores`:** `{ professores }`. **`GET /instrumentos`:** `{ instrumentos }`. Aulas trazem `alunos[]`, `data_hora_inicio` e `cancelada`.
- **Limite:** a documentação fala em 60 por minuto por IP; a resposta oficial, em 120. O cliente usa o menor (intervalo mínimo de 1 s).

### Nova conferência (especificação OpenAPI 1.8.3, 12/12/2026)

A documentação pública agora traz a referência de cada endpoint e a especificação OpenAPI usada pelas páginas de webhook. O que ela confirmou ou mudou:

- **Nascimento do aluno (D-PD-25):** `aluno.data_nascimento` em `GET /matriculas`, `format: date` (ex.: `2010-05-15`). Já era o primeiro nome aceito pela minimização. Nos webhooks o campo se chama `data_nascimento_aluno`, mas o Portal não usa webhook para isso.
- **Nome da disciplina:** `contrato_atual.disciplinas[].nome` vem na própria matrícula. A planilha do mapeamento (G-03) passa a usá-lo e só consulta aulas para disciplinas sem nome. Isso reduz as chamadas da carga, que dividem o limite com o uso administrativo da escola. O nome não é gravado com a matrícula.
- **Finalização:** `finalizacao.{data_ultima_aula, motivo, observacoes}`, com `data_ultima_aula` no exemplo como instante Unix em texto (`"1735689600"`). O código já aceita os dois formatos. O exemplo de `motivo` é texto livre (`"Desistência"`): fora de "interrompida" ou "concluída" ele fica nulo, e o motivo vale pela releitura (`motivo_inativa`).
- **Curso e módulo nos webhooks:** `MatriculaWebhook` traz `curso_id`, `nome_curso` e `nome_modulo` (sem `modulo_id`). `GET /matriculas` continua sem eles (E-04). O Portal não os usa: o adendo permite a origem, mas nenhum documento diz para que servem no Portal.
- **Webhooks sem rota no Portal:** lead, aula experimental e contrato. `aula_cancelada` (`aula.{id, data_hora, motivo, status_reposicao}`, sem matrícula nem pessoa) ganhou rota em 20/12/2026 (BC-D-04, ver abaixo).
- **Autenticidade dos webhooks (E-01):** a especificação não declara segurança, assinatura nem cabeçalho nos webhooks. Segue a URL secreta por evento.
- **`Authorization: Bearer` (E-05):** `/aulas` e `/aula` ainda declaram `bearerAuth`, sem esquema definido. Segue o cabeçalho `token`.
- **Endpoints fora do conector, por regra:** escrita (`POST`/`PATCH` em leads, aula experimental, cancelar e reagendar aula, anotação de aula, presença de aluno e de professor) e leitura de dados não mapeados no adendo (`/faturas`, `/pessoas/buscar`, `/leads`, `/crm/*`, `/salas`, `/usuarios`). Eles mostram o alcance do token único (risco C-03): qualquer vazamento da credencial permite escrever no Emusys.

## Decisões de implementação (técnicas, da AXION)

- **Transporte:** não define método nem corpo, então não há como fazer escrita por ele. Também não segue redirecionamento, para a credencial não ir para outro endereço.
- **Registro técnico dos eventos:** a chave é o `id` do evento (com escola e tipo) ou, sem ele, o hash do corpo. Guarda o tipo, a situação e o efeito minimizado, **sem payload**. Observações, motivos e descrições em texto livre são descartados.
- **Webhook é gatilho, não verdade:**
  - marca a matrícula (pelo id do Emusys) para releitura;
  - o único dado gravado direto é a **data efetiva de encerramento**, que só existe no webhook de finalização;
  - titularidade nunca muda;
  - o webhook não traz a pessoa: na releitura, matrícula marcada de pessoa sem vínculo gera a divergência `evento_sem_vinculo` (com `idPessoa` e `idMatricula`), nunca um cadastro automático;
  - depois da resposta, a rota sincroniza a pessoa do evento (BC-D-04, ver "Substituição pontual e sincronia a cada mudança"); antes disso (até 19/12/2026) relia o Emusys inteiro se houvesse matrícula marcada e nenhuma execução nos últimos 10 minutos.
- **Matrícula gravada (EN-03):** uma linha por matrícula do Emusys, com dados só para pessoas com vínculo. Guarda disciplinas (id, tipo e professor como indício), contagem de contratos, motivo de encerramento e data **prevista**. **Não grava** o nome do aluno nem o nome ou os contatos do responsável, porque a análise jurídica C-02 está pendente.
- **Vínculo ausente no Emusys:** vira `sem_correspondente`, e o histórico do Portal é preservado.
- **Divergências:** só identificadores. São idempotentes por chave, e repetir a conciliação não duplica. A conferência pela C-10 (mudar para "conferida") fica para a ligação da tela.
- **Configuração:** vínculo, mapeamento e ligação de Jornada exigem decisor com Direção vigente, chave de operação e auditoria na categoria A. O mapeamento é versionado (a versão anterior é encerrada, não sobrescrita). A ligação da Jornada avança a versão dela.
- **Execuções:** registradas em `execucao_conector` e auditadas sem ator humano e sem conteúdo pessoal (EN-32).
- **Data e hora:** sempre do servidor do banco.

## Teste de contrato refinado (02/12/2026)

O teste "nenhum outro módulo de `src` importa o conector" era da fase de protótipo, quando não havia rota. O INT-01 exige receber webhooks e mostrar divergências na C-10. **Com autorização do responsável pelo projeto**, o teste passou a aceitar uma lista fechada de entradas:

- as 2 rotas, importando só as fachadas `webhook-http` e `divergencias`;
- o cliente da API e a ativação continuam proibidos fora da pasta.

A prova está feita: um arquivo fora da lista que importava o cliente foi recusado pelo teste.

### Sincronização sob demanda (20/12/2026)

A pedido do responsável pelo projeto (bateria de correções, item BC-D-01), a
Direção e a Coordenação podem disparar a mesma reconciliação do cron pela rota
`/api/integracao/emusys/sincronizar/`, que entra no conector só pela fachada
`sincronizar-manual.ts` (incluída em `ENTRADAS_PERMITIDAS`). Somente leitura do
Emusys; nunca duas execuções ao mesmo tempo; a sincronização automática ao abrir
a D-01/C-01 só roda se a última tiver mais de 15 minutos. Sem ativação, responde
"inativa".

### Substituição pontual e sincronia a cada mudança (20/12/2026)

Decisão da Direção de 20/12/2026 (`docs/DECISAO-DADOS-REAIS-PRODUCAO.md`, "Complemento: titularidade a partir do Emusys"); itens BC-C-05 e BC-D-04. O Emusys continua **somente leitura**.

- **Substituição pontual (`substituicoes.ts`).** Depois de gravar a agenda, cada aula não cancelada é comparada com o **titular do Portal vigente na data da aula**. Se o professor da aula (traduzido pelo vínculo de integração) é outro e o professor da disciplina na matrícula ainda é o titular, o Portal registra a substituição (início = fim = data da aula, origem `emusys`, chave `emusys-sub:<idAula>:<idProfessor>`; o professor entra na chave para que a troca do substituto na mesma aula gere novo registro depois de desfeito o anterior). Se o professor do contrato também mudou, é a troca definitiva do BC-D-02, não substituição.
- **Não registra:** turma ou ensaio com mais de um professor; professor da aula sem vínculo no Portal; dia já coberto por substituição registrada à mão (nunca duplicada nem desfeita). Esses casos seguem como divergência na C-10.
- **Desfazer.** Releitura com a aula cancelada, dada pelo titular ou por outro professor desfaz a substituição de origem Emusys. O período **não é apagado**: muda para o tipo `substituicao_cancelada` (data, hora e autor), a versão da Jornada sobe e a auditoria registra a origem. O acesso do substituto acaba porque toda consulta de acesso filtra por `titular` ou `substituicao`. A Coordenação (ou a Direção) também desfaz, pela C-14, em `POST /api/coordenacao/transicoes/<id>/cancelar/`; só vale para origem `emusys`. Uma substituição desfeita pela Coordenação não é recriada pela sincronização seguinte (mesma chave).
- **Autoria.** Direção vigente (a conta que disparou, se for Direção; senão a primeira ativa); sem Direção, nada é feito. A auditoria leva `origem: "emusys"`.
- **Sincronia por webhook (`sincronia-pessoa.ts`).** Cada webhook de matrícula, depois de responder 200 (`after` do Next), sincroniza **só aquela pessoa**: relê as matrículas (o `GET /matriculas` não tem filtro por pessoa, então é a leitura paginada de sempre), cria o cadastro e aplica a troca de professor (BC-D-02) só dessa pessoa, relê as aulas só dela e reconhece substituições. Não cria linha em `execucao_conector`, para não adiar a sincronização da escola.
- **`aula_cancelada`.** Entra pela mesma rota dinâmica (`/api/integracao/emusys/aula_cancelada/`). O evento não traz pessoa: localiza-se a `ocorrencia_aula` gravada pelo id da aula e relê-se a agenda dessa pessoa. Aula desconhecida: o evento fica registrado e nada mais acontece.
- **Trava única (`trava.ts`).** Webhook, botão, abertura de tela e execução agendada usam a mesma trava de sessão do banco. O webhook espera até 2 minutos; se não obtiver, desiste e a matrícula continua marcada para releitura.
- **Execução agendada com `CRON_SECRET`.** Segura para chamar com frequência (por exemplo de 15 em 15 minutos): usa a trava e, se outra execução começou nos últimos 10 minutos, responde 200 `recente` sem reler o Emusys. Sem segredo, a regra é a de sempre (uma a cada 20 horas, 429). A frequência em `vercel.json` depende do plano da Vercel e não foi alterada.

### Webhooks a cadastrar no Emusys

Para o administrador do Emusys. Cadastrar **um webhook por evento**, método `POST`, com a barra final, sobre o domínio de produção do Portal. Sem URL secreta e sem assinatura (decisão de 02/12/2026): o corpo nunca é tomado como verdade, só dispara a releitura.

| Evento do Emusys | Caminho no Portal |
| --- | --- |
| `matricula_nova` | `/api/integracao/emusys/matricula_nova/` |
| `matricula_alterada` | `/api/integracao/emusys/matricula_alterada/` |
| `matricula_finalizacao` | `/api/integracao/emusys/matricula_finalizacao/` |
| `matricula_renovacao` | `/api/integracao/emusys/matricula_renovacao/` |
| `matricula_trancamento` | `/api/integracao/emusys/matricula_trancamento/` |
| `matricula_excluida` | `/api/integracao/emusys/matricula_excluida/` |
| `matricula_aviso_previo_adicionado` | `/api/integracao/emusys/matricula_aviso_previo_adicionado/` |
| `matricula_aviso_previo_editado` | `/api/integracao/emusys/matricula_aviso_previo_editado/` |
| `matricula_aviso_previo_removido` | `/api/integracao/emusys/matricula_aviso_previo_removido/` |
| `aula_cancelada` | `/api/integracao/emusys/aula_cancelada/` |

Os de lead, aula experimental e contrato não são cadastrados. Mudança de professor da aula (substituição) **não tem webhook** no Emusys: chega pela leitura da agenda (cron e botão) e pelos webhooks acima, para a pessoa envolvida.

## Itens a conferir antes de qualquer uso real

1. ~~Nomes de campos marcados com `CONFERIR`~~: conferidos e corrigidos em 02/12/2026 (ver "Formato real da API").
2. Pendências do fornecedor E-01 a E-05 e obrigação jurídica C-03.
3. Ato G-03: autorizar a configuração inicial do mapeamento e a carga inicial.
4. Agendamento da conciliação: Vercel Cron diário (`vercel.json`; com `CRON_SECRET`, se configurado), além da releitura disparada por webhook. Também pode ser executada pelo comando.
5. Ligar a C-10 à rota de divergências (tela aprovada; regressão visual).
6. **Webhooks sem URL secreta (decisão da Direção, 02/12/2026).** Na ativação em produção, a gestão técnica cadastra no painel do Emusys (Administração → Funcionalidades do sistema → API → Configurar Webhooks) um webhook ativo por evento, com barra final: `https://<domínio>/api/integracao/emusys/<tipo>/`, com `<tipo>` em cada um dos 9 eventos de matrícula.

   **Mudança de endereço (06/12/2026):** o Portal saiu de `/nova`. Webhooks já cadastrados com `/nova/api/integracao/emusys/<tipo>/` continuam funcionando, porque `/nova/api/...` é reescrito para `/api/...` sem redirecionar (`next.config.ts`). Na próxima revisão do painel do Emusys, recadastrar sem `/nova`; depois disso, a reescrita pode ser retirada.

   **Riscos aceitos pela Direção** (a URL é pública e o Emusys não assina os eventos):
   - qualquer pessoa pode enviar um evento falso. O efeito é limitado: a matrícula é marcada para releitura e os dados vêm da consulta ao Emusys, sem cadastro automático e sem mudança de titularidade;
   - a data de encerramento informada num evento de finalização é guardada como veio (`data_efetiva_encerramento`) e não é conferida pela consulta (a leitura só traz a data prevista do contrato). Quem for usar esse campo deve tratá-lo como informado pelo webhook;
   - eventos falsos em volume ocupam o registro técnico e disparam releituras, limitadas a uma a cada 10 minutos;
   - sem `CRON_SECRET`, a rota de reconciliação é pública e roda no máximo uma vez a cada 20 horas.

   Mitigação recomendada: configurar `LARMONIA_EMUSYS_ESCOLA_ID`.

   Se o Emusys passar a oferecer assinatura (resposta a E-01), o código deve ser ajustado para conferi-la.
