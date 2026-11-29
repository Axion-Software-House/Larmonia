# Fase 0 · Guia de leitura e reprodução

## Leitura

1. `E1_RELATORIO_EXECUCAO.md`: o que foi feito, etapa por etapa.
2. `E8_PRONTIDAO_FASE1.md`: situação, divergências e o que precisa de manifestação.
3. `E2_MATRIZ_COBERTURA_42_OPERACOES.md` e `F6_CONFERENCIA_CONTRATOS_42.md`: as 42 operações.
4. `E3_MATRIZ_TESTES_NEGATIVOS.md`, `E4_CONCORRENCIA_IDEMPOTENCIA.md`, `E5_CONSOLIDACAO_DUPLICIDADES.md`, `E6_PLANO_REGRESSAO_VISUAL.md`, `E7_REGISTRO_ALTERACOES.md`.
5. `evidencias/`: saída dos testes de consolidação antes e depois da troca.

## Reprodução (ambiente de desenvolvimento, dados fictícios)

Requisitos: Node 22 e npm.

```bash
git clone fase0-preparacao-testes.bundle portal && cd portal
git checkout fase0-preparacao-testes
npm ci
npx tsc --noEmit
npm test               # 145 testes do marco + verificações + Fase 0
npm run test:fase0     # só a Fase 0: 54 passando, 14 pendentes
```

Alternativa sem o bundle: aplicar os patches em `patches/` sobre o marco `71796a1` com `git am patches/*.patch`.

Para ver o comportamento antes da Fase 0: `git checkout 71796a1 && npm test`.

Nenhum passo usa rede além da instalação de dependências, credenciais ou dados reais.
