---
name: revisar-arquitetura
description: Audita o Portal Larmonia verificando aderência a documentacao/v1.6, verificadores automáticos, checagem de tokens, tipos e suítes Fase 0/Fase 1.
---

# Receita `/revisar-arquitetura`: Auditoria do Portal Larmonia

1. **Execute os verificadores completos em `codigo/`:**
   ```bash
   cd codigo
   npx prisma generate
   npx tsc --noEmit
   npm test
   ```
2. **Se o PostgreSQL local estiver ativo, rode também:**
   ```bash
   cd codigo && npm run test:fase1
   ```
3. **Auditoria de aderência a `documentacao/` e camadas:**
   - A implementação respeita `CT_CONTRATOS_FUNCIONAIS_V1.6.md`, `E5_MATRIZ_PERMISSOES_V1.6.md` e `E7A_MODELO_DADOS_ESTADOS_V1.6.md`?
   - Há alguma funcionalidade ativada antes da autorização/validação exigida em `E8_PENDENCIAS_V1.6.md`?
   - Há alguma regra de autorização apenas na UI (sem checagem no servidor)?
   - Alguma operação institucional deixou de registrar versão esperada, chave de operação, auditoria referencial ou timestamp do servidor?
   - Há cor, sombra, raio ou tamanho de fonte literal fora de `tokens.css` / `ds-foundation.css`?
   - Algum arquivo em `src/domain/` ou `src/components/` importa `src/server/db/` diretamente?
4. **Correção:**
   - Corrija de dentro para fora (`prisma` → `server` → `domain` → `features`/`components` → `app`) sem silenciar nenhum verificador ou teste `todo`.
