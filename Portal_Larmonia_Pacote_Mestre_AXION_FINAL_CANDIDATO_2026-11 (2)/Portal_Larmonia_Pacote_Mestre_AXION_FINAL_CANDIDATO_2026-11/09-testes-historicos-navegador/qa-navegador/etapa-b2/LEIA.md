# Testes específicos da Etapa B2

Arquivos novos. Nenhum roteiro existente foi alterado.

| Roteiro | Bloco | Resultado no marco `etapa-b2-b21-2026-11-12` |
| --- | --- | --- |
| `qa_b2_1.py` | B2.1 · Fundamentos (equivalência dos gravadores, identificadores, concorrência) | 54/54 |

**Uso:** o roteiro compara dois builds servidos, a referência `95e2d34` e o B2.1. A partir desta pasta:

```bash
python3 qa_b2_1.py http://localhost:4320/nova http://localhost:4180/nova
```

- A referência pode ser gerada com `git worktree add ../ref 95e2d34` (ou `git archive 95e2d34`), seguido de `npm ci` e `npm run build`.
- Sementes usadas: `../qa-state-c11.json` e `../qa-state-p13.json`. Nenhuma semente é regravada.
- O teste de domínio do B2.1 está no repositório: `codigo/tests/orientation-writers.test.ts`, executado por `npm test`.

## B2.3 (13/11/2026)

| Roteiro | Uso | Esperado |
| --- | --- | --- |
| `qa_b2_3.py` | `python3 qa_b2_3.py http://localhost:4180/nova` | 61/61 |
| `a11y_b2_3.py` | `python3 a11y_b2_3.py http://localhost:4180/nova <caminho/axe.min.js>` (semente `../qa-state-b23.json`) | 103/103 |
| `qa_dn03_singular.py` | `python3 qa_dn03_singular.py http://localhost:4180/nova` | 96/96 |

Os roteiros anteriores trazem os ajustes autorizados no B2.3: escolha da finalidade (DN-01), rótulo da DV-04, origem das orientações gerais (DN-02, `qa_d04`) e passo condicional da DN-03 (`qa_d01`). Diff em `etapa-b2/ajustes-testes-b2-3/`.

## B2.4 (13/11/2026)

| Roteiro | Uso | Esperado |
| --- | --- | --- |
| `qa_b2_4.py` | `python3 qa_b2_4.py http://localhost:4180/nova [estado-final.json]` (semente `../qa-state-b23.json` e dois pedidos históricos de demonstração acrescentados em memória) | 69/69 |
| `a11y_b2_4.py` | `python3 a11y_b2_4.py http://localhost:4180/nova <caminho/axe.min.js>` (sementes `../qa-state-b23.json` e `../qa-state-b24.json`) | 53/53 |

`../qa-state-b24.json` é o estado final gerado pelo `qa_b2_4.py` (dados fictícios). Nenhum roteiro anterior foi alterado no B2.4.

## B2.5 (13/11/2026)

| Roteiro | Uso | Esperado |
| --- | --- | --- |
| `qa_b2_5.py` | `python3 qa_b2_5.py http://localhost:4180/nova [estado-final.json]` (semente `../qa-state-b24.json`) | 48/48 |
| `a11y_b2_5.py` | `python3 a11y_b2_5.py http://localhost:4180/nova <caminho/axe.min.js>` (sementes `../qa-state-b24.json` e `../qa-state-b25.json`) | 51/51 |

`../qa-state-b25.json` é o estado final gerado pelo `qa_b2_5.py` (dados fictícios). Nenhum roteiro anterior foi alterado no B2.5.

## B2.5.1 (14/11/2026)

| Roteiro | Uso | Esperado |
| --- | --- | --- |
| `qa_b2_5_1.py` | `python3 qa_b2_5_1.py http://localhost:4180/nova [estado-final.json]` (semente `../qa-state-b25.json`) | 50/50 |
| `a11y_b2_5_1.py` | `python3 a11y_b2_5_1.py http://localhost:4180/nova <caminho/axe.min.js>` (semente `../qa-state-b251.json`) | 49/49 |
| `qa_b2_5.py` | Cenário 28 adequado pela DB25-05 (diff em `etapa-b2/ajustes-testes-b2-5-1/`) | 49/49 |

`../qa-state-b251.json` é o estado final gerado pelo `qa_b2_5_1.py` (dados fictícios). Fora o cenário 28 do `qa_b2_5.py`, autorizado pela DB25-05, nenhum roteiro anterior foi alterado.
