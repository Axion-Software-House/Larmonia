# Larmonia · Instruções para agentes

O repositório tem duas pastas: `codigo/` (projeto do Portal Larmonia, com instruções próprias em `codigo/CLAUDE.md`) e `documentacao/` (Pacote Mestre AXION e documentos do projeto). Veja o `README.md`.

## Git

### Branches (Gitflow)

- `main`: só código pronto para produção. Não commitar direto nela.
- `develop`: integração do desenvolvimento.
- `feature/<descricao-curta>`: novas funcionalidades, criadas a partir de `develop` e mescladas de volta nela.
- `release/<versao>`: preparação de versão, criada a partir de `develop` e mesclada em `main` e em `develop`.
- `hotfix/<descricao-curta>`: correção urgente, criada a partir de `main` e mesclada em `main` e em `develop`.

Nomes de branch em inglês, em kebab-case (ex.: `feature/student-dashboard`).

### Commits (Conventional Commits)

- **Mensagens sempre em inglês**, no formato `<tipo>(<escopo opcional>): <descrição>`.
- A descrição vai no imperativo, em minúsculas e sem ponto final (ex.: `feat(auth): add server-side role check`).
- Tipos:
  - `feat`: nova funcionalidade
  - `fix`: correção de bug
  - `docs`: só documentação
  - `style`: formatação, sem mudança de lógica
  - `refactor`: mudança de código que não corrige bug nem adiciona funcionalidade
  - `perf`: melhoria de desempenho
  - `test`: inclusão ou correção de testes
  - `build`: build ou dependências
  - `ci`: integração contínua
  - `chore`: manutenção geral
  - `revert`: reversão de commit
- Mudança incompatível: `!` após o tipo (`feat!: ...`) e rodapé `BREAKING CHANGE: ...`.
- **Sem autoria do Claude.** Não adicionar `Co-Authored-By: Claude`, "Generated with Claude Code" nem qualquer outra atribuição a IA em commits, PRs ou tags.
