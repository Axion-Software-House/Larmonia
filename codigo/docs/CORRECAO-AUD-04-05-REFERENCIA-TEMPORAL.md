# Correção 3 · Referência temporal única (AUD-04 e AUD-05)

Data: 07/11/2026. Base: commit `6f320be` (tag `correcao-titularidade-2026-11-07`, Correção 2 aprovada).

Marcos preservados no histórico:

- `21789c1`, tag `correcao-aud23-2026-11-07`: Correção 1;
- `966507d`, tag `stitch-c14-2026-11-05`: consolidação P + C.

Decisão institucional: **data de referência operacional do Portal = 14/09/2026.** É a referência da demonstração e não a data real. Quando houver servidor, a data operacional virá dele.

## 1. Diagnóstico

Havia três "hojes" no Portal:

1. **A data de referência `today` (14/09/2026), definida duas vezes:** `domain/records.ts` e `demoDate` em `data/catalog.ts`. A usavam C-01, C-14, a titularidade, os ciclos, a P-19 e outras telas.
2. **O relógio do navegador (`new Date()` / `Date.now()`):**
   - C-02 e C-03, nos prazos "Vencido", "Hoje" e "Amanhã" (`currentDate`);
   - `exceptionStatus` sem data informada, usado por P-08, P-11, P-01 e C-08;
   - C-13, para liberar presença e realização;
   - C-07, na data de entrega do relatório;
   - C-08, na validação da exceção;
   - vigência das publicações do mural.
3. **O dia consultado na Agenda (`state.professor.date`):** a pendência "Revisar Momento Atual" (P-01 e P-11) e o aviso da P-05 dependiam dele (AUD-04).

Consequências observadas na auditoria:

- C-01 em 14/09 e C-02 com pedidos "Vencido" pela data real;
- a mesma exceção de Bruno (revisão em 01/10) "Revisão vencida" na C-08, na P-08 e na P-11, mas não na P-01;
- C-13 liberando presença para a oferta de 03/10;
- a pendência do Momento Atual surgindo ao consultar 23/11 na Agenda.

## 2. Fonte temporal única

`src/domain/records.ts`:

```ts
export const DEMO_REFERENCE_DATE = "2026-09-14";
export const referenceDate = (): string => DEMO_REFERENCE_DATE;
export const today = referenceDate();
export const stamp = () => new Date().toISOString(); // carimbo de registro
```

- `referenceDate()` é a única definição da data operacional. A data de demonstração só aparece nesse arquivo (verificado por `tools/verify_temporal.cjs`).
- `today` e `demoDate` leem dela; não há segunda constante.
- Para usar a data do servidor no futuro, só `referenceDate` muda. As regras continuam iguais, porque comparam com essa função ou com `today`.
- Nada é gravado nem migrado: a função só é lida.
- O dia consultado na Agenda continua em `state.professor.date`, apenas para navegação.

## 3. Classificação das fontes de data

Categorias:

- **A** · referência operacional;
- **B** · data de navegação;
- **C** · carimbo de registro;
- **D** · data histórica;
- **E** · data própria da ocorrência.

| Local | Uso | Categoria | Antes | Depois |
| --- | --- | --- | --- | --- |
| `domain/records.ts` `today` | Data de referência | A | Literal | Lida de `referenceDate()` |
| `data/catalog.ts` `demoDate` | Data de referência (P-01, P-02, P-18) | A | Segundo literal | Igual a `today` |
| `domain/closure.ts` `exceptionStatus` (padrão) | Revisão vencida da exceção | A | Relógio | `referenceDate()` |
| `domain/selectors.ts:139` | Pendência "Revisar Momento Atual" | A | Dia da Agenda | `today` (AUD-04) |
| `features/professor/records.tsx:343` | Aviso de revisão da P-05 | A | Dia da Agenda | `today` (AUD-04) |
| `features/coordenacao/overview.tsx` `currentDate` | C-02: Vencido, Hoje, Amanhã | A | Relógio | `referenceDate` |
| `features/coordenacao/encounters-view.tsx` | C-13: liberar o registro de presença | A | Relógio | `today` |
| `features/coordenacao/offers.tsx` (presença e realização) | C-13: presença e "Realizada" | A | Relógio | `today` |
| `features/coordenacao/closure.tsx:87` | C-07: entrega sem data futura | A | Relógio | `today` |
| `features/coordenacao/closure.tsx:165` | C-08: revisão da exceção precisa ser futura | A | Relógio | `today` |
| `domain/mural.ts` `activePublication` | Vigência do mural (P-01) | A | Relógio | Meio-dia da data de referência |
| `home-view.tsx`, `transitions.ts`, `people.ts`, `cycles-view.tsx`, `singular.ts`, `planning.tsx`, `learning.tsx`, `evolution-view.tsx`, `journey.tsx`, `teachers-view.tsx` | Comparações com `today` | A | Já usavam `today` | Sem mudança (agora lida da fonte única) |
| `features/professor/agenda-view.tsx` `state.professor.date` | Dia exibido na Agenda | B | Navegação | Sem mudança |
| `records.ts` `stamp()`, `support.tsx:449` e `:757`, `support-detail.tsx:664` | Data e hora da gravação | C | Relógio real | Sem mudança |
| `at`, `date` de lições, versões, decisões, históricos | Datas registradas | D | Preservadas | Sem mudança |
| `o.date` das aulas, `t.start`/`t.end` das transições, `date` das ofertas, `review` das exceções, `deadline` | Datas das ocorrências | E | Preservadas | Sem mudança. `teacherOn(…, o.date)` continua usando a data da aula (Correção 2). |
| Formatação (`toLocaleDateString` sobre datas dadas) | Exibição | · | · | Sem mudança |

