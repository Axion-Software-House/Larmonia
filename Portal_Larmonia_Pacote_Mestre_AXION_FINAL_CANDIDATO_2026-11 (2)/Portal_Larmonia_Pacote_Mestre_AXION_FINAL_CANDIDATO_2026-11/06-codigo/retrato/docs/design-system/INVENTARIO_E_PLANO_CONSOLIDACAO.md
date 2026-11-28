# DS-LARMONIA · Inventário e plano de consolidação (primeira entrega)

Data: 23/11/2026. Ramo `fase1-fundacoes`. Nenhuma tela foi alterada. Os números vêm da leitura automática de `src/styles` e `src/components`.

## 1. Inventário

### CSS

| Medida                              | Total                                              | Onde se concentra                                                                                                                |
| ----------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Arquivos CSS                        | 33 (25.256 linhas)                                 | Um por tela ou bloco Stitch, mais base, fundação, shell e componentes                                                            |
| Variáveis definidas                 | 93 (66 em `tokens.css`, 27 em `ds-foundation.css`) | Sem definição conflitante entre arquivos (`--ds-sidebar` muda só em consulta de mídia, como esperado)                            |
| Cores hexadecimais literais         | 173                                                | 120 estão em `tokens.css` e `portal.css`, a camada herdada da v30; telas: c14 (10), c12 (9), c13 (8), records (8)                |
| Cores `rgb()`/`rgba()` literais     | 47                                                 | Sombras e transparências                                                                                                         |
| Raio literal (`border-radius: Npx`) | 112, contra 502 com token                          | 999px aparece 26 vezes, o que equivale a `--radius-full`                                                                         |
| Sombra literal                      | 99                                                 | Várias equivalentes a `--depth-1` e `--depth-2`                                                                                  |
| Tamanho de fonte literal            | 261                                                | 0,875rem (51), 0,8125rem (46), 0,75rem (35): três tamanhos fora da escala `--type-*`                                             |
| `!important`                        | 51                                                 | Sobreposições entre camadas                                                                                                      |
| Variáveis sem definição             | 5                                                  | 3 com valor de reserva (`orientation.css`, `p13-p15.css`); 2 definidas em linha pelo componente (`--ori-template`, `--ori-rows`) |

### Componentes

| Nível     | Quantidade                    | Mais usados (arquivos que importam)                                                   |
| --------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| Atoms     | 5                             | `Icon` (52), `PortalLink` (50), `Button` (16)                                         |
| Molecules | 27 exportações em 10 arquivos | `PageLoading` (37), `Empty` (21), `Section` (18), `RecordTitle` (13), `SoftChip` (12) |
| Organisms | 16 exportações em 9 arquivos  | `RecordForm` (23), `Collection` (9), `ConfirmDialog` (6)                              |
| Templates | 2                             | `ScreenPage` (36), `PortalShell`                                                      |

### Duplicidades e pontos de atenção

1. **Duas escalas de raio com o mesmo valor e nomes diferentes:**
   - `--radius-sm` e `--ds-radius` valem 12 px;
   - `--radius-md` e `--ds-radius-lg` valem 16 px.
2. **Superfícies equivalentes:** `--surface-highest` e `--surface-variant` têm o mesmo valor (#E3E2E7).
3. **Duas bibliotecas de ícones:** Material Symbols (padrão Stitch, átomo `Icon`) e `lucide-react`, ainda presente em 17 arquivos das telas anteriores.
4. **Tamanhos de fonte intermediários fora da escala:** 0,8125rem e 0,6875rem.
5. **`portal.css`:** camada herdada da v30, com 84 cores literais.
6. **Documento anterior desatualizado:** `docs/DESIGN-SYSTEM.md` cita Lucide como padrão.

## 2. Proposta de consolidação (incremental)

Cada passo tem três condições:

- mudar **zero pixels** nas 26 capturas de referência (13 telas × 2 larguras);
- passar em `npm test`;
- ser feito num commit isolado.

O que mudar pixel exige validação visual específica antes de entrar.

| Passo | O que muda                                                                                                                          | Como verificar                                                                             | Risco                                                   |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| 1     | Catraca de tokens no `npm test`: nenhum literal novo                                                                                | Já implantado (`tools/verify_design_tokens.cjs`)                                           | Nenhum                                                  |
| 2     | Regressão visual reproduzível                                                                                                       | Já implantado (`tools/regressao-visual.cjs`), 26/26 sem diferença entre `592f6ad` e a F1.2 | Nenhum                                                  |
| 3     | Aliases: `--ds-radius` aponta para `--radius-sm`, `--ds-radius-lg` para `--radius-md`, `--surface-variant` para `--surface-highest` | Pixels iguais                                                                              | Muito baixo                                             |
| 4     | Trocar `border-radius: 999px` por `var(--radius-full)` e sombras equivalentes por `--depth-*`, arquivo por arquivo                  | Pixels iguais; a catraca reduz a linha de base                                             | Baixo                                                   |
| 5     | Registrar 0,8125rem e 0,6875rem como tokens tipográficos auxiliares, se a conferência Stitch confirmar que são intencionais         | Pixels iguais                                                                              | Baixo; depende da conferência                           |
| 6     | Substituir `lucide-react` por `Icon` nas telas restantes                                                                            | **Muda pixels**: exige validação visual por tela                                           | Médio; fica para quando a Direção autorizar             |
| 7     | Reduzir `portal.css` ao que ainda é usado                                                                                           | Pixels iguais em todas as telas, não só nas prioritárias                                   | Médio; só depois da regressão ampliada a todas as telas |

Nada dos passos 3 a 7 foi executado nesta entrega.

## 3. Instruções para agentes

`CLAUDE.md` na raiz do repositório: reutilizar tokens e componentes, consultar as referências Stitch, rodar os testes antes do commit e registrar divergências visuais. As instruções são complementadas pelas verificações automáticas acima.
