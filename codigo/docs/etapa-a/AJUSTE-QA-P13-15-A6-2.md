# Etapa A · Adequação do teste qa_p13_15 à A6.2

Data: 11/11/2026. Autorização: complementar da Direção, alternativa 1 (ajuste pontual do localizador).

## Onde fica o teste

Os roteiros de QA de navegador ficam fora da árvore Git, na pasta `qa-navegador/` dos pacotes. Este commit registra no histórico:

- o ajuste exato, em `qa_p13_15-ajuste-a6-2.diff`;
- a justificativa e os resultados.

O roteiro ajustado é entregue no pacote. O original fica preservado em `etapa-a/evidencias/ajuste-qa-p13-15/qa_p13_15.py.original`.

| Arquivo | SHA-256 |
| --- | --- |
| Original | `26a7926bb4c2799191fb293eb3458786c1fe70f232ed3b594e08ea689f2caee8` |
| Ajustado | `0cfbc17f6fbc8f9d25337a2605ded9b37f84134cddf938ce9e9a1907fb784b58` |

## Causa da falha

- O roteiro localizava a orientação na P-13 pelo texto "Orientação da Coordenação".
- Pela A6.2, uma orientação sem origem registrada recebe o rótulo neutro "Orientação".
- As orientações da semente `qa-state-p13.json` não têm origem.
- Com a A6 aplicada, o localizador deixa de encontrar o evento, e o roteiro é interrompido em "AUD-01 P-13 substituta". As verificações seguintes não chegam a ser executadas.

## Trecho original (duas ocorrências)

```python
ori=pg.locator(".lp-tl-event", has_text="Orientação da Coordenação").first
```

## Verificações que dependem do localizador

1. "AUD-01 P-13 substituta: orientação consultável, sem atalho para a P-12": o evento existe, não tem atalho para a P-12 e tem atalho para a P-06.
2. Rolagem até o evento e clique no atalho da P-12: "P-13 orientation opens same case in P-12 (reply stays there)".
3. Retorno: "P-13 back restores list position", que mede a posição registrada a partir do evento localizado.

## Novo critério de localização

O evento é localizado pela **natureza**, não pela origem:

- o item da linha do tempo precisa ter `data-type="Apoios"`;
- **e** precisa conter uma etiqueta `.lp-tl-tag` cujo texto completo seja uma etiqueta de orientação: `^Orientação( da (Coordenação|Direção))?$`.

Isso exclui os pedidos de apoio sem orientação ("Pedido de apoio") e os eventos de outros tipos (aulas, Momento Atual, relatórios e outros). Cobre os três casos da A6.2: Direção, Coordenação e registro sem origem.

```python
ORI_TAG=re.compile(r"^Orientação( da (Coordenação|Direção))?$")
ori=pg.locator(".lp-tl-event[data-type='Apoios']").filter(has=pg.locator(".lp-tl-tag", has_text=ORI_TAG)).first
```

## Preservação

- Nenhuma verificação foi removida, acrescentada ou alterada: 55 chamadas `ok(...)` antes e depois.
- Nenhuma expectativa de comportamento mudou.
- A única diferença é o localizador nas duas linhas e a constante `ORI_TAG`, com comentário.

## Resultados antes da A6 (`ebb87bc`)

| Roteiro | Resultado |
| --- | --- |
| Original | 54 / 54 |
| Ajustado | 54 / 54, com as mesmas verificações e os mesmos resultados, linha a linha |
| Sonda de identificação (`sonda_localizador_p13.py`) | Nos dois cenários do roteiro (professora substituta e titular), o localizador original e o ajustado encontram **o mesmo evento**: etiqueta "Orientação da Coordenação", título "Adaptação da condução ou cuidado específico…", data 12/09/2026 |

Os resultados com a A6 aplicada estão em `ETAPA_A_A6_RELATORIO.md`, no pacote.
