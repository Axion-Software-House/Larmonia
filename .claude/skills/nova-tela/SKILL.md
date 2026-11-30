---
name: nova-tela
description: Incorpora ou ajusta uma tela do Portal Larmonia respeitando VIS_TAREFAS_AXION_V1.6.md, referência Stitch, Design System DS-LARMONIA, Atomic Design e catraca de tokens.
---

# Receita `/nova-tela`: Telas e Design System

1. **Leitura obrigatória:**
   - `documentacao/01-auditoria-afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md`
   - `documentacao/05-visual/` e `codigo/docs/INCORPORACAO-STITCH-*.md` correspondente à tela
   - `codigo/docs/design-system/DS-LARMONIA.md`
   - `codigo/src/styles/tokens.css` e `codigo/src/styles/ds-foundation.css`
2. **Regras visuais inegociáveis:**
   - Não crie telas `S` (sistema) sem referência Stitch aprovada e não crie layout por inferência.
   - Não crie versões de tela por núcleo: a interface é única; o escopo vem do servidor.
   - Reutilize componentes de `codigo/src/components/` (`atoms`, `molecules`, `organisms`, `templates`) e o átomo `Icon` (Material Symbols).
   - **Proibido** escrever cor, sombra, raio ou tamanho de fonte literais em CSS (`tools/verify_design_tokens.cjs` bloqueia).
   - Se encontrar divergência visual com o Stitch, registre antes de corrigir.
3. **Validação:**
   - Execute `npx tsc --noEmit`, `npm test` (inclui `verify_design_tokens.cjs`) e `npm run test:visual`.
