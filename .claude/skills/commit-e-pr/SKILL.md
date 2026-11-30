---
name: commit-e-pr
description: Cria branches (Gitflow) e commits convencionais em inglês seguindo exatamente as regras de governança Git do Portal Larmonia.
---

# Receita `/commit-e-pr`: Gitflow e Conventional Commits

1. **Verificação obrigatória antes do commit:**
   ```bash
   cd codigo && npx tsc --noEmit && npm test
   ```
2. **Branch (Gitflow):**
   - Nunca commitar direto em `main`.
   - Crie `feature/<descricao-curta>` a partir de `develop` (nomes em inglês, kebab-case).
   - `release/<versao>` parte de `develop`; `hotfix/<descricao-curta>` parte de `main`.
3. **Commit (Conventional Commits — sempre em inglês):**
   ```text
   <tipo>(<escopo opcional>): <descrição no imperativo, minúsculas, sem ponto final>
   ```
   - **Tipos:** `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
   - **Proibido:** não adicione `Co-Authored-By: Claude`, "Generated with Claude Code" ou qualquer atribuição a IA em commits, PRs ou tags.
