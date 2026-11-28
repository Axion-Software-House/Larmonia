# QA de navegador (Playwright) — conjunto P

Estes scripts são opcionais e não fazem parte do `npm test`. Eles verificam os fluxos reais no navegador.

## Preparação

```bash
pip install playwright && python3 -m playwright install chromium
cd codigo && npm ci && npm run build && cd ..
python3 -m http.server 4180 -d codigo/dist &     # Portal em http://localhost:4180/nova
cd qa-navegador
mkdir -p shots4 shots5 shots6                   # alguns scripts salvam capturas aqui
```

## Rodar

Rode estes scripts a partir desta pasta (as sementes `qa-state-*.json` são lidas com caminho relativo):

```bash
python3 qa_p04_06.py
python3 qa_p07_09.py
python3 qa_p10_12.py
python3 qa_p13_15.py
python3 qa_p16_19.py
python3 qa_base_c.py
python3 qa_base_c_final.py
python3 qa_c01.py
python3 mk_c02_seed.py   # gera qa-state-c02.json com prazos relativos à data atual
python3 qa_c02_c03.py
python3 mk_stitch_seed.py && python3 mk_c04_c05_seed.py   # gera qa-state-c04-c05.json
python3 qa_c04_c05.py
python3 mk_c06_c07_seed.py   # gera qa-state-c06-c07.json
python3 qa_c06_c07.py
python3 mk_c06_c07_seed.py && python3 qa_refino_c06_c07.py   # refinamento e evidências de permissão (linhas EVID)
python3 mk_c08_seed.py   # gera qa-state-c08.json a partir de qa-state-c06-c07.json
python3 qa_c08.py
python3 mk_c09_seed.py   # gera qa-state-c09.json a partir de qa-state-c08.json
python3 qa_c09.py
python3 mk_c10_seed.py   # gera qa-state-c10.json a partir de qa-state-c09.json
python3 qa_c10.py
python3 mk_c11_seed.py   # gera qa-state-c11.json a partir de qa-state-c10.json
python3 qa_c11.py
python3 mk_c12_seed.py   # gera qa-state-c12.json a partir de qa-state-c11.json
python3 qa_c12.py
python3 mk_c13_seed.py   # gera qa-state-c13.json a partir de qa-state-c12.json
python3 qa_c13.py
python3 mk_c14_seed.py   # gera qa-state-c14.json a partir de qa-state-c13.json
python3 qa_c14.py
```

Capturas da C-11: `python3 mk_c11_seed.py` e depois `python3 shot_c11.py <url> <saida.png> <largura>`.

Capturas da C-10: `python3 mk_c10_seed.py` e depois `python3 shot_c10.py <url> <saida.png> <largura>`.

Capturas da C-09: `python3 mk_c09_seed.py` e depois `python3 shot_c09.py <url> <saida.png> <largura>`.

Capturas da C-08: `python3 mk_c08_seed.py` e depois `python3 shot_c08.py <url> <saida.png> <largura>`.

Capturas da C-06/C-07: `python3 mk_c06_c07_seed.py` e depois `python3 shot_c67.py <url> <saida.png> <largura>`.

Capturas com os dados demonstrativos do Stitch: `python3 mk_stitch_seed.py` e depois `python3 shot_stitch.py <url> <saida.png> <largura>`.

`regress.py` compara capturas da base (porta 4182) com a versão atual (porta 4180): `python3 regress.py C-01,C-02,C-03`.

## Resultados em 27/09/2026 (HEAD e376345)

