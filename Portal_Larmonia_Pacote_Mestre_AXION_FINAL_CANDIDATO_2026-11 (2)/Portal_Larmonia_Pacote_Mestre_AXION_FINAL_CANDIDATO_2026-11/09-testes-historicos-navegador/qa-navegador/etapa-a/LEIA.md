# Testes específicos da Etapa A

São arquivos novos. Dos roteiros existentes do `qa-navegador`, só o `qa_p13_15.py` foi alterado: ajuste pontual do localizador da orientação, autorizado pela Direção (alternativa 1), registrado no commit `7e006ba` e detalhado em `etapa-a/ETAPA_A_A6_RELATORIO.md`. O original está em `etapa-a/evidencias/ajuste-qa-p13-15/`.

| Roteiro | Correção | Antes | Resultado no marco `etapa-a-a4-2026-11-11` |
| --- | --- | --- | --- |
| `qa_a3.py` | A3 (D-01 "aprovadas") | 7/11 em `e099e59` | 11/11 |
| `qa_a2.py` | A2 (situação temporal C-14 × D-03) | 35/45 em `e099e59` | 45/45 |
| `qa_a1.py` | A1 (autoria C-01, C-07, C-08) | 11/25 em `e099e59` | 25/25 |
| `qa_a6.py` | A6.2 (origem das orientações na P-12, P-13, P-06) | 22/41 em `ebb87bc` | 41/41 |
| `qa_a6_complemento.py` | A6.2 (origem gravada pela C-08 e pela C-11) | 3/7 em `ebb87bc` | 7/7 |
| `qa_a4.py` | A4 (títulos, foco, ARIA, lista de definição, contraste) | 11/38 em `991a6e7` | 38/38 |

**Uso,** a partir desta pasta, com o build servido:

```bash
python3 qa_a4.py http://localhost:4180/nova
```

Os roteiros usam `../qa-state-c14.json`, `../qa-state-p13.json` e `../qa-state-c11.json` e criam variações em memória. Nenhuma semente é regravada.
