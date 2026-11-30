# AGENTS.md · Regras do Harness Portal Larmonia

Este repositório contém o **Portal Larmonia (Jornada Musical)**, desenvolvido em **Next.js 16 + React 19 + TypeScript + Prisma + PostgreSQL**, sob responsabilidade da **AXION** para a **Escola de Música Larmonia**.

**Regra fundamental:** tudo o que for desenvolvido em `codigo/` deve seguir **integralmente** as definições, contratos, decisões, permissões, modelo de dados, regras pedagógicas e diretrizes visuais detalhadas em **`documentacao/`**. A AXION implementa e escolhe a técnica; **não redefine** regras pedagógicas, institucionais, funcionais, permissões, segurança, identidade visual ou escopo.

**As regras abaixo não são sugestões; código que as viola está errado mesmo que funcione.**

---

## 1. Hierarquia oficial das fontes de verdade (`documentacao/`)

Em caso de dúvida ou aparente conflito, siga estritamente a ordem oficial definida em `documentacao/00-continuidade/DOCUMENTO_MESTRE_CONTINUIDADE.md`:

1. **Manifestações da Direção**, da mais recente para a mais antiga (`documentacao/01-auditoria-afi-01/v1.6/` → `v1.5` → `v1.4` → `v1.3` → `v1.2` → `v1.1` → `v1.0`).
2. **Governança Oficial v1.1 e MIL** (`documentacao/02-decisoes-e-governanca/`, `documentacao/03-pedagogico-mil/`, `documentacao/04-institucional/`), onde não foram modificadas.
3. **CT v1.6** (`documentacao/01-auditoria-afi-01/v1.6/CT_CONTRATOS_FUNCIONAIS_V1.6.md`) sobre contratos anteriores, onde os modifica.
4. **Stitch** (`documentacao/05-visual/` e `codigo/docs/INCORPORACAO-STITCH-*.md`) para a aparência; **base funcional** (`codigo/src/domain/`, `codigo/tests/`, `codigo/docs/`) para o comportamento. Texto de demonstração do Stitch **nunca** cria regra.
5. **Protótipo e testes históricos** (`documentacao/09-testes-historicos-navegador/`) apenas onde não contrariam as decisões vigentes.
6. **Obrigações legais prevalecem sobre normas internas** (Ato A-01, art. 14).

---

## 2. Antes de escrever: o que ler em cada tarefa (`documentacao/` e `codigo/`)

Antes de criar ou editar qualquer arquivo, leia os documentos correspondentes à tarefa:

| Quando você for… | Leia obrigatoriamente |
| :--- | :--- |
| Iniciar qualquer trabalho no repositório | `README.md`, `documentacao/00-LEIA.md`, `documentacao/00-continuidade/DOCUMENTO_MESTRE_CONTINUIDADE.md` e `codigo/CLAUDE.md` |
| Verificar prontidão, pendências e ordem das fases | `documentacao/01-auditoria-afi-01/v1.6/E9_RELATORIO_PRONTIDAO_V1.6.md`, `E8_PENDENCIAS_V1.6.md` e `E4E_RASTREABILIDADE_V1.6.md` |
| Planejar ou implementar regra de negócio / operação | `documentacao/01-auditoria-afi-01/v1.6/CT_CONTRATOS_FUNCIONAIS_V1.6.md`, `E1_REGISTRO_DECISOES_V1.6.md`, `E2_COMPATIBILIDADE_V1.6.md` e `codigo/docs/PERMISSOES-E-ENTREGA.md` |
| Implementar autorização, papéis, titularidade ou escopo | `documentacao/01-auditoria-afi-01/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md` e `codigo/docs/CORRECAO-AUD-01-02-03-TITULARIDADE.md` |
| Alterar schema, entidades, estados ou migrações | `documentacao/01-auditoria-afi-01/v1.6/E7A_MODELO_DADOS_ESTADOS_V1.6.md`, `codigo/prisma/schema.prisma` e `codigo/prisma/migrations/` |
| Escrever ou validar testes e critérios de aceite | `documentacao/01-auditoria-afi-01/v1.6/CA_CRITERIOS_ACEITE_V1.6.md` e `codigo/tests/` |
| Trabalhar na integração Emusys (INT-01) | `documentacao/01-auditoria-afi-01/v1.6/INT_EMUSYS_RESPOSTA_OFICIAL.md` e `INT_EMUSYS_ADENDO_TECNICO_V1.6.md` |
| Criar, incorporar ou ajustar qualquer tela / componente | `documentacao/01-auditoria-afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md`, `documentacao/05-visual/`, `codigo/docs/design-system/DS-LARMONIA.md` e `codigo/docs/INCORPORACAO-STITCH-*.md` |
| Consultar histórico de conferências e reconciliação | `documentacao/07-conferencia-cff-01/`, `documentacao/08-reconciliacao-rfd-01/` e `documentacao/Atlas_MMA-02_v3_Portal_Larmonia.html` |
| Criar branch, fazer commit ou abrir Pull Request | Seção 9 deste documento (Gitflow + Conventional Commits) e `.github/PULL_REQUEST_TEMPLATE.md` |