Nenhuma comparação operacional usa mais o relógio do navegador. `new Date()` só existe nos carimbos de registro (C).

## 4. Comportamento antes e depois

| Situação | Antes | Depois |
| --- | --- | --- |
| P-11 e P-01 depois de consultar 23/11 na Agenda | Surgia "Revisar Momento Atual" | Pendências iguais às de 14/09 |
| Exceção de Bruno, revisão 01/10 | "Revisão vencida" na C-08, P-08 e P-11; validada na P-01 | Validada em P-01, P-08, P-11 e C-08 |
| Exceção com revisão 10/09 | Vencida conforme o relógio | "Revisão vencida" em P-01, P-08, P-11 e C-08 |
| C-02, prazo 20/09 | "Vencido" (relógio em novembro) | No prazo |
| C-13, oferta de 03/10 | Presença e realização liberadas | "Registro de presença disponível após a data da oferta"; "Realizada" recusada ("Confira a data…") |
| C-13, oferta passada com presença de todos | Permitida | Permitida |
| C-07, entrega com data depois de 14/09 | Aceita até a data real | Recusada: "A entrega não pode ter data futura." |
| Carimbo de autoria | Data e hora reais | Data e hora reais (não substituídas por 14/09) |

## 5. Arquivos alterados

- **Código:**
  - `src/domain/records.ts`
  - `src/data/catalog.ts`
  - `src/domain/closure.ts`
  - `src/domain/selectors.ts`
  - `src/domain/mural.ts`
  - `src/features/professor/records.tsx`
  - `src/features/coordenacao/overview.tsx`
  - `src/features/coordenacao/encounters-view.tsx`
  - `src/features/coordenacao/offers.tsx`
  - `src/features/coordenacao/closure.tsx`
- **Testes:**
  - `tools/verify_temporal.cjs` (novo, incluído em `npm test`);
  - `tests/base-c.test.ts`: a última verificação de `exceptionStatus` esperava o relógio do navegador. Agora espera a data de referência; as três verificações com data explícita não mudaram.
- **Documentação:** `docs/CORRECAO-AUD-04-05-REFERENCIA-TEMPORAL.md` e `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md`.

Não houve alteração de CSS, Design System, layout, titularidade, identidade, nomenclaturas, decisões de experiências nem modelos de dados.

## 6. Sementes e QA (fora do repositório, em `qa-navegador/`)

