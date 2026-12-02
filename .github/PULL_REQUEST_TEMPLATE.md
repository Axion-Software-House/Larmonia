## Resumo

Descreva de forma objetiva o que este Pull Request entrega.

## Rastreabilidade em `documentacao/`

- **Fase / Etapa:** (ex.: F1.2, F1.3, F1.4, F2, Fase 3)
- **Documentos / Contratos consultados:** (ex.: `CT_CONTRATOS_FUNCIONAIS_V1.6.md`, `E5_MATRIZ_PERMISSOES_V1.6.md`, `VIS_TAREFAS_AXION_V1.6.md`)
- **Tela(s) / Operação(ões):** (ex.: `P-04`, `C-07`, `D-01`, `ESC-01`)

## Camadas alteradas (`codigo/`)

- [ ] `prisma/` (schema / nova migração versionada sem editar migrações aplicadas)
- [ ] `src/server/servicos/` (transação, versão esperada, chave de operação, auditoria referencial, timestamp do servidor)
- [ ] `src/domain/` (regras e invariantes puros)
- [ ] `src/components/` / `src/styles/` (Atomic Design + tokens de `tokens.css` / `ds-foundation.css`)
- [ ] `src/features/` / `src/app/` (interface única, escopo vindo do servidor)
- [ ] `tests/` (testes positivos, negativos e critérios de aceite `CA_CRITERIOS_ACEITE_V1.6.md`)

## Verificação obrigatória (`codigo/`)

- [ ] `npx prisma generate` e `npx tsc --noEmit` passaram sem erros
- [ ] `npm test` passou sem desativar ou apagar testes `todo` ou verificadores `verify_*.cjs`
- [ ] `npm run test:fase1` passou (quando aplicável ao servidor/banco)
- [ ] `npm run test:visual` validado (quando houver alteração de interface)
- [ ] `npm run build` passou sem erros
- [ ] Sem credenciais reais, sem dados identificáveis de alunos e sem autoria de IA nos commits