### Receitas disponíveis (`.claude/skills/`)

- `/consultar-documentacao` (`.claude/skills/consultar-documentacao/SKILL.md`): navega pelo Pacote Mestre em `documentacao/` e extrai contratos, permissões, estados e critérios de aceite antes de codar.
- `/verificar` (`.claude/skills/verificar/SKILL.md`): executa `prisma generate`, `tsc --noEmit`, `npm test`, `npm run test:fase1`, `npm run test:visual` e `npm run build`.
- `/nova-operacao` (`.claude/skills/nova-operacao/SKILL.md`): implementa operação institucional de dentro para fora (`documentacao/v1.6` → `prisma` → `server/servicos` → `domain` → `features` → `tests`).
- `/nova-tela` (`.claude/skills/nova-tela/SKILL.md`): incorpora ou ajusta tela respeitando `VIS_TAREFAS_AXION_V1.6.md`, Stitch, Atomic Design (`src/components/`) e `tokens.css`.
- `/revisar-arquitetura` (`.claude/skills/revisar-arquitetura/SKILL.md`): audita aderência a `documentacao/`, invariantes de domínio, autorização no servidor e tokens de design.
- `/commit-e-pr` (`.claude/skills/commit-e-pr/SKILL.md`): cria branches seguindo Gitflow, commits convencionais em inglês (sem autoria de IA) e PRs com `.github/PULL_REQUEST_TEMPLATE.md`.

---

## 3. Estrutura de pastas exata

```text
Larmonia/
├─ AGENTS.md                  # Regras e contratos deste harness
├─ CLAUDE.md                  # Aponta para @AGENTS.md
├─ harness.config.json        # Configuração do harness do projeto
├─ .claude/                   # Hooks e receitas (skills) de desenvolvimento
├─ .githooks/                 # Hooks Git locais (pre-commit e pre-push)
├─ .github/                   # CI (workflows/verificacao.yml) e PULL_REQUEST_TEMPLATE.md
├─ documentacao/              # Pacote Mestre AXION (fonte de verdade funcional/institucional/visual)
│  ├─ 00-LEIA.md              # Ponto de entrada e estado do pacote
│  ├─ 00-continuidade/        # DOCUMENTO_MESTRE_CONTINUIDADE.md e CHECKLIST_RECEBIMENTO_AXION.md
│  ├─ 01-auditoria-afi-01/    # v1.0 a v1.6 (v1.6 é a consolidação vigente: E1..E10, CT, CA, INT, VIS)
│  ├─ 02-decisoes-e-governanca/
│  ├─ 03-pedagogico-mil/      # Metodologia Integrada Larmonia (MIL) e MISA
│  ├─ 04-institucional/       # Atos e normas institucionais
│  ├─ 05-visual/              # Referências visuais e Stitch
│  ├─ 06-codigo/              # Bundle histórico (portal-larmonia.bundle)
│  ├─ 07-conferencia-cff-01/  # Conferência funcional
│  ├─ 08-reconciliacao-rfd-01/# Reconciliação final
│  └─ 09-testes-historicos-navegador/
└─ codigo/                    # Aplicação Next.js 16 + React 19 + Prisma (pasta de desenvolvimento)
   ├─ prisma/                 # Schema oficial (schema.prisma) e migrações versionadas
   ├─ docs/                   # Decisões técnicas, DS-LARMONIA.md e INCORPORACAO-STITCH-*.md
   ├─ tests/                  # Testes de marco, tests/fase0/ e tests/fase1/
   ├─ tools/                  # Verificadores (verify_*.cjs), regressão visual e utilitários
   └─ src/
      ├─ app/                 # Rotas App Router e API routes (src/app/api/)
      ├─ components/          # Atomic Design: atoms/, molecules/, organisms/, templates/
      ├─ features/            # Telas e fluxos por perfil (professor, coordenacao, direcao...)
      ├─ domain/              # Regras de negócio, tipos e invariantes de domínio
      ├─ data/                # Dados fictícios e catálogos de referência
      ├─ infrastructure/      # Adaptadores de cliente, sessão, drafts e exportação
      ├─ server/              # Camada de servidor: db/ (Prisma) e servicos/ (transações)
      └─ styles/              # tokens.css, ds-foundation.css e CSS modular por tela
```