| Script | Resultado |
|---|---|
| `qa_c14.py` | 73/73 (C-14: fila, situações pelas datas, substituição, troca definitiva, resumo antes de confirmar, validações, pendências sem perda ou duplicação, autoria, titularidade em C-04, C-05, P-02, P-10, acesso extraordinário só consultado, homônimos, T1 a T12, 1280 e 390 px) · 05/11/2026, commit 966507d |
| `qa_c13.py` | 87/87 (C-13: Encontros e Sessões com cadastros e históricos próprios, ofertas, condição de acesso, vagas, indicações sem oferta, homônimos, composição sem nível de grupo, presença, realização, cancelamento, P-07, C-09, separação da C-12, E1 a E10, 1280 e 390 px) · 05/11/2026, commit 7773ad0 |
| `qa_c12.py` | 101/101 (verificação final: edição da apresentação, confirmação por edição, leitura inicial Não avaliado, V1 a V8) · 05/11/2026, commit 06c41cf. Entrega inicial: 91/91 (C-12: edição, cinco leituras, filtros, homônimos, repertório por Jornada, limite de 3 minutos, formação, acompanhamento necessário, decisão, confirmação, realização única, histórico, edições independentes, P-07, C-05, C-09, C-13, exportação, 11 testes explícitos T1 a T11, 1280 e 390 px) · 05/11/2026, commit 5c6a4cd |
| `qa_c11.py` | 77/77 (C-11: filtros, homônimos, Jornada, barreira, plano, manter, ajustar, encerrar, reabrir, histórico, autoria, visibilidade restrita em P-01/P-03/P-06/P-11/P-12/P-13, C-05, C-08, C-14, Direção, 1280 e 390 px) · 04/11/2026, commit 1653497 |
| `qa_c10.py` | 77/77 (C-10: filtros, homônimos, origem, comparação somente leitura, encaminhamento, retorno A-01, conferência, encerramento, reabertura, histórico, P-14, C-04, C-05, C-14, T-01, 1280 e 390 px) · 04/11/2026, commit 60b3ac3 |
| `qa_c09.py` | 73/73 (C-09: filtros, homônimos, Momento Atual, situações, aprovação, aguardando vaga, não indicada, confirmação, cancelamento, realização, P-07, C-12, C-13, Direção, 1280 e 390 px) · 04/11/2026, commit 763bc38 |
| `qa_c08.py` | 103/103 (C-08: filtros, MISA, Base, Formação, duas dimensões, Não aplicável, validação, devolução, autoria, histórico, P-08, P-11, C-06, homônimos, 1280 e 390 px) · 04/11/2026, commit e98944f |
| `qa_refino_c06_c07.py` | 69/69 (seções recolhíveis da C-06 e da C-07 mobile, conteúdo preservado, evidências de permissão) · 04/11/2026, commit c0603f5 |
| `qa_c06_c07.py` | 56/56 (C-06, C-07, ciclo → tarefa → P-09 → revisão → devolução → nova versão → aprovação → entrega, falha, histórico, Direção, 1280 e 390 px) · 03/11/2026, commit 32e8cfc |
| `qa_c04_c05.py` | 84/84 (C-04, C-05, P-02 carteira, titular, Momento Atual, registros de teste, 390 px) · 03/11/2026, commit a853e09 |
| `qa_c02_c03.py` | 66/66 (C-02, C-03, fluxo, orientação × justificativa, 390 px, seções recolhidas, botão compacto) · 03/11/2026, commit badc646 |
| `qa_c01.py` | 66/66 |
| `qa_base_c_final.py` | 35/35 (C-03 A–J, C-05/C-08 A–F, C-12/P-07 etapas 1–8) |
| `qa_base_c.py` | 19/19 (testes A–K da base C, rodada 1) |
| `qa_p16_19.py` | 57/57 |
| `qa_p13_15.py` | 53/53 |
| `qa_p10_12.py` | 31/31 |
| `qa_p07_09.py` | 33/33 |
| `qa_p04_06.py` | 23/24 |

A falha em `qa_p04_06.py` é conhecida e vem do próprio teste: o texto "Correção · versão 2" aparece em maiúsculas por CSS, e o script compara em minúsculas.

As sementes `qa-state-*.json` são estados de sessão de demonstração, com dados fictícios.

- `qa_aud23.py` (Correção 1, 07/11/2026): confere a ausência da exportação integral da sessão na faixa "Versão de teste" em 22 rotas, a 1280 e 390 px. Saída em `aud23-saida/`.
- `qa_titularidade.py` (Correção 2, 07/11/2026): titularidade única (AUD-01 a AUD-03) em P-01, P-02, P-03, P-11, P-12, P-18, P-19, C-04, C-05 e C-14, em 9 cenários fictícios montados sobre a base, a 1280 e 390 px. Saída em `titularidade-saida/`.
- `qa_c11.py`, `qa_c08.py`, `qa_p10_12.py` e `qa_p13_15.py` revistos na Correção 2 (AUD-18): ver `codigo/docs/CORRECAO-AUD-01-02-03-TITULARIDADE.md` §9.
- `qa_temporal.py` (Correção 3, 07/11/2026): referência temporal única (AUD-04, AUD-05), com o relógio do navegador em 31/12/2026, a 1280 e 390 px. Saída em `temporal-saida/`.
- Correção 3: `qa-state-c02.json` é fixa (prazos relativos a 14/09/2026); `mk_c02_seed.py` e `mk_stitch_seed.py` têm data fixa; `qa_c02_c03`, `qa_c06_c07`, `qa_c08`, `qa_c09` e `qa_c13` revistos (ver `codigo/docs/CORRECAO-AUD-04-05-REFERENCIA-TEMPORAL.md` §6).
- `qa_identidade.py` (Correção 4, 09/11/2026): identidade por identificador explícito (AUD-06) na P-13 de todas as Jornadas da carteira, C-05 por pessoa e C-14, a 1280 e 390 px. Saída em `identidade-saida/`.

## B2.8 · auditoria final (15/11/2026)

- `etapa-b2/qa_b2_8.py <url> <axe.min.js> [saida]`: cenários 1 a 40 da auditoria final (fluxos integrados A, B e C, troca de titular, Núcleo Singular, restritos, P-13, D-04, registros antigos, responsividade, teclado e axe). Semente: `qa-state-b27.json`. Resultado em 15/11/2026: 52/52.
- `auditoria-b2-8/analise_qa_p04_06.py`: repete os passos do `qa_p04_06.py` até a verificação histórica e registra texto do DOM, texto exibido e `text-transform`. Não altera o teste.
- `auditoria-b2-8/auditoria_qa_b2_1.py`: executa os fluxos do `qa_b2_1.py` na referência `95e2d34` e no estado atual e lista cada diferença. Não altera o teste.
- `auditoria-b2-8/capturas_pontos_b2_8.py`: capturas da P-13, P-03, C-11, D-04, P-06, P-12, C-03 e D-02 a partir do estado final do `qa_b2_8`.
- Nenhum roteiro existente e nenhuma semente foram alterados no B2.8.
