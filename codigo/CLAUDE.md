# Portal Larmonia · Instruções para agentes de desenvolvimento

Projeto: Portal Larmonia (Jornada Musical), Next.js 16, React 19, TypeScript, Node 22. Fase atual: Fase 1 (fundações). Cada etapa depende de autorização expressa da Direção da Escola de Música Larmonia.

## Fontes de verdade

- **Funcional:** regras de negócio, contratos e testes deste repositório, e as decisões registradas em `docs/`.
- **Visual:** as telas finais aprovadas no Stitch. A representação técnica está em `docs/design-system/DS-LARMONIA.md`.
- **Institucional:** Governança v1.1 e a Metodologia Integrada Larmonia (MIL).

Em conflito visual, prevalece o Stitch. Em conflito funcional, prevalece a base. Texto de demonstração do Stitch nunca cria regra.

## Regras de interface

- Reutilize os tokens de `src/styles/tokens.css` e `src/styles/ds-foundation.css`. Não escreva cor, sombra, raio ou tamanho de fonte literais em CSS: `tools/verify_design_tokens.cjs` recusa.
- Reutilize os componentes de `src/components` (atoms, molecules, organisms, templates) antes de criar outro. Ícones pelo átomo `Icon` (Material Symbols).
- Não altere a aparência de telas aprovadas sem validação específica. Consulte `docs/INCORPORACAO-STITCH-*.md` da tela.
- Não crie telas S (sistema) sem referência Stitch aprovada.
- Não crie versões de telas por núcleo: a interface é única, e o escopo de dados vem do servidor.
- Divergência visual encontrada: registre antes de corrigir.

## Regras de servidor e dados

- Somente dados fictícios. Nenhuma credencial real, nenhuma conexão com o Emusys.
- Segredos só em `.env`, que não é versionado. Modelo em `.env.example`.
- Prisma é a ferramenta oficial de banco (`prisma/schema.prisma`, `prisma/migrations`). Migrações versionadas; nunca editar migração já aplicada.
- Operações institucionais passam pela camada de serviços (`src/server`), em transação, com:
  - versão esperada;
  - chave de operação;
  - auditoria referencial (sem conteúdo C1, C2 ou C3);
  - data e hora do servidor.
- A autorização é sempre no servidor e nega por padrão. Ocultar elemento na interface não é proteção.
- O núcleo de formação é da Jornada. Coordenadores têm um ou mais núcleos por atribuição registrada. O Núcleo Singular é transversal.

## Antes de cada commit

```bash
npx tsc --noEmit
npm test              # testes do marco, Fase 0, verificações e catraca de tokens
npm run test:fase1    # servidor: exige PostgreSQL local (docker compose up -d banco)
npm run test:visual   # quando mexer em interface (REF e CAND: ver o script)
```

Não apague nem desative testes pendentes (`todo`) para obter resultado positivo.

## Limites

Não contratar serviços, não implantar em produção, não iniciar a fase seguinte, não alterar regras institucionais ou pedagógicas pendentes e não declarar homologação.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