---

## 4. As 12 Regras de Ouro (inegociáveis)

1. **Aderência total a `documentacao/`**: nenhuma funcionalidade, tela, estado, permissão ou fluxo pode ser inventado ou alterado por inferência; consulte `01-auditoria-afi-01/v1.6/` (`CT`, `CA`, `E1`, `E5`, `E7A`, `VIS`, `INT_EMUSYS`) antes de implementar.
2. **Tokens apenas de `tokens.css` e `ds-foundation.css`**: é proibido escrever cor, sombra, raio ou tamanho de fonte literais em CSS; `codigo/tools/verify_design_tokens.cjs` recusa.
3. **Reutilização Atomic Design**: reutilize os componentes de `codigo/src/components/` (`atoms`, `molecules`, `organisms`, `templates`) antes de criar outro; ícones sempre pelo átomo `Icon` (Material Symbols).
4. **Fidelidade ao Stitch e tarefas visuais**: não altere a aparência de telas aprovadas sem validação específica; consulte `codigo/docs/INCORPORACAO-STITCH-*.md`, `VIS_TAREFAS_AXION_V1.6.md` e rode `npm run test:visual`.
5. **Sem telas S sem aprovação e sem duplicação por núcleo**: não crie telas S (sistema) sem referência Stitch aprovada e não crie versões de tela por núcleo (interface única; escopo vem do servidor).
6. **Somente dados fictícios e segredos protegidos**: nenhuma credencial real, nenhum dado pessoal real de alunos e nenhuma conexão ativa/escrita no Emusys (INT-01 é somente leitura por restrição da aplicação). Segredos ficam apenas em `codigo/.env` (nunca versionado; modelo em `codigo/.env.example`).
7. **Prisma e migrações imutáveis**: `prisma/schema.prisma` e `prisma/migrations/` são a definição oficial do banco; migrações são versionadas e **nunca** se edita migração já aplicada.
8. **Operações institucionais em transação no servidor**: toda operação institucional passa por `codigo/src/server/servicos/`, em transação, com versão esperada, chave de operação, auditoria referencial (sem conteúdo C1, C2 ou C3) e data/hora do servidor.
9. **Autorização sempre no servidor (deny-by-default)**: ocultar elemento na interface não é proteção; toda leitura e escrita valida perfil, titularidade, impedimento e escopo no servidor (`E5_MATRIZ_PERMISSOES_V1.6.md`).
10. **Núcleos, titularidade e restrições de ativação**: o núcleo de formação é da Jornada; coordenadores têm um ou mais núcleos por atribuição registrada; o Núcleo Singular é transversal. **Não** ativar fluxos sensíveis antes da validação jurídica nem usar em definitivo Nível 3 e MISA antes da homologação formal da Coordenação.
11. **Integridade dos testes e verificadores**: nunca apague nem desative testes pendentes (`todo`) ou scripts `codigo/tools/verify_*.cjs` para obter resultado positivo.
12. **Limites de fase e homologação**: siga a ordem recomendada (`F1.2` → `F1.3` → `F1.4` → `F2` → `Fase 3`). Não contratar serviços, não implantar em produção, não iniciar fase sem autorização expressa da Direção e não declarar homologação.

