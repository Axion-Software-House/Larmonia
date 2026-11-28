# Acompanhamento dos achados · Auditoria Integrada P + C

Auditoria de 07/11/2026 sobre o commit `966507d` (tag `stitch-c14-2026-11-05`). Os relatórios completos ficam fora do repositório (`AUDITORIA_INTEGRADA_P_C_*.md` e o pacote de evidências). Este arquivo registra só a situação de cada achado. Nenhum achado é apagado: os tratados ficam marcados.

Situações: **Aberto** · **Corrigido no protótipo** (corrigido no front-end e comprovado por teste, sem garantia de backend) · **Aprovado** (depois da avaliação institucional).

| Id | Título | Prior. | Situação | Referência |
| --- | --- | --- | --- | --- |
| AUD-01 | Pendências, aulas e orientações do professor ignoram a titularidade | P1 | **Aprovado** (Correção 2) | `docs/CORRECAO-AUD-01-02-03-TITULARIDADE.md`; tag `correcao-titularidade-2026-11-07` |
| AUD-02 | P-19 calcula a titularidade por regra própria | P1 | **Aprovado** (Correção 2) | Idem |
| AUD-03 | P-03 mostra professor fixo | P1 | **Aprovado** (Correção 2) | Idem |
| AUD-04 | Pendência do Momento Atual depende do dia da Agenda | P1 | **Aprovado** (Correção 3) | `docs/CORRECAO-AUD-04-05-REFERENCIA-TEMPORAL.md`; tag `correcao-temporal-2026-11-07` |
| AUD-05 | Data de referência misturada entre telas | P1 | **Aprovado** (Correção 3; decisão: 14/09/2026) | Idem |
| AUD-06 | P-13 agrupa jornadas pelo nome | P1 | **Aprovado** (Correção 4; identificador explícito `personKey`; identificador administrativo depende do Emusys) | `docs/CORRECAO-AUD-06-17-IDENTIDADE-DOCUMENTACAO.md`; tag `correcao-identidade-2026-11-09` |
| AUD-07 | Telas P abrem Jornadas de outro titular pelo endereço | P2 | Aberto | |
| AUD-08 | Público do mural pelo cadastro | P2 | Aberto | |
| AUD-09 | C-04 com desenvolvimento docente fixo | P3 | Aberto | |
| AUD-10 | Campo único de orientação e justificativa | P2 | Aberto (decisão institucional) | |
| AUD-11 | Nomenclatura de núcleos | P2 | Aberto (decisão institucional) | |
| AUD-12 | Nomes dos níveis | P2 | Aberto (decisão institucional) | |
| AUD-13 | Contraste e ARIA | P3 | Aberto | |
| AUD-14 | Jornada completa da C-05 com visual anterior; faixa de teste | P3 | Aberto | |
| AUD-15 | Restrições só na interface; sessão em texto puro | P2 | Aberto (backend) | |
| AUD-16 | Sementes com datas relativas à data real | P3 | Aberto. Na Correção 3, `mk_c02_seed.py` e `mk_stitch_seed.py` passaram a ter data fixa, e o QA não regrava mais a semente C-02 (ajuste necessário à AUD-05). O achado não foi marcado como resolvido. | `docs/CORRECAO-AUD-04-05-REFERENCIA-TEMPORAL.md` §6 |
| AUD-17 | Pendências consolidadas desatualizadas | P2 | **Aprovado** (Correção 4; `docs/PENDENCIAS_CONSOLIDADAS.md` versionado e anotado; itens 1.1, 1.2, 1.3, 2.1, 3.2, 5.3, 5.4 e 5.8) | Idem |
| AUD-18 | Testes que confirmam AUD-01 e AUD-03 | P2 | **Aprovado** (Correção 2: `qa_c11`, `qa_c08`, `qa_p10_12`, `qa_p13_15`). Conferência final na Correção 4 (09/11/2026): aprovados e coerentes com as regras atuais | `docs/CORRECAO-AUD-01-02-03-TITULARIDADE.md` §9; `docs/CORRECAO-AUD-06-17-IDENTIDADE-DOCUMENTACAO.md` §12 |
| AUD-19 | Documento de contrato citado e ausente | P3 | Aberto | |
| AUD-20 | Professor identificado só pelo nome | P3 | Aberto (decisão e backend) | |
| AUD-21 | Edição do Recital fixa em 2026 | P3 | Aberto | |
| AUD-22 | Autoria padrão com nome fixo | P3 | **Parcialmente tratado** (10/11/2026, D-04): fallbacks corrigidos em P-03 (indicação e orientações), chamados de suporte, C-02/C-03, C-08 (mapa), evento de decisão de experiência (C-09/C-12) e D-02 a D-04. Continua aberto: C-08 Evolução, C-07 e C-01 ainda exibem o titular atual como autor; registros antigos gravados com autoria errada não foram reescritos | `docs/INCORPORACAO-STITCH-D04.md` §5; tag `stitch-d04-2026-11-10` |
| AUD-23 | Exportação integral da sessão com restritos | P1 | **Aprovado** (Correção 1) | `docs/CORRECAO-AUD-23-EXPORTACAO.md`; tag `correcao-aud23-2026-11-07` |

Observação sobre AUD-06: a P-13 relaciona Jornadas só pelo identificador explícito (`otherJourneys`/`personKey`, a mesma regra da C-14 e da C-05); sem `personRef`, cada Jornada fica sozinha. A identificação administrativa real depende do Emusys.

Observação sobre AUD-04 e AUD-05: a data de referência operacional é única (`referenceDate()` em `domain/records.ts`, 14/09/2026 na demonstração); o dia consultado na Agenda é só navegação; carimbos de registro continuam com a data e a hora reais.

Observação sobre AUD-01 a AUD-03: a titularidade das telas P segue a regra única da C-14; o acesso a Jornadas de outro titular pelo endereço continua aberto (AUD-07) e depende do backend.

Observação sobre o AUD-23: a interface não oferece mais a exportação integral. Os dados da sessão continuam sem proteção no navegador; a confidencialidade depende do backend (AUD-15).

Observação sobre AUD-06 e AUD-17 (atualizada em 10/11/2026): aprovados institucionalmente depois da Correção 4.

Observação sobre o AUD-22 (10/11/2026): regra aplicada nos pontos tratados: autoria ausente aparece como "Autoria não informada" e nunca recebe o nome de uma pessoa, do titular atual ou de quem consulta. Na P-03, a origem ("Coordenação") fica separada da autoria. Os nomes de demonstração gravados pelo perfil que age (professora de demonstração no perfil Professor, Direção demonstrativa) continuam, porque são a identidade atuante no momento da gravação, sem autenticação (AUD-15).
