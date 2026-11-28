# Incorporação Stitch · D-04 Auditoria Institucional e tratamento localizado do AUD-22

Data: 10/11/2026. Base funcional: commit `11bf8a4` (tag `stitch-d03-2026-11-10`). Referência visual: `Telas/D-04` do pacote `Portal_Larmonia_Direcao_Pacote_Visual_Final_D01_D04_2026-11-10.zip`. Os `screen.png` foram exportados em 1018 × 1600 (desktop) e 273 × 1600 (mobile); por isso o `code.html` foi renderizado localmente a 1280 e 390 px.

Autorização: Fase 1 (diagnóstico) aprovada; Fase 2 autorizada com as decisões E1 e E2 na proposta padrão e os pontos 1 a 7 e 9 do AUD-22. D-01 a D-03, o shell e D-05 não foram reconstruídos. Não há backend, integração com o Emusys nem publicação.

## 1. Diagnóstico final

A D-04 anterior listava `institutional.audit` (gravações de `saveRecord`) e `state.events`, com colunas "Antes/Depois" em JSON bruto, sem versões agrupadas e sem estado atual.

A D-04 nova lê as mesmas duas fontes existentes, sem uma terceira:

- **A. Registros institucionais versionados:** `institutional[<chave>]` e a cadeia `previous`. Cada versão é uma movimentação, com autor e carimbo originais. `institutional.audit` é a cópia das mesmas gravações; não é listada de novo, para não duplicar.
- **B. Eventos pedagógicos simples:** `state.events`, gravados por `event()`, com título, texto, Jornadas, autor e carimbo, sem versões.

Uma consequência: registros que existiam no estado sem evento em `audit`, como os registros semeados das sementes de QA, passam a aparecer na D-04.

Não são incorporados (decisão E2), e continuam nos módulos de origem:

- histórico interno da C-03;
- trocas e substituições da C-14;
- ciclos e revisões de relatórios;
- validações de nivelamento;
- decisões do Núcleo Singular;
- inconsistências e ofertas.

A D-04 é uma consulta demonstrativa dos registros do protótipo. Não é auditoria institucional autenticada nem imutável.

## 2. Matriz Stitch × domínio (aprovada na Fase 1, como implementada)

| Elemento | Implementação |
| --- | --- |
| Cabeçalho e texto de apoio | "Auditoria Institucional"; "Rastreabilidade das decisões e dos registros que sustentam a continuidade institucional." |
| "Integridade de Registros", "Histórico Seguro", "Rastreamento Ativo", "Auditabilidade Contínua", "Sessão de Governança", "Código do Protocolo" | Omitidos. No lugar, o aviso pedido: "Consulta demonstrativa dos registros disponíveis no Portal. A auditoria institucional efetiva dependerá de autenticação, autorização e registro no servidor." |
| Memória e responsabilidade, princípio institucional | Texto institucional, sem dados, com a frase "Não são instrumento de avaliação individual." |
| Busca | Título, origem, Jornada e autoria |
| Período, Tipo e Área | Intervalo de datas pelos carimbos reais; filtro "Tipo" com os tipos presentes; chips de fonte (Todos, Registros institucionais, Eventos pedagógicos) com contagens reais |
| Lista "Registros auditados (4)" e "#REG" | "N registros nesta consulta", sem a palavra "auditados" e sem protocolo. Cada card tem tipo, data e hora, título e versão, Jornada ou destinatário, autor (ou "Autoria não informada") e "Versão vigente", "Versão anterior" ou "Sem versões". |
| Seleção e detalhe | Sem escolha, o mais recente da seleção fica aberto (padrão do Stitch). Desktop e mobile mostram o mesmo. |
| "Autoria efetiva", origem e data | "Autor registrado", origem legível, data e hora do registro e fonte, com o aviso "Autoria demonstrativa, gravada pelo navegador. Não é autoria autenticada." |
| Ação homologada / conteúdo | "Conteúdo registrado": campos da versão (restritos marcados), texto do evento ou só metadados (seção 6) |
| Registro original e versões, alterações | Campos alterados em relação à versão anterior ("Antes/Depois"), linha de versões com autor e data e "Consultar esta versão". Na versão 1: "Registro original: não há versão anterior." Nos eventos: "o Portal não guarda versões nem alterações deste tipo de registro." |
| Histórico de movimentações | A linha de versões da mesma chave. Sem eventos inventados ("comunicação", "consulta"). |
| Continuidade e próximos passos | D-02: situação do pedido, responsável, próxima revisão e encaminhamento da versão vigente. D-03: situação na data de referência e vigência. Demais: "Nenhum encaminhamento estruturado." |
| "Visualizar contexto na D-03" | "Consultar na tela de origem" para a tela de competência (D-02 com a situação aberta, D-03, D-05, A-01, T, F). Nos eventos com uma Jornada, também a Jornada na C-05. |
| "Exportar relatório (PDF)", "Exportar conferência institucional" | Omitidos (AUD-23) |
| Estados vazios | "Nenhum registro nesta seleção" e "Selecione um registro" |
| "Helena Albuquerque", "Teatro Carlos Gomes", "Homologado", "Caso AUD-22" | Não usados |