---

## 5. Quem pode importar quem (`codigo/src/`)

| Camada | Pode importar | Nunca importa |
| :--- | :--- | :--- |
| `src/app/` | `src/features/`, `src/components/`, `src/server/` (em Route Handlers / Server Components), `src/styles/` | Acesso direto a banco sem passar por `src/server/servicos/` |
| `src/features/` | `react`, `src/components/`, `src/domain/`, `src/infrastructure/`, `src/data/` | `src/server/db/` diretamente |
| `src/components/` | `react`, `src/domain/` (tipos), outros componentes de nível igual ou inferior no Atomic Design | `src/server/`, `src/infrastructure/` |
| `src/domain/` | Apenas `src/domain/` e utilitários puros TypeScript | `react`, `next`, `src/server/db/`, `src/features/` |
| `src/infrastructure/` | `src/domain/`, APIs de cliente/browser | `src/server/db/` |
| `src/server/servicos/` | `src/server/db/`, `src/server/erros.ts`, `src/domain/` | `react`, `src/components/`, `src/features/` |

---

## 6. Verificação obrigatória

Sempre execute dentro de `codigo/` após concluir alterações e corrija qualquer erro antes de commitar:

```bash
cd codigo
npx prisma generate
npx tsc --noEmit
npm test              # testes do marco, Fase 0, verificações e catraca de tokens
npm run test:fase1    # servidor: exige PostgreSQL local (docker compose up -d banco)
npm run test:visual   # quando mexer em interface (REF e CAND)
npm run build         # build de produção Next.js
```

**Nunca** altere `codigo/tools/verify_*.cjs` ou `AGENTS.md` para mascarar ou silenciar um erro sem autorização explícita do usuário.

---

## 7. Como se comportar

- Sempre responda em **português-brasil**.
- Se uma regra em `documentacao/` depender de decisão/autorização pendente da Direção, Coordenação ou validação jurídica (`E8_PENDENCIAS_V1.6.md`), **pare e pergunte ao usuário** antes de implementar.
- Execute uma tarefa por vez, listando ao final os arquivos criados/alterados, os documentos de `documentacao/` atendidos, os tokens/componentes do Design System utilizados e os resultados exatos das verificações executadas.

---

## 8. Governança Git (Gitflow + Conventional Commits)

### Branches (Gitflow)

- `main`: só código pronto para produção. **Não commitar direto nela.**
- `develop`: integração do desenvolvimento.
- `feature/<descricao-curta>`: novas funcionalidades, criadas a partir de `develop` e mescladas de volta nela.
- `release/<versao>`: preparação de versão, criada a partir de `develop` e mesclada em `main` e em `develop`.
- `hotfix/<descricao-curta>`: correção urgente, criada a partir de `main` e mesclada em `main` e em `develop`.

Nomes de branch em **inglês**, em **kebab-case** (ex.: `feature/student-dashboard`).

### Commits (Conventional Commits)

- **Mensagens sempre em inglês**, no formato `<tipo>(<escopo opcional>): <descrição>`.
- A descrição vai no **imperativo, em minúsculas e sem ponto final** (ex.: `feat(auth): add server-side role check`).
- Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Mudança incompatível: `!` após o tipo (`feat!: ...`) e rodapé `BREAKING CHANGE: ...`.
- **Sem autoria de IA:** não adicionar `Co-Authored-By: Claude`, "Generated with Claude Code" nem qualquer outra atribuição a IA em commits, PRs ou tags.