| Arquivo | Antes | Agora | Motivo |
| --- | --- | --- | --- |
| `mk_c02_seed.py` e `qa-state-c02.json` | Prazos relativos à data do dia, regravados a cada execução | Relativos a 14/09/2026; arquivo fixo e reproduzível (o mesmo MD5 em execuções seguidas) | C-02 passa a usar a data de referência |
| `executar_qa_completo.sh` | Regravava `qa-state-c02.json` antes do QA | Não regrava arquivos do pacote; inclui `qa_temporal.py` | Execução sem alterar arquivos versionados |
| `mk_stitch_seed.py` | Data do dia | Data fixa 04/11/2026, a da geração de `qa-state-stitch-c.json`; o gerador reproduz o arquivo entregue byte a byte | Reprodutibilidade, sem mudar a cadeia de sementes |
| `qa_c02_c03.py` | Datas relativas a hoje | Relativas a 14/09/2026 | Idem C-02 |
| `qa_c06_c07.py` | Entrega com a data do dia | Entrega em 14/09/2026 | A entrega não pode passar da data de referência |
| `qa_c08.py` | Exigia "Revisão vencida" para a revisão de 01/10 | Revisão de 01/10 não vencida. Depois, revisão de 10/09 revalidada na sessão de teste: "Revisão vencida" (verificação original mantida) | Cenários 3 e 4 |
| `qa_c09.py` | Registrava presença na oferta de 03/10 | Sem presença em 03/10. A oferta passa a 12/09 só na sessão para o fluxo original, e a data é restaurada antes da conferência "nenhuma oferta alterada" | Cenários 5 e 6 |
| `qa_c13.py` | E8 e E9 na oferta de 03/10 | Oferta futura sem presença e sem realização antecipada (duas verificações novas). Depois, a oferta passa a 12/09 na sessão e E8 e E9 seguem como antes | Cenários 5 e 6 |
| `qa_temporal.py` (novo) | · | 10 cenários com o relógio do navegador em 31/12/2026, a 1280 e 390 px | Detectar divergência entre relógio, referência e navegação |

Nenhuma verificação foi removida.

Verificações por script, antes e depois:

| Script | Antes | Depois |
| --- | --- | --- |
| `qa_c08` | 104 | 105 |
| `qa_c09` | 73 | 74 |
| `qa_c13` | 87 | 89 |

Os diffs completos estão no pacote.

## 7. Cenários testados

| Cenário | Função (`verify_temporal.cjs`) | Navegador (`qa_temporal.py`) |
| --- | --- | --- |
| 1 · Data de referência única | Sim | Sim (C-01 em 14/09 com o relógio em 31/12) |
| 2 · Navegação na Agenda (23/11) | Sim | Sim (P-11, P-01, P-05, C-01) |
| 3 · Exceção futura (01/10) | Sim | Sim (P-01, P-08, P-11, C-08) |
| 4 · Exceção vencida (10/09) | Sim | Sim (P-01, P-08, P-11, C-08) |
| 5 · Oferta futura (03/10) | Sim | Sim (presença e realização bloqueadas) |
| 6 · Oferta passada | Sim | Sim (presença e realização registradas) |
| 7 · Troca programada | Sim | `qa_titularidade.py` |
| 8 · Troca efetivada | Sim | `qa_titularidade.py` |
| 9 · Aula histórica | Sim | `qa_titularidade.py` |
| 10 · Carimbo de registro | Sim | Sim (realização na C-13 com carimbo de 31/12/2026, o relógio do teste) |

## 8. Efeitos em P e C

- **P-01, P-05 e P-11:** a revisão do Momento Atual e as exceções seguem a data de referência.
- **P-08 e C-08:** a mesma situação para a mesma exceção.
- **C-02 e C-03:** prazos pela data de referência.
- **C-07:** entrega até a data de referência.
- **C-13:** presença e realização só para ofertas até a data de referência.
- **Mural:** vigência pela data de referência.
- **C-01, C-14, titularidade e agenda:** sem mudança de resultado.

## 9. Preservação das Correções 1 e 2

- **Correção 1:** `qa_aud23.py` e `tests/aud23-export.test.ts` passam.
- **Correção 2:** `qa_titularidade.py` e `tools/verify_titularity.cjs` passam. A titularidade continua usando a data de referência para "hoje" e a data da aula para cada ocorrência. `verify_temporal.cjs` confere `currentTeacher`, `teacherOn` e a situação da C-14 com o relógio deslocado.

## 10. Limitações restantes

- **Data fixa:** a data de referência é fixa até existir servidor. A data real do servidor, o fuso e a virada do dia ficam para o backend.
- **Rascunhos:** podem guardar datas digitadas antes, por exemplo a data de uma oferta no formulário de gestão. A validação usa a data de referência e recusa valores fora da regra.
- **Sementes da cadeia c04 a c14:** foram geradas em 04/11 a 06/11/2026 e têm prazos posteriores a 14/09. Na data de referência, esses prazos ficam "no prazo". Não foram regeneradas, para não mudar os cenários aprovados.
- **Achados fora do escopo:** AUD-06, AUD-07 e os demais continuam abertos.