## 3. Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/features/institutional/direction-audit.tsx` (novo) | Composição da D-04 |
| `src/styles/d04.css` (novo) | Estilos `.dz-*`; reutiliza as primitivas da D-01 a D-03 sem alterá-las |
| `src/domain/institutional-overview.ts` | `auditEntries`, `auditOrigin`, `recordFields` e `changedFields`, só leitura |
| `src/features/institutional/direction.tsx` | O ramo D-04 chama `DirectionAudit`; removidos o estado e os imports sem uso |
| `src/components/templates/screen-page.tsx`, `src/app/layout.tsx` | Cabeçalho próprio da D-04; import do CSS |
| `src/features/professor/journey.tsx` | AUD-22, pontos 1 e 6 |
| `src/features/institutional/technical-support.tsx` | AUD-22, ponto 2 |
| `src/features/coordenacao/overview.tsx` | AUD-22, ponto 3 (`requester`) |
| `src/features/coordenacao/support-detail.tsx` | Mantém a regra anterior do destinatário da orientação, separada da autoria (ver seção 5) |
| `src/features/coordenacao/levelings-view.tsx` | AUD-22, ponto 4 |
| `src/features/professor/experiences.tsx` | AUD-22, ponto 5 |
| `tools/verify_direction_audit.cjs` (novo) e `package.json` | 40 verificações no `npm test` |
| `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` | AUD-06 e AUD-17 aprovados; AUD-22 parcialmente tratado |
| `qa-navegador/qa_d04.py` (novo) e `executar_qa_completo.sh` | QA da D-04 e do AUD-22 |
| `qa-navegador/qa_d01.py` | A sonda da D-04 passou de "eventos na sessão", texto da tela anterior, para "Auditoria Institucional". Nenhuma outra verificação mudou. |
| `qa-navegador/qa_d03.py` | O cenário 13 procurava a chave bruta "access:<nome>", que a D-04 anterior exibia. Agora confere as linhas das versões da concessão na D-04 e o nome do destinatário; a intenção do cenário não mudou. |

O contrato da D-04 em `verify_native_routes.cjs` (a fundamentação registrada na D-02 é consultável na D-04) continua aprovado sem alteração.

## 4. Histórico e versões

- **Registros institucionais:** versão vigente marcada; versões anteriores consultáveis; alterações campo a campo quando existe versão anterior; autor e carimbo originais.
- **Eventos:** apresentados como estão, sem versão nem comparação.
- **Nada é gravado:** a D-04 não grava, não corrige e não apaga. O QA confere que o estado da sessão fica igual depois da consulta.

## 5. Autoria e AUD-22

**Regra aplicada:** nenhum registro sem autor recebe automaticamente o nome de uma pessoa. Quando falta o autor, aparece "Autoria não informada".

| Ponto | Local | Antes | Depois |
| --- | --- | --- | --- |
| 1 | P-03, indicações (`journey.tsx`) | "Indicação de Prof(a) Marina Alves" | "Indicação de autoria não informada" |
| 2 | P-15, S-11 e T-04, chamados (`technical-support.tsx`) | "Prof(a) Marina Alves" | "Autoria não informada" |
| 3 | C-02 e C-03 (`requester`) | Titular atual, ou "Professor solicitante" | "Autoria não informada" quando o pedido não tem registro do professor. O **destinatário** da orientação na C-03 continua com a regra anterior (quem pediu ou o titular atual), porque é quem recebe, não autoria. |
| 4 | C-08, mapa (`levelings-view.tsx`) | "Docente autor: <titular atual>" | "Docente autor: Autoria não informada" |
| 5 | Evento "Decisão da experiência" (C-09 e C-12) | Gravado como "Prof(a) Marina Alves" | Gravado com a autoria de quem decide ("Coordenação" ou "Priscilla · Direção (demonstração)"). Só para eventos novos; os antigos não foram reescritos. |
| 6 | P-03, orientações | "Coordenação" usado como autor | "Origem: Coordenação · Autoria: Não informada". Autores registrados continuam iguais. |
| 7 | P-10, substituição | "Substituto (você)": substituto registrado ou a identidade atuante | Inalterado (decisão institucional: identidade atuante conhecida no momento) |
| 9 | D-04 | Autor vazio em branco | "Autoria não informada" |

