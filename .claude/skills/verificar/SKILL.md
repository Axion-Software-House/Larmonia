---
name: verificar
description: Executa a bateria de verificação obrigatória do Portal Larmonia (typecheck, testes de marco, Fase 0, verificadores, tokens, Fase 1 com PostgreSQL e build).
---

# Receita `/verificar`: Verificação Completa do Portal Larmonia

Execute sempre dentro da pasta `codigo/`:

1. **Gerar Prisma Client (se o schema mudou ou `src/server/db/prisma/` não existir):**
   ```bash
   cd codigo && npx prisma generate
   ```
2. **Typecheck e suíte padrão (sem banco):**
   ```bash
   cd codigo && npx tsc --noEmit && npm test
   ```
3. **Testes da Fase 1 (exige PostgreSQL local via Docker):**
   ```bash
   cd codigo && docker compose up -d banco && npm run test:fase1
   ```
4. **Regressão visual (obrigatório quando alterar interface/CSS/telas):**
   ```bash
   cd codigo && npm run test:visual
   ```
5. **Build de produção:**
   ```bash
   cd codigo && npm run build
   ```

> **Regra:** nunca apague nem desative testes `todo` ou scripts `tools/verify_*.cjs` para obter resultado positivo.