**Autores preservados:** os nomes gravados pelo perfil que age continuam como estão: a professora de demonstração no perfil Professor e a Direção demonstrativa. São a identidade atuante no momento da gravação, sem autenticação (AUD-15). Nenhum registro foi migrado ou reescrito, e a titularidade não mudou.

**Pontos que continuam abertos** (fora da autorização desta etapa):

- C-08 Evolução (`levelings-view.tsx`, `author={teacherOf(...)}`);
- C-07 ("Professor autor", com o titular como reserva);
- C-01 (item de relatório com o titular como reserva);
- eventos antigos de decisão de experiência gravados com a professora como autora.

Por isso o AUD-22 fica **parcialmente tratado** no acompanhamento.

### Diferenças visuais autorizadas do AUD-22 (regressão de pixels em relação a `11bf8a4`)

| Tela | Estado | Diferença |
| --- | --- | --- |
| C-03 (1280 e 390 px) | Base | Linha do autor do pedido: o titular atual dá lugar a "Autoria não informada" (ponto 3) |
| C-08 (1280 e 390 px) | Base | "Docente autor: Autoria não informada" (ponto 4) |
| C-02 (1280 e 390 px) | Semente c14 | "Docente: Autoria não informada" nos pedidos sem registro do professor (ponto 3) |

As demais 92 rotas da base e 96 da c14 ficaram idênticas, inclusive a D-01. D-01, D-03 a 1280 px, D-05, C-01, C-09 e C-14 acessadas pela Direção também ficaram idênticas.

D-02 e D-03 a 390 px têm 39 e 13 pixels com diferença máxima de 2 e 1 níveis RGB, na suavização da borda dos chips. A diferença é imperceptível e se repete a cada novo CSS empacotado; nenhuma regra dessas telas foi alterada.

## 6. Dados restritos

| Conteúdo | Lista | Detalhe |
| --- | --- | --- |
| Fundamentação da D-02 | Não aparece | Aparece, marcada "Restrito à Direção" |
| Justificativa da D-03 | Não aparece | Aparece, marcada "Restrito à Direção" |
| Registros de formação (reflexão, devolutiva, presença e outros; decisão E1) | Tipo, data e autoria registrada | Só metadados: "Conteúdo não exibido na D-04", com o módulo de origem |
| Pedido de recuperação de acesso (contém e-mail) | Metadados | Só metadados |
| Texto dos eventos pedagógicos | Não aparece | Aparece |
| C-03 interno e Núcleo Singular | Não incorporados | Não incorporados |

Não há proteção real por perfil: os dados ficam no `sessionStorage` (AUD-15).

## 7. Navegação

O shell não mudou; só "Auditoria" fica ativo. O link de origem abre a D-02 com a situação e a versão vigente. "Acessar Coordenação" e "Voltar à Direção" continuam funcionando, com a autoria da Direção.

## 8. Segurança

Sem autenticação, autorização no servidor, armazenamento protegido nem auditoria imutável. Sem exportação (AUD-23). A tela não afirma integridade, certificação nem autoria autenticada. Os testes usam só dados fictícios.

## 9. Pendências

- **AUD-22:** pontos restantes (seção 5).
- **Trilha abrangente:** C-03, C-14, ciclos, C-07, C-08 e C-11 dependem de backend e de decisão institucional (E2).
- **AUD-15, AUD-20 e AUD-23:** auditoria imutável e autenticada, identificador de pessoas e exportação com autorização dependem de backend.
- **AUD-13:** os campos de data do Design System não têm contorno de foco detectável (mesmo achado da Agenda e da D-02 e D-03).
- **D-03:** não aceita abrir uma concessão pelo endereço; o link da D-04 abre a D-03 sem seleção.
